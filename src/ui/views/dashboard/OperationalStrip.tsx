'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  Loader2,
  SlidersHorizontal,
  XCircle,
} from 'lucide-react';
import { useSmartHouse } from '@/state/SmartHouseContext';
import { Device } from '@/iot/types';
import {
  formatShortDateTime,
  getCommandStatusInfo,
  getDeviceDisplayName,
  getSeverityInfo,
  getSubsystemTitle,
} from '@/lib/formatters';
import { DeviceIcon } from '@/ui/common/SubsystemIcon';
import { ConfirmDialog } from '@/ui/common/ConfirmDialog';

export function OperationalStrip() {
  const {
    devices,
    deviceCommands,
    controlLogs,
    notifications,
    sendingDeviceIds,
    sendDeviceAction,
    markNotificationRead,
  } = useSmartHouse();

  const [nowMs, setNowMs] = useState<number>(0);
  const [pendingAction, setPendingAction] = useState<{
    device: Device;
    targetActive: boolean;
  } | null>(null);

  const hasAnySending = deviceCommands.some((c) => c.status === 'sending');
  useEffect(() => {
    if (!hasAnySending) return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) setNowMs(Date.now());
    });
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 3000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [hasAnySending]);

  const handleQuickAction = async (device: Device) => {
    const targetActive = !device.is_active;
    if (device.requires_confirmation) {
      setPendingAction({ device, targetActive });
      return;
    }
    await sendDeviceAction(device, targetActive);
  };

  const handleConfirm = async () => {
    if (!pendingAction) return;
    const { device, targetActive } = pendingAction;
    setPendingAction(null);
    await sendDeviceAction(device, targetActive);
  };

  const recentControlItems =
    deviceCommands.length > 0
      ? deviceCommands.slice(0, 4).map((cmd) => ({
          id: cmd.id,
          title: `${getDeviceDisplayName(cmd.device_id)} • ${cmd.command_label}`,
          subtitle: `${cmd.actor || 'Sistem'} • ${formatShortDateTime(cmd.created_at)}`,
          status: cmd.status,
        }))
      : controlLogs.slice(0, 4).map((log) => ({
          id: log.id,
          title: `${log.device_name} • ${log.command_label}`,
          subtitle: `${log.actor || 'Otomatisasi Sistem'} • ${formatShortDateTime(log.created_at)}`,
          status: log.status,
        }));

  const recentNotifications = notifications.slice(0, 4);

  return (
    <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="rounded-[22px] border border-[#DCE4DC] bg-white p-5 shadow-2xs lg:col-span-5 dark:border-[#20322B] dark:bg-[#111B17]">
        <div className="flex items-center justify-between border-b border-[#DCE4DC] pb-3 dark:border-[#20322B]">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[#144738] dark:text-emerald-300" />
            <h3 className="text-sm font-bold text-[#121D18] dark:text-white">
              Kontrol Cepat Perangkat
            </h3>
          </div>
          <Link
            href="/kontrol"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#144738] hover:underline dark:text-emerald-300"
          >
            Semua Kontrol
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-3 space-y-2">
          {devices.length === 0 ? (
            <p className="rounded-xl bg-[#F2F5F2] p-4 text-center text-xs text-[#55635C] dark:bg-[#182520] dark:text-[#98A8A0]">
              Belum ada perangkat terdaftar.
            </p>
          ) : (
            devices.map((device) => {
              const latestCmd = deviceCommands.find(
                (c) => c.device_id === device.id
              );
              const isFreshSending =
                latestCmd?.status === 'sending' &&
                nowMs > 0 &&
                nowMs - new Date(latestCmd.created_at).getTime() < 12_000;
              const isSending =
                Boolean(sendingDeviceIds[device.id]) || isFreshSending;
              const hasQueuedCommand =
                latestCmd?.status === 'sending' && !isSending;
              const actionLabel = device.is_active
                ? device.action_off_label
                : device.action_on_label;
              const stateLabel = device.is_active
                ? device.active_label
                : device.inactive_label;

              return (
                <div
                  key={device.id}
                  className="flex items-center justify-between gap-2.5 rounded-xl border border-[#DCE4DC] bg-[#F8FAF8] px-3 py-2 dark:border-[#20322B] dark:bg-[#16221E]"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <DeviceIcon
                      deviceId={device.id}
                      isActive={device.is_active}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#121D18] dark:text-white">
                        {device.name}
                      </p>
                      <p className="truncate text-[11px] text-[#55635C] dark:text-[#98A8A0]">
                        <span
                          className={
                            device.is_active
                              ? 'font-semibold text-emerald-700 dark:text-emerald-300'
                              : ''
                          }
                        >
                          {stateLabel}
                        </span>{' '}
                        • {device.is_auto_mode ? 'Otomatis' : 'Manual'}
                        {hasQueuedCommand && (
                          <span className="ml-1 font-medium text-amber-600 dark:text-amber-300">
                            • Menunggu perangkat
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isSending}
                    onClick={() => handleQuickAction(device)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition disabled:opacity-60 ${
                      device.is_active
                        ? 'border border-[#144738]/30 bg-white text-[#144738] hover:bg-emerald-50 dark:border-emerald-700/60 dark:bg-[#111B17] dark:text-emerald-300'
                        : 'bg-[#144738] text-white hover:bg-[#1B5C49]'
                    }`}
                  >
                    {isSending && <Loader2 className="h-3 w-3 animate-spin" />}
                    {actionLabel}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className="rounded-[22px] border border-[#DCE4DC] bg-white p-5 shadow-2xs lg:col-span-4 dark:border-[#20322B] dark:bg-[#111B17]">
        <div className="flex items-center justify-between border-b border-[#DCE4DC] pb-3 dark:border-[#20322B]">
          <h3 className="text-sm font-bold text-[#121D18] dark:text-white">
            Riwayat Controlling
          </h3>
          <Link
            href="/kontrol"
            className="text-xs font-semibold text-[#144738] hover:underline dark:text-emerald-300"
          >
            Detail →
          </Link>
        </div>

        <div className="mt-3 space-y-2">
          {recentControlItems.length === 0 ? (
            <p className="rounded-xl bg-[#F2F5F2] p-4 text-center text-xs text-[#55635C] dark:bg-[#182520] dark:text-[#98A8A0]">
              Belum ada riwayat pengendalian.
            </p>
          ) : (
            recentControlItems.map((item) => {
              const st = getCommandStatusInfo(item.status);
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#DCE4DC] bg-[#F8FAF8] px-3 py-2.5 dark:border-[#20322B] dark:bg-[#16221E]"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    {item.status === 'success' ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    ) : item.status === 'failed' ? (
                      <XCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                    ) : (
                      <Clock className="h-4 w-4 shrink-0 text-amber-500" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#121D18] dark:text-white">
                        {item.title}
                      </p>
                      <p className="truncate text-[10px] tabular-nums text-[#55635C] dark:text-[#98A8A0]">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${st.badgeClass}`}
                  >
                    {st.label}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className="rounded-[22px] border border-[#DCE4DC] bg-white p-5 shadow-2xs lg:col-span-3 dark:border-[#20322B] dark:bg-[#111B17]">
        <div className="flex items-center justify-between border-b border-[#DCE4DC] pb-3 dark:border-[#20322B]">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-[#144738] dark:text-emerald-300" />
            <h3 className="text-sm font-bold text-[#121D18] dark:text-white">
              Notifikasi
            </h3>
          </div>
          <Link
            href="/notifikasi"
            className="text-xs font-semibold text-[#144738] hover:underline dark:text-emerald-300"
          >
            Semua →
          </Link>
        </div>

        <div className="mt-3 space-y-2">
          {recentNotifications.length === 0 ? (
            <p className="rounded-xl bg-[#F2F5F2] p-4 text-center text-xs text-[#55635C] dark:bg-[#182520] dark:text-[#98A8A0]">
              Belum ada notifikasi.
            </p>
          ) : (
            recentNotifications.map((notif) => {
              const sev = getSeverityInfo(notif.severity);
              const stripe =
                notif.severity === 'critical'
                  ? 'bg-red-500'
                  : notif.severity === 'warning'
                    ? 'bg-amber-500'
                    : 'bg-emerald-600';

              return (
                <div
                  key={notif.id}
                  onClick={() => {
                    if (!notif.is_read) void markNotificationRead(notif.id);
                  }}
                  className={`relative overflow-hidden rounded-xl border border-[#DCE4DC] bg-[#F8FAF8] py-2.5 pr-3 pl-3.5 transition dark:border-[#20322B] dark:bg-[#16221E] ${
                    !notif.is_read ? 'cursor-pointer hover:bg-[#F0F4F0]' : 'opacity-75'
                  }`}
                >
                  <span
                    className={`absolute inset-y-0 left-0 w-1 ${
                      notif.is_read ? 'bg-[#CFD6CF]' : stripe
                    }`}
                  />
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-xs font-bold text-[#121D18] dark:text-white">
                      {notif.title}
                    </p>
                    {!notif.is_read && (
                      <span
                        className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${sev.dotClass}`}
                      />
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-[10px] tabular-nums text-[#55635C] dark:text-[#98A8A0]">
                    {getSubsystemTitle(notif.subsystem)} •{' '}
                    {formatShortDateTime(notif.created_at)}
                  </p>
                </div>
              );
            })
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingAction)}
        title={`Konfirmasi Aksi: ${pendingAction?.device.name ?? ''}`}
        description={`Jalankan perintah "${
          pendingAction?.targetActive
            ? pendingAction.device.action_on_label
            : pendingAction?.device.action_off_label
        }" pada ${pendingAction?.device.name}? Mode Otomatis perangkat akan dinonaktifkan sementara.`}
        confirmLabel={
          pendingAction?.targetActive
            ? pendingAction.device.action_on_label
            : pendingAction?.device.action_off_label
        }
        danger={Boolean(pendingAction?.targetActive)}
        onConfirm={handleConfirm}
        onCancel={() => setPendingAction(null)}
      />
    </section>
  );
}

