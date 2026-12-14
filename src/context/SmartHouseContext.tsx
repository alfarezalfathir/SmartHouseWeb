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
import type { RealtimePostgresChangesPayload, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import {
  AppNotification,
  ControlLog,
  Device,
  DeviceCommand,
  Profile,
  RealtimeStatus,
  SensorReading,
  Subsystem,
} from '@/types/smarthouse';
import { DEVICE_ORDER, SUBSYSTEM_ORDER } from '@/lib/constants';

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

const SmartHouseContext = createContext<SmartHouseContextValue | undefined>(undefined);

const INITIAL_ERRORS: TableErrors = {
  subsystems: null,
  devices: null,
  deviceCommands: null,
  notifications: null,
  sensorReadings: null,
  controlLogs: null,
  profile: null,
};

function sortSubsystems(list: Subsystem[]): Subsystem[] {
  return [...list].sort((a, b) => {
    const idxA = SUBSYSTEM_ORDER.indexOf(a.type);
    const idxB = SUBSYSTEM_ORDER.indexOf(b.type);
    return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
  });
}

function sortDevices(list: Device[]): Device[] {
  return [...list].sort((a, b) => {
    const idxA = DEVICE_ORDER.indexOf(a.id);
    const idxB = DEVICE_ORDER.indexOf(b.id);
    return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
  });
}

function upsertByKey<T extends Record<string, unknown>>(
  prev: T[],
  payload: RealtimePostgresChangesPayload<T>,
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
    return prev.map((item) => (item[keyField] === nextRow[keyField] ? nextRow : item));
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
  const [realtimeStatus, setRealtimeStatus] = useState<RealtimeStatus>('connecting');
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null);
  const [sendingDeviceIds, setSendingDeviceIds] = useState<Record<string, boolean>>({});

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

  const addToast = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 5000);
    },
    []
  );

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

    const [profileRes, memberRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', currentUser.id).maybeSingle(),
      supabase
        .from('house_members')
        .select('*')
        .eq('user_id', currentUser.id)
        .maybeSingle(),
    ]);

    if (profileRes.error) {
      setErrors((prev) => ({ ...prev, profile: profileRes.error.message }));
      setProfile(null);
    } else {
      setErrors((prev) => ({ ...prev, profile: null }));
      setProfile((profileRes.data as Profile | null) ?? null);
    }

    if (memberRes.error) {
      setIsHouseMember(null);
    } else {
      setIsHouseMember(Boolean(memberRes.data));
    }
  }, []);

  const fetchAllData = useCallback(async (activeUser: User | null) => {
    const [
      subRes,
      devRes,
      cmdRes,
      notifRes,
      sensorRes,
      logsRes,
    ] = await Promise.all([
      supabase.from('subsystems').select('*'),
      supabase.from('devices').select('*'),
      supabase
        .from('device_commands')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100),
      supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(150),
      supabase
        .from('sensor_readings')
        .select('*')
        .order('recorded_at', { ascending: false })
        .limit(300),
      supabase
        .from('control_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(150),
    ]);

    const nextErrors: TableErrors = {
      subsystems: subRes.error ? subRes.error.message : null,
      devices: devRes.error ? devRes.error.message : null,
      deviceCommands: cmdRes.error ? cmdRes.error.message : null,
      notifications: notifRes.error ? notifRes.error.message : null,
      sensorReadings: sensorRes.error ? sensorRes.error.message : null,
      controlLogs: null,
      profile: null,
    };

    if (!subRes.error) {
      setSubsystems(sortSubsystems((subRes.data as Subsystem[]) || []));
    }
    if (!devRes.error) {
      setDevices(sortDevices((devRes.data as Device[]) || []));
    }
    if (!cmdRes.error) {
      setDeviceCommands((cmdRes.data as DeviceCommand[]) || []);
    }
    if (!notifRes.error) {
      setNotifications((notifRes.data as AppNotification[]) || []);
    }
    if (!sensorRes.error) {
      setSensorReadings((sensorRes.data as SensorReading[]) || []);
    }

    if (logsRes.error) {
      const msg = logsRes.error.message.toLowerCase();
      if (msg.includes('does not exist') || msg.includes('schema cache') || logsRes.error.code === '42P01') {
        setControlLogsAvailable(false);
        setControlLogs([]);
      } else {
        setControlLogsAvailable(true);
        nextErrors.controlLogs = logsRes.error.message;
      }
    } else {
      setControlLogsAvailable(true);
      setControlLogs((logsRes.data as ControlLog[]) || []);
    }

    setErrors((prev) => ({ ...nextErrors, profile: prev.profile }));
    await fetchUserMeta(activeUser);
    setLastUpdatedAt(new Date().toISOString());
    setLoading(false);
    setIsRefreshing(false);
  }, [fetchUserMeta]);

  // Initialize Auth session & listen to changes
  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const sessionUser = data.session?.user ?? null;
      setUser(sessionUser);
      setAuthLoading(false);
      fetchAllData(sessionUser);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      const sessionUser = session?.user ?? null;
      setUser(sessionUser);
      setAuthLoading(false);
      fetchAllData(sessionUser);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchAllData]);

  // Supabase Realtime subscriptions (postgres_changes)
  useEffect(() => {
    const channel = supabase
      .channel(`smarthouse-realtime-${user?.id ?? 'anon'}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'subsystems' },
        (payload) => {
          setSubsystems((prev) =>
            sortSubsystems(
              upsertByKey(
                prev as unknown as Record<string, unknown>[],
                payload as unknown as RealtimePostgresChangesPayload<Record<string, unknown>>,
                'type'
              ) as unknown as Subsystem[]
            )
          );
          setLastUpdatedAt(new Date().toISOString());
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'devices' },
        (payload) => {
          setDevices((prev) =>
            sortDevices(
              upsertByKey(
                prev as unknown as Record<string, unknown>[],
                payload as unknown as RealtimePostgresChangesPayload<Record<string, unknown>>,
                'id'
              ) as unknown as Device[]
            )
          );
          setLastUpdatedAt(new Date().toISOString());
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'device_commands' },
        (payload) => {
          setDeviceCommands((prev) =>
            upsertByKey(
              prev as unknown as Record<string, unknown>[],
              payload as unknown as RealtimePostgresChangesPayload<Record<string, unknown>>,
              'id',
              true,
              100
            ) as unknown as DeviceCommand[]
          );
          setLastUpdatedAt(new Date().toISOString());
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications' },
        (payload) => {
          setNotifications((prev) =>
            upsertByKey(
              prev as unknown as Record<string, unknown>[],
              payload as unknown as RealtimePostgresChangesPayload<Record<string, unknown>>,
              'id',
              true,
              150
            ) as unknown as AppNotification[]
          );
          if (payload.eventType === 'INSERT' && notificationsEnabledRef.current) {
            const incoming = payload.new as Partial<AppNotification>;
            if (incoming.severity === 'critical' || incoming.severity === 'warning') {
              addToast({
                title: incoming.title || 'Peringatan Sistem',
                description: incoming.message || undefined,
                variant: incoming.severity === 'critical' ? 'error' : 'warning',
              });
            }
          }
          setLastUpdatedAt(new Date().toISOString());
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'sensor_readings' },
        (payload) => {
          setSensorReadings((prev) =>
            upsertByKey(
              prev as unknown as Record<string, unknown>[],
              payload as unknown as RealtimePostgresChangesPayload<Record<string, unknown>>,
              'id',
              true,
              300
            ) as unknown as SensorReading[]
          );
          setLastUpdatedAt(new Date().toISOString());
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'control_logs' },
        (payload) => {
          setControlLogsAvailable(true);
          setControlLogs((prev) =>
            upsertByKey(
              prev as unknown as Record<string, unknown>[],
              payload as unknown as RealtimePostgresChangesPayload<Record<string, unknown>>,
              'id',
              true,
              150
            ) as unknown as ControlLog[]
          );
          setLastUpdatedAt(new Date().toISOString());
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setRealtimeStatus('connected');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setRealtimeStatus('reconnecting');
        } else if (status === 'CLOSED') {
          setRealtimeStatus('disconnected');
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, addToast]);

  const refreshAll = useCallback(async () => {
    setIsRefreshing(true);
    await fetchAllData(user);
  }, [fetchAllData, user]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      return { error: error.message };
    }
    setAuthModalOpen(false);
    addToast({
      title: 'Berhasil Masuk',
      description: 'Menyinkronkan data Smart House 1...',
      variant: 'success',
    });
    return { error: null };
  }, [addToast]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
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
        const { data, error } = await supabase
          .from('device_commands')
          .insert({
            device_id: device.id,
            target_active: targetActive,
            target_auto_mode: false,
            command_label: commandLabel,
            status: 'sending',
            actor: getActorLabel(),
            requested_by: user?.id ?? null,
          })
          .select()
          .single();

        if (error) {
          addToast({
            title: `Gagal mengirim perintah ke ${device.name}`,
            description: error.message,
            variant: 'error',
          });
          return false;
        }

        if (data) {
          const inserted = data as DeviceCommand;
          setDeviceCommands((prev) => {
            const exists = prev.some((c) => c.id === inserted.id);
            return exists ? prev : [inserted, ...prev].slice(0, 100);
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
      const commandLabel = nextAutoMode
        ? 'Ubah ke Mode Otomatis'
        : 'Ubah ke Mode Manual';

      setSendingDeviceIds((prev) => ({ ...prev, [device.id]: true }));
      try {
        let result = await supabase
          .from('device_commands')
          .insert({
            device_id: device.id,
            target_active: null,
            target_auto_mode: nextAutoMode,
            command_label: commandLabel,
            status: 'sending',
            actor: getActorLabel(),
            requested_by: user?.id ?? null,
          })
          .select()
          .single();

        // Fallback if schema defines target_active as NOT NULL
        if (result.error && result.error.code === '23502') {
          result = await supabase
            .from('device_commands')
            .insert({
              device_id: device.id,
              target_active: device.is_active,
              target_auto_mode: nextAutoMode,
              command_label: commandLabel,
              status: 'sending',
              actor: getActorLabel(),
              requested_by: user?.id ?? null,
            })
            .select()
            .single();
        }

        if (result.error) {
          addToast({
            title: `Gagal mengubah mode ${device.name}`,
            description: result.error.message,
            variant: 'error',
          });
          return false;
        }

        if (result.data) {
          const inserted = result.data as DeviceCommand;
          setDeviceCommands((prev) => {
            const exists = prev.some((c) => c.id === inserted.id);
            return exists ? prev : [inserted, ...prev].slice(0, 100);
          });
        }

        addToast({
          title: `${device.name}: ${nextAutoMode ? 'Mode Otomatis' : 'Mode Manual'}`,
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

      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', id);

      if (error) {
        setNotifications(previous);
        addToast({
          title: 'Gagal menandai notifikasi',
          description: error.message,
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

    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('is_read', false);

    if (error) {
      setNotifications(previous);
      addToast({
        title: 'Gagal menandai semua notifikasi',
        description: error.message,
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
    throw new Error('useSmartHouse harus digunakan di dalam SmartHouseProvider.');
  }
  return ctx;
}
