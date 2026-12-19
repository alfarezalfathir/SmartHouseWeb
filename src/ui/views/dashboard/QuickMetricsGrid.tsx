'use client';

import Link from 'next/link';
import {
  ArrowUpRight,
  CarFront,
  Droplets,
  Shirt,
  Thermometer,
} from 'lucide-react';
import { Subsystem } from '@/iot/types';
import { extractSubsystemVisualData } from '@/iot/parser';
import { AnimatedNumber } from '@/ui/common/AnimatedNumber';

interface QuickMetricsGridProps {
  subsystems: Subsystem[];
}

export function QuickMetricsGrid({ subsystems }: QuickMetricsGridProps) {
  const laundrySub = subsystems.find((s) => s.type === 'laundry_light');
  const parkingSub = subsystems.find((s) => s.type === 'parking');

  const laundryVisual = laundrySub
    ? extractSubsystemVisualData(
        'laundry_light',
        laundrySub.readings,
        laundrySub.metrics
      )
    : null;
  const parkingVisual = parkingSub
    ? extractSubsystemVisualData(
        'parking',
        parkingSub.readings,
        parkingSub.metrics
      )
    : null;

  const tempNum =
    laundryVisual && laundryVisual.type === 'laundry_light'
      ? laundryVisual.tempC
      : null;
  const humNum =
    laundryVisual && laundryVisual.type === 'laundry_light'
      ? laundryVisual.humidityPct
      : null;
  const humHigh = humNum !== null && humNum > 75;

  const tempPct =
    tempNum !== null ? Math.max(0, Math.min(100, (tempNum / 45) * 100)) : 0;
  const humPct = humNum !== null ? Math.max(0, Math.min(100, humNum)) : 0;

  const slotText =
    parkingVisual && parkingVisual.type === 'parking'
      ? `${parkingVisual.slotsUsed}/${parkingVisual.slotsTotal}`
      : '-';
  const gateText =
    parkingVisual && parkingVisual.type === 'parking'
      ? `Palang ${parkingVisual.gateLabel}`
      : 'Belum ada data';

  const clotheslineText =
    laundryVisual && laundryVisual.type === 'laundry_light'
      ? laundryVisual.clotheslineLabel
      : '-';
  const lampText =
    laundryVisual && laundryVisual.type === 'laundry_light'
      ? laundryVisual.lampLabel
      : '-';

  return (
    <div className="grid grid-cols-2 gap-3.5">
      {/* 1. Suhu Ruang */}
      <Link
        href="/grafik?subsystem=laundry_light"
        className="group flex flex-col justify-between rounded-[20px] border border-[#DCE4DC] bg-white p-4 shadow-2xs transition duration-200 hover:-translate-y-0.5 hover:border-[#B6C7B6] hover:shadow-md dark:border-[#20322B] dark:bg-[#111B17] dark:hover:border-[#324D43]"
      >
        <div className="flex items-center gap-2 text-xs font-semibold text-[#55635C] dark:text-[#98A8A0]">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300">
            <Thermometer className="h-3.5 w-3.5" />
          </span>
          <span>Suhu Ruang</span>
        </div>

        <div className="mt-4">
          <div className="flex items-end justify-between gap-2">
            <div>
              <p className="text-2xl font-bold tracking-tight text-[#121D18] dark:text-white">
                <AnimatedNumber value={tempNum} decimals={1} />
                <span className="ml-1 text-xs font-semibold text-[#7A877F]">
                  °C
                </span>
              </p>
              <p className="mt-0.5 text-[10px] text-[#7A877F] dark:text-[#7E9087]">
                {tempNum === null
                  ? 'Menunggu data'
                  : tempNum > 30
                    ? 'Cukup hangat'
                    : tempNum < 20
                      ? 'Sejuk'
                      : 'Rentang nyaman'}
              </p>
            </div>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#DCE4DC] bg-[#F6F8F6] text-[#55635C] transition group-hover:bg-[#144738] group-hover:text-white dark:border-[#20322B] dark:bg-[#182520] dark:text-[#98A8A0]">
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EDF1ED] dark:bg-[#1C2C26]">
            <div
              className="h-full rounded-full bg-amber-500 transition-all duration-700"
              style={{ width: `${tempPct}%` }}
            />
          </div>
        </div>
      </Link>

      {/* 2. Kelembapan */}
      <Link
        href="/grafik?subsystem=laundry_light"
        className="group flex flex-col justify-between rounded-[20px] border border-[#DCE4DC] bg-white p-4 shadow-2xs transition duration-200 hover:-translate-y-0.5 hover:border-[#B6C7B6] hover:shadow-md dark:border-[#20322B] dark:bg-[#111B17] dark:hover:border-[#324D43]"
      >
        <div className="flex items-center gap-2 text-xs font-semibold text-[#55635C] dark:text-[#98A8A0]">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300">
            <Droplets className="h-3.5 w-3.5" />
          </span>
          <span>Kelembapan</span>
        </div>

        <div className="mt-4">
          <div className="flex items-end justify-between gap-2">
            <div>
              <p className="text-2xl font-bold tracking-tight text-[#121D18] dark:text-white">
                <AnimatedNumber value={humNum} decimals={0} />
                <span className="ml-1 text-xs font-semibold text-[#7A877F]">
                  %
                </span>
              </p>
              <p
                className={`mt-0.5 text-[10px] font-medium ${
                  humHigh
                    ? 'text-amber-600 dark:text-amber-300'
                    : 'text-[#7A877F] dark:text-[#7E9087]'
                }`}
              >
                {humHigh ? 'Tinggi (>75%)' : 'Kondisi normal'}
              </p>
            </div>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#DCE4DC] bg-[#F6F8F6] text-[#55635C] transition group-hover:bg-[#144738] group-hover:text-white dark:border-[#20322B] dark:bg-[#182520] dark:text-[#98A8A0]">
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </span>
          </div>
          <div className="relative mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EDF1ED] dark:bg-[#1C2C26]">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                humHigh ? 'bg-amber-500' : 'bg-sky-500'
              }`}
              style={{ width: `${humPct}%` }}
            />
            <span
              className="absolute inset-y-0 w-0.5 bg-[#121D18]/40 dark:bg-white/50"
              style={{ left: '75%' }}
              title="Batas otomatis jemuran masuk: 75%"
            />
          </div>
        </div>
      </Link>

      {/* 3. Slot Parkiran */}
      <Link
        href="/grafik?subsystem=parking"
        className="group flex flex-col justify-between rounded-[20px] border border-[#DCE4DC] bg-white p-4 shadow-2xs transition duration-200 hover:-translate-y-0.5 hover:border-[#B6C7B6] hover:shadow-md dark:border-[#20322B] dark:bg-[#111B17] dark:hover:border-[#324D43]"
      >
        <div className="flex items-center gap-2 text-xs font-semibold text-[#55635C] dark:text-[#98A8A0]">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300">
            <CarFront className="h-3.5 w-3.5" />
          </span>
          <span>Slot Parkiran</span>
        </div>

        <div className="mt-4 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <p className="text-2xl font-bold tracking-tight tabular-nums text-[#121D18] dark:text-white">
              {slotText}
              <span className="ml-1 text-xs font-semibold text-[#7A877F]">
                slot
              </span>
            </p>
            <p className="mt-0.5 truncate text-[10px] text-[#7A877F] dark:text-[#7E9087]">
              {gateText}
            </p>
          </div>
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#DCE4DC] bg-[#F6F8F6] text-[#55635C] transition group-hover:bg-[#144738] group-hover:text-white dark:border-[#20322B] dark:bg-[#182520] dark:text-[#98A8A0]">
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </div>
      </Link>

      {/* 4. Jemuran & Lampu */}
      <Link
        href="/kontrol"
        className="group flex flex-col justify-between rounded-[20px] border border-[#DCE4DC] bg-white p-4 shadow-2xs transition duration-200 hover:-translate-y-0.5 hover:border-[#B6C7B6] hover:shadow-md dark:border-[#20322B] dark:bg-[#111B17] dark:hover:border-[#324D43]"
      >
        <div className="flex items-center gap-2 text-xs font-semibold text-[#55635C] dark:text-[#98A8A0]">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-[#144738] dark:bg-emerald-950/60 dark:text-emerald-300">
            <Shirt className="h-3.5 w-3.5" />
          </span>
          <span>Jemuran &amp; Lampu</span>
        </div>

        <div className="mt-4 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-lg font-bold tracking-tight text-[#121D18] dark:text-white">
              {clotheslineText}
            </p>
            <p className="mt-0.5 truncate text-[10px] text-[#7A877F] dark:text-[#7E9087]">
              Lampu Rumah:{' '}
              <strong className="text-[#121D18] dark:text-white">
                {lampText}
              </strong>
            </p>
          </div>
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#DCE4DC] bg-[#F6F8F6] text-[#55635C] transition group-hover:bg-[#144738] group-hover:text-white dark:border-[#20322B] dark:bg-[#182520] dark:text-[#98A8A0]">
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </div>
      </Link>
    </div>
  );
}
