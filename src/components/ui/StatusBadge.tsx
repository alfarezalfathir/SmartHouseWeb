import React from 'react';

type BadgeTone = 'emerald' | 'amber' | 'red' | 'neutral';

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  pulse?: boolean;
  className?: string;
}

const TONE_MAP: Record<BadgeTone, { box: string; dot: string }> = {
  emerald: {
    box: 'border-emerald-200/80 bg-emerald-50/80 text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/60 dark:text-emerald-300',
    dot: 'bg-emerald-500',
  },
  amber: {
    box: 'border-amber-200/80 bg-amber-50/80 text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/60 dark:text-amber-300',
    dot: 'bg-amber-500',
  },
  red: {
    box: 'border-red-200/80 bg-red-50/80 text-red-700 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300',
    dot: 'bg-red-500',
  },
  neutral: {
    box: 'border-[#E4E6DE] bg-[#F2F3ED] text-[#55635C] dark:border-[#22332D] dark:bg-[#192622] dark:text-[#98A8A0]',
    dot: 'bg-slate-400',
  },
};

export function StatusBadge({
  label,
  tone = 'neutral',
  pulse = false,
  className = '',
}: StatusBadgeProps) {
  const styles = TONE_MAP[tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${styles.box} ${className}`}
    >
      <span
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${styles.dot} ${
          pulse ? 'animate-pulse' : ''
        }`}
      />
      <span>{label}</span>
    </span>
  );
}

