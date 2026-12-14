'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, TrendingUp } from 'lucide-react';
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

interface HistogramTrendCardProps {
  sensorReadings: SensorReading[];
}

export function HistogramTrendCard({
  sensorReadings,
}: HistogramTrendCardProps) {
  const [selectedParam, setSelectedParam] = useState<string | null>(null);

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
    const latest = Number(matching[matching.length - 1].value);

    const points = matching.map((m, idx) => ({
      time: formatClockTime(m.recorded_at).slice(0, 5),
      value: Number(m.value),
      isRecent: idx >= matching.length - 7,
    }));

    return { points, unit, subsystem, latest };
  }, [activeParam, sensorReadings]);

  return (
    <div className="flex flex-col justify-between rounded-[22px] border border-[#DCE4DC] bg-white p-5 shadow-2xs dark:border-[#20322B] dark:bg-[#111B17]">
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

          <Link
            href="/grafik"
            title="Buka Grafik Sensor Lengkap"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-[#DCE4DC] bg-[#F6F8F6] text-[#55635C] transition hover:bg-[#144738] hover:text-white dark:border-[#20322B] dark:bg-[#182520] dark:text-[#98A8A0]"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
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

      {seriesData ? (
        <div className="mt-3">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-2xl font-bold tracking-tight tabular-nums text-[#121D18] dark:text-white">
              {formatSensorValue(seriesData.latest, seriesData.unit)}
            </p>
            <span className="text-[11px] text-[#7A877F] dark:text-[#7E9087]">
              {getSubsystemTitle(seriesData.subsystem)}
            </span>
          </div>

          <div className="mt-2 h-[140px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={seriesData.points}
                margin={{ top: 6, right: 0, left: 0, bottom: 0 }}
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
                    formatSensorValue(val, seriesData.unit),
                    activeParam ?? 'Nilai',
                  ]}
                />
                <Bar dataKey="value" barSize={6} radius={[3, 3, 0, 0]}>
                  {seriesData.points.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={entry.isRecent ? '#1B6B50' : '#D5DDD6'}
                    />
                  ))}
                </Bar>
              </BarChart>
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

