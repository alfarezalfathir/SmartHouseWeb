'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Flame, ShieldCheck, Wind } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SensorReading, Subsystem } from '@/iot/types';
import { extractSubsystemVisualData } from '@/iot/parser';
import { formatClockTime } from '@/lib/formatters';
import { getInsightToneClasses, getSensorCondition } from '@/lib/sensorInsights';
import { AnimatedNumber } from '@/ui/common/AnimatedNumber';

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

  const gasCond =
    currentGas !== null
      ? getSensorCondition('gas', currentGas)
      : { label: 'Menunggu', hint: 'Menunggu pembacaan sensor gas.', tone: 'emerald' as const };
  const toneStyles = getInsightToneClasses(gasCond.tone);

  const isDanger = (currentGas ?? 0) > 230 || flameDetected;
  const strokeColor = isDanger ? '#DC2626' : '#1B6B50';

  const yMax = useMemo(() => {
    const peak = gasSeries.reduce((m, p) => Math.max(m, p.value), 260);
    return Math.ceil(peak * 1.1);
  }, [gasSeries]);

  return (
    <div className="flex flex-col justify-between rounded-[22px] border border-[#DCE4DC] bg-white p-5 shadow-2xs transition hover:border-[#BFD0BF] dark:border-[#20322B] dark:bg-[#111B17]">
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
            className="group/btn flex h-7 w-7 items-center justify-center rounded-full border border-[#DCE4DC] bg-[#F6F8F6] text-[#55635C] transition hover:bg-[#144738] hover:text-white dark:border-[#20322B] dark:bg-[#182520] dark:text-[#98A8A0]"
          >
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
          </Link>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-2xl font-bold tracking-tight text-[#121D18] dark:text-white">
              <AnimatedNumber value={currentGas} decimals={0} />
              <span className="ml-1 text-xs font-semibold text-[#7A877F]">
                ppm
              </span>
            </p>
            <p className={`text-[10px] font-semibold ${toneStyles.text}`}>
              {gasCond.label}
            </p>
          </div>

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
        <div className="mt-2 h-[132px] w-full">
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
                domain={[0, yMax]}
                tick={{ fontSize: 9, fill: '#7A877F' }}
                tickLine={false}
                axisLine={false}
                width={46}
              />
              {/* Translucent Danger Zone > 230 ppm */}
              <ReferenceArea
                y1={230}
                y2={yMax}
                fill="#DC2626"
                fillOpacity={0.09}
              />
              <ReferenceLine
                y={230}
                stroke="#DC2626"
                strokeDasharray="3 3"
                strokeOpacity={0.75}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const val = Number(payload[0]?.value);
                  const time = String(payload[0]?.payload?.time ?? '');
                  const cond = getSensorCondition('gas', val);
                  const tone = getInsightToneClasses(cond.tone);
                  return (
                    <div className="rounded-xl border border-[#DCE4DC] bg-white/95 px-3 py-2 text-[11px] shadow-md backdrop-blur-md dark:border-[#20322B] dark:bg-[#111B17]/95">
                      <p className="text-[10px] text-[#7A877F]">Waktu {time}</p>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="font-bold tabular-nums text-[#121D18] dark:text-white">
                          {val} ppm
                        </span>
                        <span
                          className={`rounded-full border px-1.5 py-0.5 text-[9px] font-bold ${tone.badge}`}
                        >
                          {cond.label}
                        </span>
                      </div>
                      <p className="mt-1 text-[9px] text-[#55635C] dark:text-[#98A8A0]">
                        Batas aman: 230 ppm
                      </p>
                    </div>
                  );
                }}
              />
              <Area
                type="stepAfter"
                dataKey="value"
                stroke={strokeColor}
                strokeWidth={2.2}
                fill="url(#gasStepGrad)"
                activeDot={{ r: 4.5, fill: strokeColor, stroke: '#fff', strokeWidth: 2 }}
                isAnimationActive
                animationDuration={650}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="mt-4 flex h-[132px] items-center justify-center rounded-xl bg-[#F2F5F2] p-4 text-center text-xs text-[#55635C] dark:bg-[#182520] dark:text-[#98A8A0]">
          Menunggu data sensor keamanan.
        </div>
      )}
    </div>
  );
}
