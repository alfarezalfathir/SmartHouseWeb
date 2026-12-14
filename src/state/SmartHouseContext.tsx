'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { User } from '@supabase/supabase-js';
import {
  AppNotification,
  ControlLog,
  Device,
  DeviceCommand,
  Profile,
  RealtimeStatus,
  SensorReading,
  Subsystem,
} from '@/iot/types';
import {
  fetchUserProfileAndMembership,
  getInitialSessionUser,
  signInWithPassword,
  signOutSession,
  subscribeToAuthChanges,
} from '@/iot/authService';
import {
  fetchRecentSensorReadings,
  fetchSubsystems,
  sortSubsystems,
} from '@/iot/telemetryService';
import {
  fetchControlLogs,
  fetchDeviceCommands,
  fetchDevices,
  sendAutoModeCommand,
  sendDeviceActionCommand,
  sortDevices,
} from '@/iot/controlService';
import {
  fetchNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '@/iot/notificationService';
import {
  TableChangePayload,
  subscribeToHouseRealtime,
} from '@/iot/realtimeService';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'warning' | 'error' | 'info';
}

export interface TableErrors {
  subsystems: string | null;
  devices: string | null;
  deviceCommands: string | null;
  notifications: string | null;
  sensorReadings: string | null;
  controlLogs: string | null;
  profile: string | null;
}

interface SmartHouseContextValue {
  user: User | null;
  profile: Profile | null;
  isHouseMember: boolean | null;
  authLoading: boolean;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;

  subsystems: Subsystem[];
  devices: Device[];
  deviceCommands: DeviceCommand[];
  controlLogs: ControlLog[];
  controlLogsAvailable: boolean;
  notifications: AppNotification[];
  sensorReadings: SensorReading[];
  errors: TableErrors;

  loading: boolean;
  isRefreshing: boolean;
  realtimeStatus: RealtimeStatus;
  lastUpdatedAt: string | null;
  unreadCount: number;
  sendingDeviceIds: Record<string, boolean>;

  darkMode: boolean;
  toggleDarkMode: () => void;
  notificationsEnabled: boolean;
  toggleNotificationsEnabled: () => void;

  toasts: ToastItem[];
  addToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;

  refreshAll: () => Promise<void>;
  sendDeviceAction: (device: Device, targetActive: boolean) => Promise<boolean>;
  toggleDeviceAutoMode: (device: Device, nextAutoMode: boolean) => Promise<boolean>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
}

const SmartHouseContext = createContext<SmartHouseContextValue | undefined>(
  undefined
);

const INITIAL_ERRORS: TableErrors = {
  subsystems: null,
  devices: null,
  deviceCommands: null,
  notifications: null,
  sensorReadings: null,
  controlLogs: null,
  profile: null,
};

function upsertByKey<T extends Record<string, unknown>>(
  prev: T[],
  payload: TableChangePayload,
  keyField: keyof T,
  prependOnInsert = false,
  maxItems?: number
): T[] {
  if (payload.eventType === 'INSERT') {
    const nextRow = payload.new as T;
    const exists = prev.some((item) => item[keyField] === nextRow[keyField]);
    const updated = exists
      ? prev.map((item) => (item[keyField] === nextRow[keyField] ? nextRow : item))
      : prependOnInsert
        ? [nextRow, ...prev]
        : [...prev, nextRow];
    return maxItems ? updated.slice(0, maxItems) : updated;
  }

  if (payload.eventType === 'UPDATE') {
    const nextRow = payload.new as T;
    const exists = prev.some((item) => item[keyField] === nextRow[keyField]);
    if (!exists) {
      const updated = prependOnInsert ? [nextRow, ...prev] : [...prev, nextRow];
      return maxItems ? updated.slice(0, maxItems) : updated;
    }
    return prev.map((item) =>
      item[keyField] === nextRow[keyField] ? nextRow : item
    );
  }

  if (payload.eventType === 'DELETE') {
    const oldRow = payload.old as Partial<T>;
    if (oldRow[keyField] === undefined) return prev;
    return prev.filter((item) => item[keyField] !== oldRow[keyField]);
  }

  return prev;
}

export function SmartHouseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isHouseMember, setIsHouseMember] = useState<boolean | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);

  const [subsystems, setSubsystems] = useState<Subsystem[]>([]);
  const [devices, setDevices] = useState<Device[]>([]);
  const [deviceCommands, setDeviceCommands] = useState<DeviceCommand[]>([]);
  const [controlLogs, setControlLogs] = useState<ControlLog[]>([]);
  const [controlLogsAvailable, setControlLogsAvailable] = useState<boolean>(true);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [sensorReadings, setSensorReadings] = useState<SensorReading[]>([]);
  const [errors, setErrors] = useState<TableErrors>(INITIAL_ERRORS);

  const [loading, setLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [realtimeStatus, setRealtimeStatus] =
    useState<RealtimeStatus>('connecting');
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null);
  const [sendingDeviceIds, setSendingDeviceIds] = useState<
    Record<string, boolean>
  >({});

  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(true);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notificationsEnabledRef = useRef<boolean>(true);
  useEffect(() => {
    notificationsEnabledRef.current = notificationsEnabled;
  }, [notificationsEnabled]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  // Sync preferences from localStorage on client mount
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const savedDark = localStorage.getItem('sh1_dark_mode');
        if (savedDark === 'true') {
          setDarkMode(true);
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
        const savedNotif = localStorage.getItem('sh1_notifications_enabled');
        if (savedNotif === 'false') {
          setNotificationsEnabled(false);
        }
      } catch {
        // Ignore storage access errors
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      try {
        localStorage.setItem('sh1_dark_mode', String(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  }, []);

  const toggleNotificationsEnabled = useCallback(() => {
    setNotificationsEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('sh1_notifications_enabled', String(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  }, []);

  const fetchUserMeta = useCallback(async (currentUser: User | null) => {
    if (!currentUser) {
      setProfile(null);
      setIsHouseMember(null);
      setErrors((prev) => ({ ...prev, profile: null }));
      return;
    }

    const meta = await fetchUserProfileAndMembership(currentUser.id);
    setProfile(meta.profile);
    setIsHouseMember(meta.isHouseMember);
    setErrors((prev) => ({ ...prev, profile: meta.profileError }));
  }, []);

  const fetchAllData = useCallback(
    async (activeUser: User | null) => {
      const [subRes, devRes, cmdRes, notifRes, sensorRes, logsRes] =
        await Promise.all([
          fetchSubsystems(),
          fetchDevices(),
          fetchDeviceCommands({ limit: 100 }),
          fetchNotifications({ limit: 150 }),
          fetchRecentSensorReadings(300),
          fetchControlLogs({ limit: 150 }),
        ]);

      const nextErrors: TableErrors = {
        subsystems: subRes.error,
        devices: devRes.error,
        deviceCommands: cmdRes.error,
        notifications: notifRes.error,
        sensorReadings: sensorRes.error,
        controlLogs: logsRes.error,
        profile: null,
      };

      if (!subRes.error) setSubsystems(subRes.data);
      if (!devRes.error) setDevices(devRes.data);
      if (!cmdRes.error) setDeviceCommands(cmdRes.data);
      if (!notifRes.error) setNotifications(notifRes.data);
      if (!sensorRes.error) setSensorReadings(sensorRes.data);

      setControlLogsAvailable(logsRes.available);
      if (logsRes.available && !logsRes.error) {
        setControlLogs(logsRes.data);
      } else if (!logsRes.available) {
        setControlLogs([]);
      }

      setErrors((prev) => ({ ...nextErrors, profile: prev.profile }));
      await fetchUserMeta(activeUser);
      setLastUpdatedAt(new Date().toISOString());
      setLoading(false);
      setIsRefreshing(false);
    },
    [fetchUserMeta]
  );

  // Initialize Auth session & listen to changes
  useEffect(() => {
    let mounted = true;

    getInitialSessionUser().then((sessionUser) => {
      if (!mounted) return;
      setUser(sessionUser);
      setAuthLoading(false);
      void fetchAllData(sessionUser);
    });

    const unsubscribeAuth = subscribeToAuthChanges((sessionUser) => {
      if (!mounted) return;
      setUser(sessionUser);
      setAuthLoading(false);
      void fetchAllData(sessionUser);
    });

    return () => {
      mounted = false;
      unsubscribeAuth();
    };
  }, [fetchAllData]);

  // Supabase Realtime subscriptions via iot/realtimeService
  useEffect(() => {
    return subscribeToHouseRealtime(user?.id, {
      onSubsystemChange: (payload) => {
        setSubsystems((prev) =>
          sortSubsystems(
            upsertByKey(
              prev as unknown as Record<string, unknown>[],
              payload,
              'type'
            ) as unknown as Subsystem[]
          )
        );
        setLastUpdatedAt(new Date().toISOString());
      },
      onDeviceChange: (payload) => {
        setDevices((prev) =>
          sortDevices(
            upsertByKey(
              prev as unknown as Record<string, unknown>[],
              payload,
              'id'
            ) as unknown as Device[]
          )
        );
        setLastUpdatedAt(new Date().toISOString());
      },
      onDeviceCommandChange: (payload) => {
        setDeviceCommands((prev) =>
          upsertByKey(
            prev as unknown as Record<string, unknown>[],
            payload,
            'id',
            true,
            100
          ) as unknown as DeviceCommand[]
        );
        setLastUpdatedAt(new Date().toISOString());
      },
      onNotificationChange: (payload) => {
        setNotifications((prev) =>
          upsertByKey(
            prev as unknown as Record<string, unknown>[],
            payload,
            'id',
            true,
            150
          ) as unknown as AppNotification[]
        );
        if (payload.eventType === 'INSERT' && notificationsEnabledRef.current) {
          const incoming = payload.new as Partial<AppNotification>;
          if (
            incoming.severity === 'critical' ||
            incoming.severity === 'warning'
          ) {
            addToast({
              title: incoming.title || 'Peringatan Sistem',
              description: incoming.message || undefined,
              variant: incoming.severity === 'critical' ? 'error' : 'warning',
            });
          }
        }
        setLastUpdatedAt(new Date().toISOString());
      },
      onSensorReadingInsert: (payload) => {
        setSensorReadings((prev) =>
          upsertByKey(
            prev as unknown as Record<string, unknown>[],
            payload,
            'id',
            true,
            300
          ) as unknown as SensorReading[]
        );
        setLastUpdatedAt(new Date().toISOString());
      },
      onControlLogChange: (payload) => {
        setControlLogsAvailable(true);
        setControlLogs((prev) =>
          upsertByKey(
            prev as unknown as Record<string, unknown>[],
            payload,
            'id',
            true,
            150
          ) as unknown as ControlLog[]
        );
        setLastUpdatedAt(new Date().toISOString());
      },
      onStatusChange: setRealtimeStatus,
    });
  }, [user?.id, addToast]);

  const refreshAll = useCallback(async () => {
    setIsRefreshing(true);
    await fetchAllData(user);
  }, [fetchAllData, user]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const { error } = await signInWithPassword(email, password);
      if (error) {
        return { error };
      }
      setAuthModalOpen(false);
      addToast({
        title: 'Berhasil Masuk',
        description: 'Menyinkronkan data Smart House 1...',
        variant: 'success',
      });
      return { error: null };
    },
    [addToast]
  );

  const signOut = useCallback(async () => {
    await signOutSession();
    addToast({
      title: 'Berhasil Keluar',
      description: 'Sesi akun telah diakhiri.',
      variant: 'info',
    });
  }, [addToast]);

  const getActorLabel = useCallback(() => {
    const displayName = profile?.name?.trim() || user?.email?.split('@')[0];
    return displayName ? `Web Control (${displayName})` : 'Web Control Room';
  }, [profile?.name, user?.email]);

  const sendDeviceAction = useCallback(
    async (device: Device, targetActive: boolean): Promise<boolean> => {
      const commandLabel = targetActive
        ? device.action_on_label
        : device.action_off_label;

      setSendingDeviceIds((prev) => ({ ...prev, [device.id]: true }));
      try {
        const { data, error } = await sendDeviceActionCommand({
          device,
          targetActive,
          actor: getActorLabel(),
          requestedBy: user?.id ?? null,
        });

        if (error) {
          addToast({
            title: `Gagal mengirim perintah ke ${device.name}`,
            description: error,
            variant: 'error',
          });
          return false;
        }

        if (data) {
          setDeviceCommands((prev) => {
            const exists = prev.some((c) => c.id === data.id);
            return exists ? prev : [data, ...prev].slice(0, 100);
          });
        }

        addToast({
          title: `Perintah dikirim: ${device.name}`,
          description: `${commandLabel} sedang diproses perangkat.`,
          variant: 'success',
        });
        return true;
      } finally {
        setSendingDeviceIds((prev) => ({ ...prev, [device.id]: false }));
      }
    },
    [addToast, getActorLabel, user?.id]
  );

  const toggleDeviceAutoMode = useCallback(
    async (device: Device, nextAutoMode: boolean): Promise<boolean> => {
      setSendingDeviceIds((prev) => ({ ...prev, [device.id]: true }));
      try {
        const { data, error } = await sendAutoModeCommand({
          device,
          nextAutoMode,
          actor: getActorLabel(),
          requestedBy: user?.id ?? null,
        });

        if (error) {
          addToast({
            title: `Gagal mengubah mode ${device.name}`,
            description: error,
            variant: 'error',
          });
          return false;
        }

        if (data) {
          setDeviceCommands((prev) => {
            const exists = prev.some((c) => c.id === data.id);
            return exists ? prev : [data, ...prev].slice(0, 100);
          });
        }

        addToast({
          title: `${device.name}: ${
            nextAutoMode ? 'Mode Otomatis' : 'Mode Manual'
          }`,
          description: 'Permintaan perubahan mode telah dikirim.',
          variant: 'success',
        });
        return true;
      } finally {
        setSendingDeviceIds((prev) => ({ ...prev, [device.id]: false }));
      }
    },
    [addToast, getActorLabel, user?.id]
  );

  const markNotificationRead = useCallback(
    async (id: string) => {
      const previous = notifications;
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );

      const { error } = await markNotificationAsRead(id);
      if (error) {
        setNotifications(previous);
        addToast({
          title: 'Gagal menandai notifikasi',
          description: error,
          variant: 'error',
        });
      }
    },
    [addToast, notifications]
  );

  const markAllNotificationsRead = useCallback(async () => {
    const unreadIds = notifications.filter((n) => !n.is_read).map((n) => n.id);
    if (unreadIds.length === 0) return;

    const previous = notifications;
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));

    const { error } = await markAllNotificationsAsRead();
    if (error) {
      setNotifications(previous);
      addToast({
        title: 'Gagal menandai semua notifikasi',
        description: error,
        variant: 'error',
      });
    } else {
      addToast({
        title: 'Semua notifikasi ditandai dibaca',
        variant: 'success',
      });
    }
  }, [addToast, notifications]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  const value = useMemo<SmartHouseContextValue>(
    () => ({
      user,
      profile,
      isHouseMember,
      authLoading,
      authModalOpen,
      setAuthModalOpen,
      signIn,
      signOut,
      subsystems,
      devices,
      deviceCommands,
      controlLogs,
      controlLogsAvailable,
      notifications,
      sensorReadings,
      errors,
      loading,
      isRefreshing,
      realtimeStatus,
      lastUpdatedAt,
      unreadCount,
      sendingDeviceIds,
      darkMode,
      toggleDarkMode,
      notificationsEnabled,
      toggleNotificationsEnabled,
      toasts,
      addToast,
      dismissToast,
      refreshAll,
      sendDeviceAction,
      toggleDeviceAutoMode,
      markNotificationRead,
      markAllNotificationsRead,
    }),
    [
      user,
      profile,
      isHouseMember,
      authLoading,
      authModalOpen,
      signIn,
      signOut,
      subsystems,
      devices,
      deviceCommands,
      controlLogs,
      controlLogsAvailable,
      notifications,
      sensorReadings,
      errors,
      loading,
      isRefreshing,
      realtimeStatus,
      lastUpdatedAt,
      unreadCount,
      sendingDeviceIds,
      darkMode,
      toggleDarkMode,
      notificationsEnabled,
      toggleNotificationsEnabled,
      toasts,
      addToast,
      dismissToast,
      refreshAll,
      sendDeviceAction,
      toggleDeviceAutoMode,
      markNotificationRead,
      markAllNotificationsRead,
    ]
  );

  return (
    <SmartHouseContext.Provider value={value}>
      {children}
    </SmartHouseContext.Provider>
  );
}

export function useSmartHouse(): SmartHouseContextValue {
  const ctx = useContext(SmartHouseContext);
  if (!ctx) {
    throw new Error(
      'useSmartHouse harus digunakan di dalam SmartHouseProvider.'
    );
  }
  return ctx;
}

