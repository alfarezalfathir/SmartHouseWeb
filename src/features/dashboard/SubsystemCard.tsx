'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { Subsystem } from '@/types/smarthouse';
import {
  formatRelativeTime,
  getSubsystemTitle,
  parseSubsystemReadings,
} from '@/lib/formatters';
import { SubsystemIcon } from '@/components/ui/SubsystemIcon';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { SubsystemVisual } from '@/features/dashboard/SubsystemVisual';

interface SubsystemCardProps {
  subsystem: Subsystem;
}

export function SubsystemCard({ subsystem }: SubsystemCardProps) {
  const items = parseSubsystemReadings(subsystem.readings, subsystem.metrics).slice(
    0,
    4
  );
  const title = getSubsystemTitle(subsystem.type, subsystem.title);

  return (
    <Link
      href={`/grafik?subsystem=${subsystem.type}`}
      className={`group flex flex-col justify-between rounded-2xl border bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-sm dark:bg-[#121C19] ${
        subsystem.has_alert
          ? 'border-red-300 dark:border-red-900/70'
          : 'border-[#E4E6DE] hover:border-[#BFCFBE] dark:border-[#22332D] dark:hover:border-[#324D43]'
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <SubsystemIcon type={subsystem.type} hasAlert={subsystem.has_alert} />
            <div>
              <h3 className="text-base font-bold text-[#121D18] dark:text-white">
                {title}
              </h3>
              <p className="text-[11px] tabular-nums text-[#55635C] dark:text-[#98A8A0]">
                Terakhir terlihat:{' '}
                {formatRelativeTime(subsystem.last_seen_at || subsystem.updated_at)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {subsystem.has_alert && (
              <StatusBadge label="Peringatan" tone="red" pulse />
            )}
            <StatusBadge
              label={subsystem.is_online ? 'Online' : 'Offline'}
              tone={subsystem.is_online ? 'emerald' : 'neutral'}
            />
            <ChevronRight className="h-4 w-4 text-[#8C9891] transition group-hover:translate-x-0.5 group-hover:text-[#144738] dark:group-hover:text-emerald-300" />
          </div>
        </div>

        {/* Visual Sensor / State Indicator */}
        <SubsystemVisual subsystem={subsystem} />

        {/* Concise Metric Tiles */}
        {items.length > 0 ? (
          <div className="mt-3 grid grid-cols-2 gap-2">
            {items.map((item) => (
              <div
                key={item.key}
                className="rounded-xl border border-[#E4E6DE]/60 bg-[#F2F3ED] px-3 py-2 dark:border-[#22332D]/70 dark:bg-[#192622]"
              >
                <p className="truncate text-[10px] font-medium text-[#55635C] dark:text-[#98A8A0]">
                  {item.label}
                </p>
                <p className="mt-0.5 truncate text-xs font-bold tabular-nums text-[#121D18] dark:text-white">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-3 rounded-xl border border-[#E4E6DE]/60 bg-[#F2F3ED] px-3.5 py-2.5 text-xs text-[#55635C] dark:border-[#22332D]/70 dark:bg-[#192622] dark:text-[#98A8A0]">
            Menunggu pembacaan sensor dari subsistem ini.
          </div>
        )}
      </div>
    </Link>
  );
}
