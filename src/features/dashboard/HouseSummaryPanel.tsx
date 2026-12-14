'use client';

import Link from 'next/link';
import { ArrowUpRight, Bell, Cpu, ShieldCheck, Wifi } from 'lucide-react';
import { Subsystem } from '@/types/smarthouse';
import { SUBSYSTEM_META, SUBSYSTEM_ORDER } from '@/lib/constants';
import { formatClockTime, getSubsystemTitle } from '@/lib/formatters';
import { StatusBadge } from '@/components/ui/StatusBadge';

interface HouseSummaryPanelProps {
  greetingName: string;
  lastUpdatedAt: string | null;
  subsystems: Subsystem[];
  onlineSubsystems: number;
  totalSubsystems: number;
  securityStatus: 'Aman' | 'Waspada' | 'Bahaya';
  unreadCount: number;
  autoModeCount: number;
  totalDevices: number;
}

export function HouseSummaryPanel({
  greetingName,
  lastUpdatedAt,
  subsystems,
  onlineSubsystems,
  totalSubsystems,
  securityStatus,
  unreadCount,
  autoModeCount,
  totalDevices,
}: HouseSummaryPanelProps) {
  let heroLabel = 'Sistem Normal';
  let heroDot = 'bg-emerald-400';
  if (securityStatus === 'Bahaya') {
    heroLabel = 'Bahaya Terdeteksi';
    heroDot = 'bg-red-400 animate-pulse';
  } else if (
    securityStatus === 'Waspada' ||
    (totalSubsystems > 0 && onlineSubsystems < totalSubsystems)
  ) {
    heroLabel = 'Perlu Perhatian';
    heroDot = 'bg-amber-400 animate-pulse';
  }

  const onlinePct =
    totalSubsystems > 0 ? Math.round((onlineSubsystems / totalSubsystems) * 100) : 0;
  const autoPct =
    totalDevices > 0 ? Math.round((autoModeCount / totalDevices) * 100) : 0;

  // Radial ring geometry
  const ringRadius = 26;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (onlinePct / 100) * ringCircumference;

  return (
    <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left 5 cols: Deep Pine Architectural Status Card */}
      <div className="bg-grid-subtle relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#1B5644] bg-[#123F32] p-6 text-white lg:col-span-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold">
              <span className={`h-2 w-2 rounded-full ${heroDot}`} />
              {heroLabel}
            </span>
            <span className="font-mono text-[11px] tabular-nums text-emerald-100/75">
              {formatClockTime(lastUpdatedAt)}
            </span>
          </div>

          {/* Greeting + Radial Health Ring */}
          <div className="mt-5 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-medium text-emerald-100/75">
                Halo, {greetingName}
              </p>
              <h2 className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">
                Status Operasional Rumah
              </h2>
            </div>

            <div
              className="relative flex h-16 w-16 shrink-0 items-center justify-center"
              title={`${onlinePct}% subsistem online`}
            >
              <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64">
                <circle
                  cx="32"
                  cy="32"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.16)"
                  strokeWidth="5"
                />
                <circle
                  cx="32"
                  cy="32"
                  r={ringRadius}
                  fill="none"
                  stroke={
                    securityStatus === 'Bahaya'
                      ? '#FCA5A5'
                      : securityStatus === 'Waspada'
                        ? '#FCD34D'
                        : '#6EE7B7'
                  }
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-500"
                />
              </svg>
              <span className="absolute text-xs font-bold tabular-nums text-white">
                {onlinePct}%
              </span>
            </div>
          </div>

          {/* Compact 2x2 Subsystem Status Strip */}
          <div className="mt-4 grid grid-cols-2 gap-2">
            {SUBSYSTEM_ORDER.map((subKey) => {
              const found = subsystems.find((s) => s.type === subKey);
              const label = found
                ? getSubsystemTitle(found.type, found.title)
                : SUBSYSTEM_META[subKey].title;

              let dotClass = 'bg-white/35';
              let statusText = 'Menunggu';
              if (found) {
                if (found.has_alert) {
                  dotClass = 'bg-red-400 animate-pulse';
                  statusText = 'Peringatan';
                } else if (found.is_online) {
                  dotClass = 'bg-emerald-400';
                  statusText = 'Online';
                } else {
                  dotClass = 'bg-slate-400';
                  statusText = 'Offline';
                }
              }

              return (
                <div
                  key={subKey}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/15 px-3 py-2 text-[11px]"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${dotClass}`} />
                    <span className="truncate font-semibold text-white/95">
                      {label}
                    </span>
                  </span>
                  <span className="shrink-0 text-[10px] text-emerald-100/70">
                    {statusText}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-white/15 pt-4">
          <Link
            href="/kontrol"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-[#123F32] transition hover:bg-emerald-50"
          >
            Kelola Perangkat
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/notifikasi"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
          >
            Tinjau Peringatan
          </Link>
        </div>
      </div>

      {/* Right 7 cols: 2x2 Crisp KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
        {/* KPI 1: Subsistem Online */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#E4E6DE] bg-white p-5 dark:border-[#22332D] dark:bg-[#121C19]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#55635C] dark:text-[#98A8A0]">
              Subsistem Online
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E6DE] bg-[#F2F3ED] text-[#144738] dark:border-[#22332D] dark:bg-[#192622] dark:text-emerald-300">
              <Wifi className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-bold tracking-tight tabular-nums text-[#121D18] dark:text-white">
              {onlineSubsystems}
              <span className="text-base font-medium text-[#7A877F] dark:text-[#7E9087]">
                /{totalSubsystems}
              </span>
            </p>
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#ECEEE6] dark:bg-[#1D2D27]">
              <div
                className="h-full rounded-full bg-[#144738] transition-all dark:bg-emerald-500"
                style={{ width: `${onlinePct}%` }}
              />
            </div>
          </div>
        </div>

        {/* KPI 2: Kondisi Keamanan */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#E4E6DE] bg-white p-5 dark:border-[#22332D] dark:bg-[#121C19]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#55635C] dark:text-[#98A8A0]">
              Kondisi Keamanan
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E6DE] bg-[#F2F3ED] text-[#144738] dark:border-[#22332D] dark:bg-[#192622] dark:text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-end justify-between gap-2">
            <p className="text-2xl font-bold tracking-tight text-[#121D18] dark:text-white">
              {securityStatus}
            </p>
            <StatusBadge
              label={
                securityStatus === 'Aman'
                  ? 'Terkendali'
                  : securityStatus === 'Waspada'
                    ? 'Peringatan'
                    : 'Kritis'
              }
              tone={
                securityStatus === 'Aman'
                  ? 'emerald'
                  : securityStatus === 'Waspada'
                    ? 'amber'
                    : 'red'
              }
              pulse={securityStatus !== 'Aman'}
            />
          </div>
        </div>

        {/* KPI 3: Notifikasi Belum Dibaca */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#E4E6DE] bg-white p-5 dark:border-[#22332D] dark:bg-[#121C19]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#55635C] dark:text-[#98A8A0]">
              Notifikasi Belum Dibaca
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E6DE] bg-[#F2F3ED] text-[#144738] dark:border-[#22332D] dark:bg-[#192622] dark:text-emerald-300">
              <Bell className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-end justify-between gap-2">
            <p className="text-2xl font-bold tracking-tight tabular-nums text-[#121D18] dark:text-white">
              {unreadCount}{' '}
              <span className="text-sm font-medium text-[#7A877F] dark:text-[#7E9087]">
                pesan
              </span>
            </p>
            <Link
              href="/notifikasi"
              className="text-xs font-semibold text-[#144738] hover:underline dark:text-emerald-300"
            >
              Buka →
            </Link>
          </div>
        </div>

        {/* KPI 4: Mode Otomatis */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#E4E6DE] bg-white p-5 dark:border-[#22332D] dark:bg-[#121C19]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#55635C] dark:text-[#98A8A0]">
              Otomatisasi Perangkat
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E6DE] bg-[#F2F3ED] text-[#144738] dark:border-[#22332D] dark:bg-[#192622] dark:text-emerald-300">
              <Cpu className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-bold tracking-tight tabular-nums text-[#121D18] dark:text-white">
              {autoModeCount}
              <span className="text-base font-medium text-[#7A877F] dark:text-[#7E9087]">
                /{totalDevices} otomatis
              </span>
            </p>
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#ECEEE6] dark:bg-[#1D2D27]">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all dark:bg-emerald-400"
                style={{ width: `${autoPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
