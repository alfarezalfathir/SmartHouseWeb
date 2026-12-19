'use client';

import Link from 'next/link';
import { ArrowUpRight, Home } from 'lucide-react';
import { Subsystem } from '@/iot/types';
import { SUBSYSTEM_META, SUBSYSTEM_ORDER } from '@/lib/constants';
import { formatClockTime, getSubsystemTitle } from '@/lib/formatters';
import { AnimatedNumber } from '@/ui/common/AnimatedNumber';

interface HeroShowcaseCardProps {
  greetingName: string;
  lastUpdatedAt: string | null;
  subsystems: Subsystem[];
  onlineSubsystems: number;
  totalSubsystems: number;
  securityStatus: 'Aman' | 'Waspada' | 'Bahaya';
  autoModeCount: number;
  totalDevices: number;
}

export function HeroShowcaseCard({
  greetingName,
  lastUpdatedAt,
  subsystems,
  onlineSubsystems,
  totalSubsystems,
  securityStatus,
  autoModeCount,
  totalDevices,
}: HeroShowcaseCardProps) {
  const onlinePct =
    totalSubsystems > 0 ? Math.round((onlineSubsystems / totalSubsystems) * 100) : 0;

  let statusLabel = 'Sistem Normal';
  let gaugeStroke = '#1B6B50';
  let statusDot = 'bg-emerald-500';
  let pulseRingColor = 'bg-emerald-400';
  if (securityStatus === 'Bahaya') {
    statusLabel = 'Bahaya Terdeteksi';
    gaugeStroke = '#DC2626';
    statusDot = 'bg-red-500';
    pulseRingColor = 'bg-red-400';
  } else if (
    securityStatus === 'Waspada' ||
    (totalSubsystems > 0 && onlineSubsystems < totalSubsystems)
  ) {
    statusLabel = 'Perlu Perhatian';
    gaugeStroke = '#D97706';
    statusDot = 'bg-amber-500';
    pulseRingColor = 'bg-amber-400';
  }

  const r = 66;
  const arcLength = Math.PI * r;
  const dashOffset = arcLength - (onlinePct / 100) * arcLength;

  return (
    <div className="group relative flex min-h-[370px] flex-col justify-between overflow-hidden rounded-[24px] border border-[#DCE4DC] bg-[#123F32] p-4 shadow-xs sm:p-5 lg:min-h-[430px] dark:border-[#20322B]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/smarthouse-hero.jpg"
        alt="Visualisasi Eksterior Smart House 1"
        className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/15 to-black/45" />

      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-[#121D18] shadow-xs backdrop-blur-md dark:border-white/15 dark:bg-[#111B17]/85 dark:text-white">
          <span className="relative flex h-2 w-2 items-center justify-center">
            <span
              className={`animate-pulse-ring absolute inline-flex h-full w-full rounded-full ${pulseRingColor}`}
            />
            <span className={`relative h-2 w-2 rounded-full ${statusDot}`} />
          </span>
          <span>Halo, {greetingName}</span>
          <span className="text-[#94A39B]">•</span>
          <span className="font-mono text-[11px] tabular-nums text-[#55635C] dark:text-[#98A8A0]">
            {formatClockTime(lastUpdatedAt)}
          </span>
        </div>

        <div className="hidden flex-wrap items-center gap-1.5 sm:flex">
          {SUBSYSTEM_ORDER.map((subKey) => {
            const found = subsystems.find((s) => s.type === subKey);
            const title = found
              ? getSubsystemTitle(found.type, found.title)
              : SUBSYSTEM_META[subKey].title;

            let dot = 'bg-slate-400';
            if (found?.has_alert) dot = 'bg-red-500 animate-pulse';
            else if (found?.is_online) dot = 'bg-emerald-500';

            return (
              <Link
                key={subKey}
                href={`/grafik?subsystem=${subKey}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/82 px-2.5 py-1 text-[11px] font-semibold text-[#121D18] backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow-sm dark:border-white/15 dark:bg-[#111B17]/82 dark:text-white"
              >
                <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
                {title}
              </Link>
            );
          })}
        </div>
      </div>

      <div className="relative z-10 my-auto flex justify-center py-4">
        <div className="w-full max-w-[304px] rounded-[22px] border border-white/75 bg-white/86 p-5 shadow-xl backdrop-blur-md transition-transform duration-300 hover:scale-[1.015] dark:border-white/15 dark:bg-[#111B17]/88">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E6EFEA] text-[#144738] dark:bg-emerald-950/70 dark:text-emerald-300">
                <Home className="h-3.5 w-3.5" />
              </span>
              <span className="text-xs font-bold text-[#121D18] dark:text-white">
                Ringkasan Rumah
              </span>
            </div>

            <Link
              href="/kontrol"
              title="Buka Kontrol & Otomatisasi"
              className="group/btn flex h-7 w-7 items-center justify-center rounded-full border border-[#DCE4DC] bg-white/90 text-[#121D18] transition hover:bg-[#144738] hover:text-white dark:border-[#253630] dark:bg-[#182520] dark:text-white"
            >
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
            </Link>
          </div>

          <div className="relative mt-2 flex flex-col items-center">
            <svg viewBox="0 0 160 92" className="h-28 w-44 overflow-visible">
              <path
                d="M 14 76 A 66 66 0 0 1 146 76"
                fill="none"
                stroke="currentColor"
                strokeWidth="12"
                strokeLinecap="round"
                className="text-[#DFE6DF] dark:text-[#21332C]"
              />
              <path
                d="M 14 76 A 66 66 0 0 1 146 76"
                fill="none"
                stroke={gaugeStroke}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={arcLength}
                strokeDashoffset={dashOffset}
                className="transition-all duration-700 ease-out"
              />
            </svg>

            <div className="-mt-12 text-center">
              <p className="text-3xl font-bold tracking-tight text-[#121D18] dark:text-white">
                <AnimatedNumber value={onlinePct} suffix="%" durationMs={650} />
              </p>
              <p className="mt-0.5 text-xs font-semibold text-[#55635C] dark:text-[#98A8A0]">
                {statusLabel}
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-1.5 border-t border-[#DCE4DC]/70 pt-3 text-center dark:border-[#20322B]">
            <div>
              <p className="text-[10px] text-[#55635C] dark:text-[#98A8A0]">
                Online
              </p>
              <p className="text-xs font-bold tabular-nums text-[#121D18] dark:text-white">
                {onlineSubsystems}/{totalSubsystems}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-[#55635C] dark:text-[#98A8A0]">
                Keamanan
              </p>
              <p
                className={`text-xs font-bold ${
                  securityStatus === 'Bahaya'
                    ? 'text-red-600 dark:text-red-400'
                    : securityStatus === 'Waspada'
                      ? 'text-amber-600 dark:text-amber-300'
                      : 'text-emerald-700 dark:text-emerald-300'
                }`}
              >
                {securityStatus}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-[#55635C] dark:text-[#98A8A0]">
                Otomatis
              </p>
              <p className="text-xs font-bold tabular-nums text-[#121D18] dark:text-white">
                {autoModeCount}/{totalDevices}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-between text-[11px] font-medium text-white/90">
        <span>Smart House 1 • Kelompok 4 ITENAS</span>
        <Link href="/grafik" className="underline-offset-2 hover:underline">
          Lihat Semua Grafik →
        </Link>
      </div>
    </div>
  );
}
