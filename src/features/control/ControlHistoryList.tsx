'use client';

import { useMemo, useState } from 'react';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { ControlLog, Device, DeviceCommand, DeviceId } from '@/types/smarthouse';
import {
  formatShortDateTime,
  getCommandStatusInfo,
  getDeviceDisplayName,
} from '@/lib/formatters';
import { EmptyOrRlsState } from '@/components/ui/EmptyOrRlsState';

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

interface ControlHistoryListProps {
  devices: Device[];
  deviceCommands: DeviceCommand[];
  controlLogs: ControlLog[];
  controlLogsAvailable: boolean;
  error: string | null;
}

export function ControlHistoryList({
  devices,
  deviceCommands,
  controlLogs,
  controlLogsAvailable,
  error,
}: ControlHistoryListProps) {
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
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xs font-bold tracking-wider text-[#55635C] uppercase dark:text-[#98A8A0]">
          Riwayat Controlling
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-xl border border-[#E4E6DE] bg-white p-1 text-xs dark:border-[#22332D] dark:bg-[#121C19]">
            <button
              type="button"
              onClick={() => setSourceFilter('all')}
              className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                sourceFilter === 'all'
                  ? 'bg-[#144738] text-white'
                  : 'text-[#55635C] dark:text-[#98A8A0]'
              }`}
            >
              Semua
            </button>
            <button
              type="button"
              onClick={() => setSourceFilter('commands')}
              className={`rounded-lg px-2.5 py-1 font-semibold tabular-nums transition ${
                sourceFilter === 'commands'
                  ? 'bg-[#144738] text-white'
                  : 'text-[#55635C] dark:text-[#98A8A0]'
              }`}
            >
              Perintah ({deviceCommands.length})
            </button>
            {controlLogsAvailable && (
              <button
                type="button"
                onClick={() => setSourceFilter('logs')}
                className={`rounded-lg px-2.5 py-1 font-semibold tabular-nums transition ${
                  sourceFilter === 'logs'
                    ? 'bg-[#144738] text-white'
                    : 'text-[#55635C] dark:text-[#98A8A0]'
                }`}
              >
                Log Kontrol ({controlLogs.length})
              </button>
            )}
          </div>

          <select
            aria-label="Filter status perintah"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as HistoryStatusFilter)
            }
            className="rounded-xl border border-[#E4E6DE] bg-white px-3 py-1.5 text-xs font-semibold text-[#121D18] outline-none dark:border-[#22332D] dark:bg-[#121C19] dark:text-[#E7EEE9]"
          >
            <option value="all">Semua Status</option>
            <option value="success">Berhasil</option>
            <option value="sending">Mengirim</option>
            <option value="failed">Gagal</option>
          </select>

          <select
            aria-label="Filter perangkat"
            value={deviceFilter}
            onChange={(e) => setDeviceFilter(e.target.value)}
            className="rounded-xl border border-[#E4E6DE] bg-white px-3 py-1.5 text-xs font-semibold text-[#121D18] outline-none dark:border-[#22332D] dark:bg-[#121C19] dark:text-[#E7EEE9]"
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
          error={error}
        />
      ) : (
        <div className="divide-y divide-[#E4E6DE] overflow-hidden rounded-2xl border border-[#E4E6DE] bg-white dark:divide-[#22332D] dark:border-[#22332D] dark:bg-[#121C19]">
          {unifiedHistory.slice(0, 60).map((item) => {
            const st = getCommandStatusInfo(item.status);

            return (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition hover:bg-[#F9F9F6] dark:hover:bg-[#16221E]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {item.status === 'success' ? (
                    <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  ) : item.status === 'failed' ? (
                    <XCircle className="h-4.5 w-4.5 shrink-0 text-red-600 dark:text-red-400" />
                  ) : (
                    <Clock className="h-4.5 w-4.5 shrink-0 text-amber-500" />
                  )}

                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#121D18] dark:text-white">
                      {item.deviceLabel} • {item.commandLabel}
                    </p>
                    <p className="mt-0.5 truncate text-xs tabular-nums text-[#55635C] dark:text-[#98A8A0]">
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
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${st.badgeClass}`}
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
  );
}

