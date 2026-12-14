'use client';

import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { useSmartHouse } from '@/context/SmartHouseContext';
import { Device, DeviceId } from '@/types/smarthouse';
import {
  formatShortDateTime,
  getCommandStatusInfo,
  getDeviceDisplayName,
  getSubsystemTitle,
} from '@/lib/formatters';
import { DeviceIcon } from '@/components/SubsystemIcon';
import { EmptyOrRlsState } from '@/components/EmptyOrRlsState';
import { ConfirmDialog } from '@/components/ConfirmDialog';

type HistorySourceFilter = 'all' | 'commands' | 'logs';
type HistoryStatusFilter = 'all' | 'success' | 'sending' | 'failed';

interface UnifiedControlItem {
  id: string;
  source: 'commands' | 'logs';
  deviceLabel: string;
  deviceId?: string | null;
  commandLabel: string;
  actorLabel: string;
  status: string;
  error?: string | null;
  createdAt: string;
}

export default function KontrolPage() {
  const {
    devices,
    deviceCommands,
    controlLogs,
    controlLogsAvailable,
    errors,
    loading,
    isRefreshing,
    sendingDeviceIds,
    refreshAll,
    sendDeviceAction,
    toggleDeviceAutoMode,
  } = useSmartHouse();

  const [pendingAction, setPendingAction] = useState<{
    device: Device;
    targetActive: boolean;
  } | null>(null);

  const [sourceFilter, setSourceFilter] = useState<HistorySourceFilter>('all');
  const [statusFilter, setStatusFilter] = useState<HistoryStatusFilter>('all');
  const [deviceFilter, setDeviceFilter] = useState<string>('all');

  const deviceNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const d of devices) {
      map.set(d.id, d.name);
    }
    return map;
  }, [devices]);

  const handleActionClick = async (device: Device, targetActive: boolean) => {
    if (device.requires_confirmation) {
      setPendingAction({ device, targetActive });
      return;
    }
    await sendDeviceAction(device, targetActive);
  };

  const handleConfirmAction = async () => {
    if (!pendingAction) return;
    const { device, targetActive } = pendingAction;
    setPendingAction(null);
    await sendDeviceAction(device, targetActive);
  };

  const unifiedHistory = useMemo<UnifiedControlItem[]>(() => {
    const cmdItems: UnifiedControlItem[] = deviceCommands.map((cmd) => ({
      id: `cmd-${cmd.id}`,
      source: 'commands',
      deviceLabel: getDeviceDisplayName(
        cmd.device_id,
        deviceNameMap.get(cmd.device_id)
      ),
      deviceId: cmd.device_id,
      commandLabel: cmd.command_label,
      actorLabel: cmd.actor || 'Aplikasi Web / Mobile',
      status: cmd.status,
      error: cmd.error,
      createdAt: cmd.created_at,
    }));

    const logItems: UnifiedControlItem[] = controlLogs.map((log) => ({
      id: `log-${log.id}`,
      source: 'logs',
      deviceLabel: log.device_name,
      deviceId: log.device_id ?? null,
      commandLabel: log.command_label,
      actorLabel: log.actor || log.source || 'Otomatisasi Sistem',
      status: log.status,
      error: log.error ?? null,
      createdAt: log.created_at,
    }));

    let combined: UnifiedControlItem[] = [];
    if (sourceFilter === 'commands') {
      combined = cmdItems;
    } else if (sourceFilter === 'logs') {
      combined = logItems;
    } else {
      combined = [...cmdItems, ...logItems];
    }

    return combined
      .filter((item) => {
        if (statusFilter !== 'all' && item.status !== statusFilter) return false;
        if (deviceFilter !== 'all') {
          const targetName = getDeviceDisplayName(
            deviceFilter as DeviceId,
            deviceNameMap.get(deviceFilter)
          );
          if (
            item.deviceId !== deviceFilter &&
            item.deviceLabel.toLowerCase() !== targetName.toLowerCase()
          ) {
            return false;
          }
        }
        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [
    deviceCommands,
    controlLogs,
    deviceNameMap,
    sourceFilter,
    statusFilter,
    deviceFilter,
  ]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14201B] dark:text-white">
            Kontrol &amp; Otomatisasi
          </h1>
          <p className="text-sm text-[#5C6B63] dark:text-[#98A8A0]">
            Menekan tombol aksi manual akan menonaktifkan Mode Otomatis perangkat
            tersebut.
          </p>
        </div>

        <button
          type="button"
          onClick={refreshAll}
          disabled={isRefreshing}
          className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7DF] bg-white px-3.5 py-2 text-xs font-semibold text-[#14201B] shadow-2xs transition hover:bg-[#F3F4EE] disabled:opacity-60 dark:border-[#253630] dark:bg-[#131D1A] dark:text-[#E8EFEA]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          Muat Ulang
        </button>
      </div>

      {/* Section: Pengendalian Perangkat */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold text-[#14201B] dark:text-white">
          Pengendalian Perangkat
        </h2>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-48 animate-pulse rounded-2xl border border-[#E5E7DF] bg-white p-5 dark:border-[#253630] dark:bg-[#131D1A]"
              />
            ))}
          </div>
        ) : devices.length === 0 ? (
          <EmptyOrRlsState
            title="Belum Ada Perangkat Terdaftar"
            description="Perangkat Palang Parkir, Jemuran Pakaian, Lampu LED Rumah, dan Alarm Darurat belum terbaca."
            error={errors.devices}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {devices.map((device) => {
              const latestCmd = deviceCommands.find(
                (c) => c.device_id === device.id
              );
              const isSending =
                Boolean(sendingDeviceIds[device.id]) ||
                latestCmd?.status === 'sending';

              const statusText = device.is_active
                ? device.active_label
                : device.inactive_label;

              const onDisabled = isSending || device.is_active;
              const offDisabled = isSending || !device.is_active;

              return (
                <div
                  key={device.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#E5E7DF] bg-white p-5 shadow-2xs dark:border-[#253630] dark:bg-[#131D1A]"
                >
                  <div>
                    {/* Device Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <DeviceIcon
                          deviceId={device.id}
                          isActive={device.is_active}
                        />
                        <div>
                          <h3 className="text-base font-bold text-[#14201B] dark:text-white">
                            {device.name}
                          </h3>
                          <p className="text-xs text-[#5C6B63] dark:text-[#98A8A0]">
                            {getSubsystemTitle(device.subsystem)}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                          device.is_active
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            device.is_active ? 'bg-emerald-500' : 'bg-slate-400'
                          }`}
                        />
                        {statusText}
                      </span>
                    </div>

                    {/* Auto Mode Toggle Box */}
                    <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-[#F3F4EE] px-4 py-3 dark:bg-[#1B2925]">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#14201B] dark:text-white">
                          {device.is_auto_mode ? 'Mode Otomatis' : 'Mode Manual'}
                        </p>
                        <p className="mt-0.5 text-xs text-[#5C6B63] dark:text-[#98A8A0]">
                          {device.automation_rule ||
                            'Diatur berdasarkan pembacaan sensor subsistem'}
                        </p>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={device.is_auto_mode}
                        aria-label={`Ubah mode otomatis untuk ${device.name}`}
                        disabled={isSending}
                        onClick={() =>
                          toggleDeviceAutoMode(device, !device.is_auto_mode)
                        }
                        className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${
                          device.is_auto_mode
                            ? 'bg-[#144738]'
                            : 'bg-slate-300 dark:bg-slate-600'
                        }`}
                      >
                        <span
                          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                            device.is_auto_mode ? 'translate-x-5' : 'translate-x-0.5'
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Dual Action Buttons */}
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={onDisabled}
                      onClick={() => handleActionClick(device, true)}
                      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                        onDisabled
                          ? 'cursor-not-allowed bg-[#E5E7DF]/80 text-[#9AA39E] dark:bg-[#1E2A26] dark:text-[#5F6F67]'
                          : 'bg-[#144738] text-white shadow-xs hover:bg-[#1B5C49]'
                      }`}
                    >
                      {isSending && !device.is_active && (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      )}
                      {device.action_on_label}
                    </button>

                    <button
                      type="button"
                      disabled={offDisabled}
                      onClick={() => handleActionClick(device, false)}
                      className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                        offDisabled
                          ? 'cursor-not-allowed border-[#E5E7DF] bg-white text-[#A6AFA9] dark:border-[#253630] dark:bg-[#131D1A] dark:text-[#5F6F67]'
                          : 'border-[#144738]/30 bg-white text-[#144738] hover:bg-emerald-50 dark:border-emerald-700/60 dark:bg-[#131D1A] dark:text-emerald-300 dark:hover:bg-emerald-950/40'
                      }`}
                    >
                      {isSending && device.is_active && (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      )}
                      {device.action_off_label}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Section: Riwayat Controlling */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#14201B] dark:text-white">
            Riwayat Controlling
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            {/* Source Filter */}
            <div className="flex items-center rounded-xl border border-[#E5E7DF] bg-white p-1 text-xs dark:border-[#253630] dark:bg-[#131D1A]">
              <button
                type="button"
                onClick={() => setSourceFilter('all')}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  sourceFilter === 'all'
                    ? 'bg-[#144738] text-white'
                    : 'text-[#5C6B63] dark:text-[#98A8A0]'
                }`}
              >
                Semua
              </button>
              <button
                type="button"
                onClick={() => setSourceFilter('commands')}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  sourceFilter === 'commands'
                    ? 'bg-[#144738] text-white'
                    : 'text-[#5C6B63] dark:text-[#98A8A0]'
                }`}
              >
                Perintah ({deviceCommands.length})
              </button>
              {controlLogsAvailable && (
                <button
                  type="button"
                  onClick={() => setSourceFilter('logs')}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                    sourceFilter === 'logs'
                      ? 'bg-[#144738] text-white'
                      : 'text-[#5C6B63] dark:text-[#98A8A0]'
                  }`}
                >
                  Log Kontrol ({controlLogs.length})
                </button>
              )}
            </div>

            {/* Status Filter */}
            <select
              aria-label="Filter status perintah"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as HistoryStatusFilter)
              }
              className="rounded-xl border border-[#E5E7DF] bg-white px-3 py-1.5 text-xs font-semibold text-[#14201B] outline-none dark:border-[#253630] dark:bg-[#131D1A] dark:text-[#E8EFEA]"
            >
              <option value="all">Semua Status</option>
              <option value="success">Berhasil</option>
              <option value="sending">Mengirim</option>
              <option value="failed">Gagal</option>
            </select>

            {/* Device Filter */}
            <select
              aria-label="Filter perangkat"
              value={deviceFilter}
              onChange={(e) => setDeviceFilter(e.target.value)}
              className="rounded-xl border border-[#E5E7DF] bg-white px-3 py-1.5 text-xs font-semibold text-[#14201B] outline-none dark:border-[#253630] dark:bg-[#131D1A] dark:text-[#E8EFEA]"
            >
              <option value="all">Semua Perangkat</option>
              {devices.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {unifiedHistory.length === 0 ? (
          <EmptyOrRlsState
            compact
            title="Belum Ada Riwayat Controlling"
            description="Riwayat perintah manual maupun otomatisasi perangkat akan muncul di sini secara otomatis."
            error={errors.deviceCommands}
          />
        ) : (
          <div className="space-y-2.5">
            {unifiedHistory.slice(0, 60).map((item) => {
              const st = getCommandStatusInfo(item.status);

              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7DF] bg-white px-4 py-3.5 shadow-2xs dark:border-[#253630] dark:bg-[#131D1A]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {item.status === 'success' ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    ) : item.status === 'failed' ? (
                      <XCircle className="h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />
                    ) : (
                      <Clock className="h-5 w-5 shrink-0 text-amber-500" />
                    )}

                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#14201B] dark:text-white">
                        {item.deviceLabel} • {item.commandLabel}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-[#5C6B63] dark:text-[#98A8A0]">
                        {item.actorLabel} • {formatShortDateTime(item.createdAt)}
                      </p>
                      {item.error && (
                        <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                          Error: {item.error}
                        </p>
                      )}
                    </div>
                  </div>

                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${st.badgeClass}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${st.dotClass}`} />
                    {st.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Confirmation Dialog for sensitive devices */}
      <ConfirmDialog
        open={Boolean(pendingAction)}
        title={`Konfirmasi Aksi: ${pendingAction?.device.name ?? ''}`}
        description={`Apakah Anda yakin ingin menjalankan perintah "${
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
        onConfirm={handleConfirmAction}
        onCancel={() => setPendingAction(null)}
      />
    </div>
  );
}

