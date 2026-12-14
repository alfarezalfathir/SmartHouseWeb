'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Flame, ShieldCheck, Wind } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SensorReading, Subsystem } from '@/iot/types';
import { extractSubsystemVisualData } from '@/iot/parser';
import { formatClockTime } from '@/lib/formatters';

interface GasSteppedCardProps {
  safetySubsystem?: Subsystem;
  sensorReadings: SensorReading[];
}

export function GasSteppedCard({
  safetySubsystem,
  sensorReadings,
}: GasSteppedCardProps) {
  const safetyVisual = safetySubsystem
    ? extractSubsystemVisualData(
        'safety',
        safetySubsystem.readings,
        safetySubsystem.metrics
      )
    : null;

  const gasSeries = useMemo(() => {
    const gasRows = sensorReadings
      .filter(
        (r) =>
          r.subsystem === 'safety' ||
          r.parameter_name.toLowerCase().includes('gas')
      )
      .slice(0, 14)
      .sort(
        (a, b) =>
          new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime()
      );

    if (gasRows.length > 0) {
      return gasRows.map((r) => ({
        time: formatClockTime(r.recorded_at).slice(0, 5),
        value: Number(r.value),
      }));
    }

    if (
      safetyVisual &&
      safetyVisual.type === 'safety' &&
      safetyVisual.gasPpm !== null
    ) {
      const val = safetyVisual.gasPpm;
      return [
        { time: 'T-3', value: Math.max(0, val - 10) },
        { time: 'T-2', value: Math.max(0, val - 4) },
        { time: 'T-1', value: val },
        { time: 'Kini', value: val },
      ];
    }

    return [];
  }, [sensorReadings, safetyVisual]);

  const currentGas =
    safetyVisual &&
    safetyVisual.type === 'safety' &&
    safetyVisual.gasPpm !== null
      ? safetyVisual.gasPpm
      : gasSeries.length > 0
        ? gasSeries[gasSeries.length - 1].value
        : null;

  const flameDetected =
    safetyVisual && safetyVisual.type === 'safety'
      ? safetyVisual.flameDetected
      : false;
  const flameLabel =
    safetyVisual && safetyVisual.type === 'safety'
      ? safetyVisual.flameLabel
      : 'Aman';

  const isDanger = (currentGas ?? 0) > 230 || flameDetected;
  const strokeColor = isDanger ? '#DC2626' : '#1B6B50';

  return (
    <div className="flex flex-col justify-between rounded-[22px] border border-[#DCE4DC] bg-white p-5 shadow-2xs dark:border-[#20322B] dark:bg-[#111B17]">
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                isDanger
                  ? 'bg-red-50 text-red-600 dark:bg-red-950/70 dark:text-red-300'
                  : 'bg-[#EEF3EE] text-[#144738] dark:bg-[#182822] dark:text-emerald-300'
              }`}
            >
              <Wind className="h-3.5 w-3.5" />
            </span>
            <h3 className="text-sm font-bold text-[#121D18] dark:text-white">
              Kadar Gas &amp; Api
            </h3>
          </div>

          <Link
            href="/grafik?subsystem=safety"
            title="Lihat Grafik Keamanan"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-[#DCE4DC] bg-[#F6F8F6] text-[#55635C] transition hover:bg-[#144738] hover:text-white dark:border-[#20322B] dark:bg-[#182520] dark:text-[#98A8A0]"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-2xl font-bold tracking-tight tabular-nums text-[#121D18] dark:text-white">
            {currentGas !== null ? currentGas : '-'}
            <span className="ml-1 text-xs font-semibold text-[#7A877F]">
              ppm
            </span>
          </p>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
              flameDetected
                ? 'bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-300'
                : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
            }`}
          >
            {flameDetected ? (
              <Flame className="h-3 w-3 animate-pulse" />
            ) : (
              <ShieldCheck className="h-3 w-3" />
            )}
            Api: {flameLabel}
          </span>
        </div>
      </div>

      {gasSeries.length > 0 ? (
        <div className="mt-2 h-[140px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={gasSeries}
              margin={{ top: 8, right: 6, left: -24, bottom: 0 }}
            >
              <defs>
                <linearGradient id="gasStepGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={strokeColor} stopOpacity={0.28} />
                  <stop offset="95%" stopColor={strokeColor} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#94A3B8"
                strokeOpacity={0.18}
                vertical={false}
              />
              <XAxis
                dataKey="time"
                tick={{ fontSize: 9, fill: '#7A877F' }}
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={{ fontSize: 9, fill: '#7A877F' }}
                tickLine={false}
                axisLine={false}
                width={46}
              />
              <ReferenceLine
                y={230}
                stroke="#DC2626"
                strokeDasharray="3 3"
                strokeOpacity={0.6}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: '10px',
                  border: '1px solid #DCE4DC',
                  fontSize: '11px',
                }}
                formatter={(val) => [`${String(val)} ppm`, 'Kadar Gas']}
              />
              <Area
                type="stepAfter"
                dataKey="value"
                stroke={strokeColor}
                strokeWidth={2}
                fill="url(#gasStepGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="mt-4 flex h-[140px] items-center justify-center rounded-xl bg-[#F2F5F2] p-4 text-center text-xs text-[#55635C] dark:bg-[#182520] dark:text-[#98A8A0]">
          Menunggu data sensor keamanan.
        </div>
      )}
    </div>
  );
}

