'use client';

import Link from 'next/link';
import { ArrowUpRight, BatteryCharging } from 'lucide-react';
import { Subsystem } from '@/iot/types';
import { extractSubsystemVisualData } from '@/iot/parser';

interface EnergySegmentedCardProps {
  energySubsystem?: Subsystem;
}

const TOTAL_SEGMENTS = 16;

export function EnergySegmentedCard({
  energySubsystem,
}: EnergySegmentedCardProps) {
  const visual = energySubsystem
    ? extractSubsystemVisualData(
        'energy',
        energySubsystem.readings,
        energySubsystem.metrics
      )
    : null;

  const batteryPct =
    visual && visual.type === 'energy' && visual.batteryPct !== null
      ? Math.max(0, Math.min(100, visual.batteryPct))
      : 0;
  const hasBatteryData =
    visual !== null && visual.type === 'energy' && visual.batteryPct !== null;

  const filledCount = hasBatteryData
    ? Math.round((batteryPct / 100) * TOTAL_SEGMENTS)
    : 0;

  const activeBarClass =
    batteryPct < 30
      ? 'bg-red-500 dark:bg-red-400'
      : batteryPct < 60
        ? 'bg-amber-500 dark:bg-amber-400'
        : 'bg-[#1B6B50] dark:bg-emerald-400';

  const chargingLabel =
    visual && visual.type === 'energy' ? visual.chargingLabel : 'Menunggu';
  const isCharging =
    visual && visual.type === 'energy' ? visual.charging : false;

  return (
    <div className="flex flex-col justify-between rounded-[22px] border border-[#DCE4DC] bg-white p-5 shadow-2xs dark:border-[#20322B] dark:bg-[#111B17]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-emerald-200/70 bg-emerald-50/80 text-[#144738] dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-300">
            <BatteryCharging className="h-4 w-4" />
          </span>
          <h3 className="text-sm font-bold text-[#121D18] dark:text-white">
            Energi &amp; Baterai
          </h3>
        </div>

        <Link
          href="/grafik?subsystem=energy"
          title="Lihat grafik energi"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DCE4DC] bg-[#F6F8F6] text-[#55635C] transition hover:bg-[#144738] hover:text-white dark:border-[#20322B] dark:bg-[#182520] dark:text-[#98A8A0]"
        >
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="mt-3 flex items-baseline justify-between gap-2">
        <p className="text-2xl font-bold tracking-tight tabular-nums text-[#121D18] dark:text-white">
          {hasBatteryData ? `${batteryPct}%` : '-'}
        </p>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            isCharging
              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
              : 'bg-[#F2F5F2] text-[#55635C] dark:bg-[#182520] dark:text-[#98A8A0]'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isCharging ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
            }`}
          />
          {chargingLabel}
        </span>
      </div>

      <div className="mt-4">
        <div className="grid grid-cols-16 gap-1.5">
          {Array.from({ length: TOTAL_SEGMENTS }, (_, idx) => {
            const isFilled = idx < filledCount;
            return (
              <div
                key={idx}
                className={`h-16 rounded-full transition-colors duration-300 ${
                  isFilled
                    ? activeBarClass
                    : 'bg-[#E5EBE5] dark:bg-[#1D2D27]'
                }`}
              />
            );
          })}
        </div>
        <div className="mt-2 flex items-center justify-between text-[10px] tabular-nums text-[#7A877F] dark:text-[#7E9087]">
          <span>0%</span>
          <span>Batas rendah 30%</span>
          <span>100%</span>
        </div>
      </div>
    </div>
  );
}

