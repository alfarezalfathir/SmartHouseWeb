'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Minus,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';
import { SensorReading } from '@/iot/types';
import { formatClockTime, getSubsystemTitle } from '@/lib/formatters';
import {
  getInsightToneClasses,
  getSensorCondition,
  getTrendSummary,
} from '@/lib/sensorInsights';
import { formatSensorValue } from '@/ui/views/sensors/ParameterChartCard';
import { AnimatedNumber } from '@/ui/common/AnimatedNumber';

interface HistogramTrendCardProps {
  sensorReadings: SensorReading[];
}

export function HistogramTrendCard({
  sensorReadings,
}: HistogramTrendCardProps) {
  const [selectedParam, setSelectedParam] = useState<string | null>(null);
  const [chartMode, setChartMode] = useState<'bar' | 'area'>('bar');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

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

  const seriesData = useMemo(() => {
    if (!activeParam) return null;

    const matching = sensorReadings
      .filter((r) => r.parameter_name === activeParam)
      .slice(0, 26)
      .sort(
        (a, b) =>
          new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime()
      );

    if (matching.length === 0) return null;

    const unit = matching.find((m) => m.unit)?.unit ?? null;
    const subsystem = matching[0].subsystem;
    const numericValues = matching.map((m) => Number(m.value));
    const latest = numericValues[numericValues.length - 1];
    const cond = getSensorCondition(activeParam, latest);
    const trend = getTrendSummary(numericValues);

    const points = matching.map((m, idx) => ({
      time: formatClockTime(m.recorded_at).slice(0, 5),
      value: Number(m.value),
      isRecent: idx >= matching.length - 7,
    }));

    return { points, unit, subsystem, latest, cond, trend };
  }, [activeParam, sensorReadings]);

  const toneStyles = seriesData
    ? getInsightToneClasses(seriesData.cond.tone)
    : null;

  return (
    <div className="flex flex-col justify-between rounded-[22px] border border-[#DCE4DC] bg-white p-5 shadow-2xs transition hover:border-[#BFD0BF] dark:border-[#20322B] dark:bg-[#111B17]">
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EEF3EE] text-[#144738] dark:bg-[#182822] dark:text-emerald-300">
              <TrendingUp className="h-3.5 w-3.5" />
            </span>
            <h3 className="text-sm font-bold text-[#121D18] dark:text-white">
              Tren Sensor
            </h3>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Compact Bar / Area Toggle */}
            <div className="flex items-center rounded-lg border border-[#DCE4DC] bg-[#F6F8F6] p-0.5 dark:border-[#20322B] dark:bg-[#182520]">
              <button
                type="button"
                onClick={() => setChartMode('bar')}
                title="Mode Batang"
                aria-label="Mode grafik batang"
                className={`flex h-6 w-6 items-center justify-center rounded-md transition ${
                  chartMode === 'bar'
                    ? 'bg-[#144738] text-white'
                    : 'text-[#55635C] dark:text-[#98A8A0]'
                }`}
              >
                <BarChart3 className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => setChartMode('area')}
                title="Mode Area"
                aria-label="Mode grafik area"
                className={`flex h-6 w-6 items-center justify-center rounded-md transition ${
                  chartMode === 'area'
                    ? 'bg-[#144738] text-white'
                    : 'text-[#55635C] dark:text-[#98A8A0]'
                }`}
              >
                <Activity className="h-3 w-3" />
              </button>
            </div>

            <Link
              href="/grafik"
              title="Buka Grafik Sensor Lengkap"
              className="group/btn flex h-7 w-7 items-center justify-center rounded-full border border-[#DCE4DC] bg-[#F6F8F6] text-[#55635C] transition hover:bg-[#144738] hover:text-white dark:border-[#20322B] dark:bg-[#182520] dark:text-[#98A8A0]"
            >
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
            </Link>
          </div>
        </div>

        {availableParams.length > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1">
            {availableParams.slice(0, 4).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setSelectedParam(p)}
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition ${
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

      {seriesData && toneStyles ? (
        <div className="mt-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <p className="text-2xl font-bold tracking-tight text-[#121D18] dark:text-white">
                  <AnimatedNumber
                    value={seriesData.latest}
                    decimals={1}
                    suffix={seriesData.unit ? ` ${seriesData.unit}` : ''}
                  />
                </p>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-bold ${toneStyles.badge}`}
                >
                  {seriesData.cond.label}
                </span>
              </div>
              <p className="text-[10px] text-[#7A877F] dark:text-[#7E9087]">
                {getSubsystemTitle(seriesData.subsystem)}
              </p>
            </div>

            <span
              className={`inline-flex items-center gap-0.5 text-[10px] font-semibold tabular-nums ${
                seriesData.trend.direction === 'up'
                  ? 'text-amber-700 dark:text-amber-300'
                  : seriesData.trend.direction === 'down'
                    ? 'text-sky-700 dark:text-sky-300'
                    : 'text-[#55635C] dark:text-[#98A8A0]'
              }`}
            >
              {seriesData.trend.direction === 'up' ? (
                <TrendingUp className="h-3 w-3" />
              ) : seriesData.trend.direction === 'down' ? (
                <TrendingDown className="h-3 w-3" />
              ) : (
                <Minus className="h-3 w-3" />
              )}
              {seriesData.trend.label}
            </span>
          </div>

          <div
            className="mt-2 h-[134px] w-full"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <ResponsiveContainer width="100%" height="100%">
              {chartMode === 'area' ? (
                <AreaChart
                  data={seriesData.points}
                  margin={{ top: 6, right: 2, left: 2, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="histAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1B6B50" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#1B6B50" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="time"
                    tick={{ fontSize: 9, fill: '#7A877F' }}
                    tickLine={false}
                    axisLine={false}
                    interval="preserveStartEnd"
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const val = Number(payload[0]?.value);
                      const time = String(payload[0]?.payload?.time ?? '');
                      const cond = getSensorCondition(activeParam ?? '', val);
                      const tone = getInsightToneClasses(cond.tone);
                      return (
                        <div className="rounded-xl border border-[#DCE4DC] bg-white/95 px-3 py-2 text-[11px] shadow-md backdrop-blur-md dark:border-[#20322B] dark:bg-[#111B17]/95">
                          <p className="text-[10px] text-[#7A877F]">Pukul {time}</p>
                          <div className="mt-1 flex items-center gap-2">
                            <span className="font-bold tabular-nums text-[#121D18] dark:text-white">
                              {formatSensorValue(val, seriesData.unit)}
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
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="#1B6B50"
                    strokeWidth={2}
                    fill="url(#histAreaGrad)"
                    activeDot={{ r: 4.5, fill: '#144738', stroke: '#fff', strokeWidth: 2 }}
                    isAnimationActive
                    animationDuration={550}
                  />
                </AreaChart>
              ) : (
                <BarChart
                  data={seriesData.points}
                  margin={{ top: 6, right: 0, left: 0, bottom: 0 }}
                  onMouseMove={(state) => {
                    const idx =
                      typeof state?.activeTooltipIndex === 'number'
                        ? state.activeTooltipIndex
                        : null;
                    setHoveredIdx(idx);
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
                      const cond = getSensorCondition(activeParam ?? '', val);
                      const tone = getInsightToneClasses(cond.tone);
                      return (
                        <div className="rounded-xl border border-[#DCE4DC] bg-white/95 px-3 py-2 text-[11px] shadow-md backdrop-blur-md dark:border-[#20322B] dark:bg-[#111B17]/95">
                          <p className="text-[10px] text-[#7A877F]">Pukul {time}</p>
                          <div className="mt-1 flex items-center gap-2">
                            <span className="font-bold tabular-nums text-[#121D18] dark:text-white">
                              {formatSensorValue(val, seriesData.unit)}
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
                    barSize={6}
                    radius={[3, 3, 0, 0]}
                    isAnimationActive
                    animationDuration={550}
                  >
                    {seriesData.points.map((entry, idx) => {
                      const focused = hoveredIdx === idx;
                      const dimmed = hoveredIdx !== null && !focused;
                      return (
                        <Cell
                          key={idx}
                          fill={
                            focused
                              ? '#144738'
                              : entry.isRecent
                                ? '#1B6B50'
                                : '#D5DDD6'
                          }
                          fillOpacity={dimmed ? 0.35 : 1}
                        />
                      );
                    })}
                  </Bar>
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex h-[155px] items-center justify-center rounded-xl bg-[#F2F5F2] p-4 text-center text-xs text-[#55635C] dark:bg-[#182520] dark:text-[#98A8A0]">
          Belum ada data pada sensor_readings.
        </div>
      )}
    </div>
  );
}
