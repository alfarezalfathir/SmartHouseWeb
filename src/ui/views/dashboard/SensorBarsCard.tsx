'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Activity, ArrowUpRight } from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';
import { SensorReading } from '@/iot/types';
import { formatClockTime, getSubsystemTitle } from '@/lib/formatters';
import { getInsightToneClasses, getSensorCondition } from '@/lib/sensorInsights';
import { formatSensorValue } from '@/ui/views/sensors/ParameterChartCard';
import { AnimatedNumber } from '@/ui/common/AnimatedNumber';

interface SensorBarsCardProps {
  sensorReadings: SensorReading[];
}

export function SensorBarsCard({ sensorReadings }: SensorBarsCardProps) {
  const [selectedParam, setSelectedParam] = useState<string | null>(null);
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);

  const availableParams = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of sensorReadings.slice(0, 100)) {
      if (r.parameter_name) {
        counts.set(r.parameter_name, (counts.get(r.parameter_name) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name]) => name);
  }, [sensorReadings]);

  const activeParam =
    selectedParam && availableParams.includes(selectedParam)
      ? selectedParam
      : availableParams[0] ?? null;

  const chartData = useMemo(() => {
    if (!activeParam) return null;

    const series = sensorReadings
      .filter((r) => r.parameter_name === activeParam)
      .slice(0, 16)
      .sort(
        (a, b) =>
          new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime()
      );

    if (series.length === 0) return null;

    const values = series
      .map((s) => Number(s.value))
      .filter((n) => !Number.isNaN(n));
    const maxVal = values.length > 0 ? Math.max(...values) : 0;
    const minVal = values.length > 0 ? Math.min(...values) : 0;
    const latest = values[values.length - 1] ?? 0;
    const unit = series.find((s) => s.unit)?.unit ?? null;
    const subsystem = series[0].subsystem;

    const points = series.map((s, idx) => ({
      time: formatClockTime(s.recorded_at).slice(0, 5),
      value: Number(s.value),
      isHighlight: idx >= series.length - 4,
    }));

    return { topParam: activeParam, subsystem, unit, latest, minVal, maxVal, points };
  }, [activeParam, sensorReadings]);

  return (
    <div className="flex flex-col justify-between rounded-[22px] border border-[#DCE4DC] bg-white p-5 shadow-2xs transition hover:border-[#BFD0BF] dark:border-[#20322B] dark:bg-[#111B17]">
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-amber-200/70 bg-amber-50/80 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/60 dark:text-amber-300">
              <Activity className="h-4 w-4" />
            </span>
            <h3 className="text-sm font-bold text-[#121D18] dark:text-white">
              Aktivitas Sensor
            </h3>
          </div>

          <Link
            href="/grafik"
            title="Buka Grafik Sensor"
            className="group/btn flex h-8 w-8 items-center justify-center rounded-full border border-[#DCE4DC] bg-[#F6F8F6] text-[#55635C] transition hover:bg-[#144738] hover:text-white dark:border-[#20322B] dark:bg-[#182520] dark:text-[#98A8A0]"
          >
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
          </Link>
        </div>

        {availableParams.length > 1 && (
          <div className="mt-2.5 flex flex-wrap gap-1">
            {availableParams.slice(0, 3).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setSelectedParam(p)}
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${
                  activeParam === p
                    ? 'bg-[#144738] text-white'
                    : 'bg-[#F2F5F2] text-[#55635C] hover:text-[#121D18] dark:bg-[#182520] dark:text-[#98A8A0]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        )}
      </div>

      {chartData ? (
        <>
          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="text-2xl font-bold tracking-tight text-[#121D18] dark:text-white">
                <AnimatedNumber
                  value={chartData.latest}
                  decimals={1}
                  suffix={chartData.unit ? ` ${chartData.unit}` : ''}
                />
              </p>
              <p className="text-[11px] text-[#55635C] dark:text-[#98A8A0]">
                {getSubsystemTitle(chartData.subsystem)} • {chartData.topParam}
              </p>
            </div>

            <div className="flex items-center gap-1.5 text-[10px] font-semibold tabular-nums">
              <span className="rounded-md bg-[#F2F5F2] px-2 py-0.5 text-[#55635C] dark:bg-[#182520] dark:text-[#98A8A0]">
                Min {formatSensorValue(chartData.minVal, chartData.unit)}
              </span>
              <span className="rounded-md bg-[#E6EFEA] px-2 py-0.5 text-[#144738] dark:bg-emerald-950/60 dark:text-emerald-300">
                Maks {formatSensorValue(chartData.maxVal, chartData.unit)}
              </span>
            </div>
          </div>

          <div
            className="mt-2.5 h-[94px] w-full"
            onMouseLeave={() => setHoveredBarIdx(null)}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData.points}
                margin={{ top: 4, right: 0, left: 0, bottom: 0 }}
                onMouseMove={(state) => {
                  const idx =
                    typeof state?.activeTooltipIndex === 'number'
                      ? state.activeTooltipIndex
                      : null;
                  setHoveredBarIdx(idx);
                }}
              >
                <XAxis
                  dataKey="time"
                  tick={{ fontSize: 9, fill: '#7A877F' }}
                  tickLine={false}
                  axisLine={false}
                  interval="preserveStartEnd"
                />
                <Tooltip
                  cursor={{ fill: 'rgba(20, 71, 56, 0.05)' }}
                  content={({ active, payload }) => {
                    if (!active || !payload || payload.length === 0) return null;
                    const val = Number(payload[0]?.value);
                    const time = String(payload[0]?.payload?.time ?? '');
                    const cond = getSensorCondition(chartData.topParam, val);
                    const tone = getInsightToneClasses(cond.tone);
                    return (
                      <div className="rounded-xl border border-[#DCE4DC] bg-white/95 px-3 py-2 text-[11px] shadow-md backdrop-blur-md dark:border-[#20322B] dark:bg-[#111B17]/95">
                        <p className="text-[10px] text-[#7A877F]">Pukul {time}</p>
                        <div className="mt-1 flex items-center gap-2">
                          <span className="font-bold tabular-nums text-[#121D18] dark:text-white">
                            {formatSensorValue(val, chartData.unit)}
                          </span>
                          <span
                            className={`rounded-full border px-1.5 py-0.5 text-[9px] font-bold ${tone.badge}`}
                          >
                            {cond.label}
                          </span>
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="value"
                  barSize={7}
                  radius={[4, 4, 4, 4]}
                  isAnimationActive
                  animationDuration={550}
                >
                  {chartData.points.map((entry, idx) => {
                    const isFocused = hoveredBarIdx === idx;
                    const dimmed = hoveredBarIdx !== null && !isFocused;
                    const fill = isFocused
                      ? '#144738'
                      : entry.isHighlight
                        ? '#D97706'
                        : '#CBD5CC';
                    return (
                      <Cell
                        key={idx}
                        fill={fill}
                        fillOpacity={dimmed ? 0.38 : 1}
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      ) : (
        <div className="mt-4 flex h-[120px] items-center justify-center rounded-xl bg-[#F2F5F2] p-4 text-center text-xs text-[#55635C] dark:bg-[#182520] dark:text-[#98A8A0]">
          Menunggu rekaman sensor masuk.
        </div>
      )}
    </div>
  );
}
