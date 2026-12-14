'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Activity, ArrowRight, Loader2, SlidersHorizontal } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSmartHouse } from '@/context/SmartHouseContext';
import { Device } from '@/types/smarthouse';
import { formatClockTime, formatFullDateTime, getSubsystemTitle } from '@/lib/formatters';
import { formatSensorValue } from '@/features/sensors/ParameterChartCard';
import { DeviceIcon } from '@/components/ui/SubsystemIcon';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

export function LiveTelemetryPanel() {
  const {
    sensorReadings,
    devices,
    deviceCommands,
    sendingDeviceIds,
    sendDeviceAction,
  } = useSmartHouse();

  const [selectedParam, setSelectedParam] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<{
    device: Device;
    targetActive: boolean;
  } | null>(null);

  const availableParams = useMemo(() => {
    const seen = new Set<string>();
    for (const r of sensorReadings) {
      if (r.parameter_name) seen.add(r.parameter_name);
    }
    return Array.from(seen);
  }, [sensorReadings]);

  const activeParam =
    selectedParam && availableParams.includes(selectedParam)
      ? selectedParam
      : availableParams[0] ?? null;

  const chartSeries = useMemo(() => {
    if (!activeParam) return null;

    const matching = sensorReadings
      .filter((r) => r.parameter_name === activeParam)
      .slice(0, 40)
      .sort(
        (a, b) =>
          new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime()
      );

    if (matching.length === 0) return null;

    const points = matching.map((r) => ({
      timeLabel: formatClockTime(r.recorded_at).slice(0, 5),
      recorded_at: r.recorded_at,
      value: Number(r.value),
    }));

    const values = points.map((p) => p.value).filter((v) => !Number.isNaN(v));
    const latest = values[values.length - 1] ?? 0;
    const min = values.length > 0 ? Math.min(...values) : 0;
    const max = values.length > 0 ? Math.max(...values) : 0;
    const unit = matching.find((m) => m.unit)?.unit ?? null;
    const subsystem = matching[0].subsystem;

    return { points, latest, min, max, unit, subsystem };
  }, [activeParam, sensorReadings]);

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

  return (
    <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left 7 cols: Compact Live Sensor Trend Chart */}
      <div className="flex flex-col justify-between rounded-2xl border border-[#E4E6DE] bg-white p-5 lg:col-span-7 dark:border-[#22332D] dark:bg-[#121C19]">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E6DE] pb-3.5 dark:border-[#22332D]">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#144738] dark:text-emerald-300" />
              <h2 className="text-sm font-bold text-[#121D18] dark:text-white">
                Tren Sensor Real-Time
              </h2>
            </div>

            <Link
              href="/grafik"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#144738] hover:underline dark:text-emerald-300"
            >
              Grafik Lengkap
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {availableParams.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {availableParams.slice(0, 6).map((param) => (
                <button
                  key={param}
                  type="button"
                  onClick={() => setSelectedParam(param)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                    activeParam === param
                      ? 'bg-[#144738] text-white'
                      : 'bg-[#F2F3ED] text-[#55635C] hover:text-[#121D18] dark:bg-[#192622] dark:text-[#98A8A0]'
                  }`}
                >
                  {param}
                </button>
              ))}
            </div>
          )}
        </div>

        {chartSeries ? (
          <div className="mt-4">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-[11px] text-[#55635C] dark:text-[#98A8A0]">
                  {getSubsystemTitle(chartSeries.subsystem)} • {activeParam}
                </p>
                <p className="text-xl font-bold tabular-nums text-[#144738] dark:text-emerald-300">
                  {formatSensorValue(chartSeries.latest, chartSeries.unit)}
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] tabular-nums text-[#55635C] dark:text-[#98A8A0]">
                <span>
                  Min:{' '}
                  <strong className="text-[#121D18] dark:text-white">
                    {formatSensorValue(chartSeries.min, chartSeries.unit)}
                  </strong>
                </span>
                <span>
                  Maks:{' '}
                  <strong className="text-[#121D18] dark:text-white">
                    {formatSensorValue(chartSeries.max, chartSeries.unit)}
                  </strong>
                </span>
              </div>
            </div>

            <div className="h-[210px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={chartSeries.points}
                  margin={{ top: 6, right: 10, left: -16, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="dashLiveGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#144738" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#144738" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#94A3B8"
                    strokeOpacity={0.2}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="timeLabel"
                    tick={{ fontSize: 10, fill: '#64748B' }}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={22}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: '#64748B' }}
                    tickLine={false}
                    axisLine={false}
                    width={42}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E4E6DE',
                      fontSize: '12px',
                    }}
                    formatter={(val) => [
                      formatSensorValue(val, chartSeries.unit),
                      activeParam ?? 'Nilai',
                    ]}
                    labelFormatter={(_label, payload) => {
                      const first = payload?.[0]?.payload as
                        | { recorded_at?: string }
                        | undefined;
                      return first?.recorded_at
                        ? formatFullDateTime(first.recorded_at)
                        : '';
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="#144738"
                    strokeWidth={2}
                    fill="url(#dashLiveGrad)"
                    activeDot={{ r: 4 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex h-[230px] items-center justify-center rounded-xl bg-[#F2F3ED] p-6 text-center text-xs text-[#55635C] dark:bg-[#192622] dark:text-[#98A8A0]">
            Belum ada rekaman grafik pada tabel sensor_readings.
          </div>
        )}
      </div>

      {/* Right 5 cols: Quick Device Control Dock */}
      <div className="flex flex-col justify-between rounded-2xl border border-[#E4E6DE] bg-white p-5 lg:col-span-5 dark:border-[#22332D] dark:bg-[#121C19]">
        <div>
          <div className="flex items-center justify-between gap-2 border-b border-[#E4E6DE] pb-3.5 dark:border-[#22332D]">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-[#144738] dark:text-emerald-300" />
              <h2 className="text-sm font-bold text-[#121D18] dark:text-white">
                Kontrol Cepat Perangkat
              </h2>
            </div>
            <Link
              href="/kontrol"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#144738] hover:underline dark:text-emerald-300"
            >
              Semua Kontrol
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-3.5 space-y-2.5">
            {devices.length === 0 ? (
              <div className="rounded-xl bg-[#F2F3ED] p-5 text-center text-xs text-[#55635C] dark:bg-[#192622] dark:text-[#98A8A0]">
                Belum ada perangkat terdaftar.
              </div>
            ) : (
              devices.map((device) => {
                const latestCmd = deviceCommands.find(
                  (c) => c.device_id === device.id
                );
                const isSending =
                  Boolean(sendingDeviceIds[device.id]) ||
                  latestCmd?.status === 'sending';
                const actionLabel = device.is_active
                  ? device.action_off_label
                  : device.action_on_label;
                const stateLabel = device.is_active
                  ? device.active_label
                  : device.inactive_label;

                return (
                  <div
                    key={device.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#E4E6DE] bg-[#F9F9F6] px-3.5 py-2.5 dark:border-[#22332D] dark:bg-[#16221E]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <DeviceIcon
                        deviceId={device.id}
                        isActive={device.is_active}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[#121D18] dark:text-white">
                          {device.name}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-[#55635C] dark:text-[#98A8A0]">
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
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isSending}
                      onClick={() => handleQuickAction(device)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition disabled:opacity-60 ${
                        device.is_active
                          ? 'border border-[#144738]/30 bg-white text-[#144738] hover:bg-emerald-50 dark:border-emerald-700/60 dark:bg-[#121C19] dark:text-emerald-300'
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

