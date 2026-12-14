'use client';

import { useMemo } from 'react';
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
import { formatSensorValue } from '@/ui/views/sensors/ParameterChartCard';

interface SensorBarsCardProps {
  sensorReadings: SensorReading[];
}

export function SensorBarsCard({ sensorReadings }: SensorBarsCardProps) {
  const chartData = useMemo(() => {
    const slice = sensorReadings.slice(0, 16);
    if (slice.length === 0) return null;

    const counts = new Map<string, number>();
    for (const r of sensorReadings.slice(0, 80)) {
      counts.set(r.parameter_name, (counts.get(r.parameter_name) ?? 0) + 1);
    }
    const topParam =
      Array.from(counts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ??
      slice[0].parameter_name;

    const series = sensorReadings
      .filter((r) => r.parameter_name === topParam)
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

    return { topParam, subsystem, unit, latest, minVal, maxVal, points };
  }, [sensorReadings]);

  return (
    <div className="flex flex-col justify-between rounded-[22px] border border-[#DCE4DC] bg-white p-5 shadow-2xs dark:border-[#20322B] dark:bg-[#111B17]">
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
          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DCE4DC] bg-[#F6F8F6] text-[#55635C] transition hover:bg-[#144738] hover:text-white dark:border-[#20322B] dark:bg-[#182520] dark:text-[#98A8A0]"
        >
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>

      {chartData ? (
        <>
          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="text-2xl font-bold tracking-tight tabular-nums text-[#121D18] dark:text-white">
                {formatSensorValue(chartData.latest, chartData.unit)}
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

          <div className="mt-3 h-[94px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData.points}
                margin={{ top: 4, right: 0, left: 0, bottom: 0 }}
              >
                <XAxis
                  dataKey="time"
                  tick={{ fontSize: 9, fill: '#7A877F' }}
                  tickLine={false}
                  axisLine={false}
                  interval="preserveStartEnd"
                />
                <Tooltip
                  cursor={{ fill: 'rgba(20, 71, 56, 0.06)' }}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #DCE4DC',
                    fontSize: '11px',
                  }}
                  formatter={(val) => [
                    formatSensorValue(val, chartData.unit),
                    chartData.topParam,
                  ]}
                />
                <Bar dataKey="value" barSize={7} radius={[4, 4, 4, 4]}>
                  {chartData.points.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={entry.isHighlight ? '#D97706' : '#CBD5CC'}
                    />
                  ))}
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

