import {
  CommandStatus,
  DeviceId,
  NotificationSeverity,
  SubsystemType,
} from '@/iot/types';
import { DEVICE_DEFAULT_NAMES, SUBSYSTEM_META } from '@/lib/constants';

export function getSubsystemTitle(
  type: SubsystemType | string,
  fallback?: string
): string {
  if (type in SUBSYSTEM_META) {
    return SUBSYSTEM_META[type as SubsystemType].title;
  }
  return fallback || type;
}

export function getDeviceDisplayName(
  deviceId: DeviceId | string,
  fallback?: string
): string {
  if (fallback && fallback.trim()) return fallback;
  if (deviceId in DEVICE_DEFAULT_NAMES) {
    return DEVICE_DEFAULT_NAMES[deviceId as DeviceId];
  }
  return deviceId;
}

export function formatClockTime(iso: string | Date | null | undefined): string {
  if (!iso) return '--:--:--';
  const d = iso instanceof Date ? iso : new Date(iso);
  if (Number.isNaN(d.getTime())) return '--:--:--';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function formatShortDateTime(iso: string | null | undefined): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${day}/${month} ${hh}:${mm}:${ss}`;
}

export function formatFullDateTime(iso: string | null | undefined): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return 'Belum ada data';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Belum ada data';
  const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diffSec < 10) return 'Baru saja';
  if (diffSec < 60) return `${diffSec} detik lalu`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} jam lalu`;
  return formatShortDateTime(iso);
}

export function getCommandStatusInfo(status: CommandStatus | string): {
  label: string;
  badgeClass: string;
  dotClass: string;
} {
  switch (status) {
    case 'success':
      return {
        label: 'Berhasil',
        badgeClass:
          'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
        dotClass: 'bg-emerald-500',
      };
    case 'sending':
      return {
        label: 'Mengirim',
        badgeClass:
          'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
        dotClass: 'bg-amber-500 animate-pulse',
      };
    case 'failed':
      return {
        label: 'Gagal',
        badgeClass:
          'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800',
        dotClass: 'bg-red-500',
      };
    default:
      return {
        label: status || 'Tidak diketahui',
        badgeClass:
          'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
        dotClass: 'bg-slate-400',
      };
  }
}

export function getSeverityInfo(severity: NotificationSeverity | string): {
  label: string;
  cardClass: string;
  iconBgClass: string;
  dotClass: string;
  badgeClass: string;
} {
  switch (severity) {
    case 'critical':
      return {
        label: 'Kritis',
        cardClass:
          'border-red-200/90 bg-red-50/45 dark:border-red-900/60 dark:bg-red-950/25',
        iconBgClass:
          'bg-red-100 text-red-600 dark:bg-red-950/80 dark:text-red-400',
        dotClass: 'bg-red-500',
        badgeClass:
          'bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-300',
      };
    case 'warning':
      return {
        label: 'Peringatan',
        cardClass:
          'border-amber-200/90 bg-amber-50/45 dark:border-amber-900/60 dark:bg-amber-950/20',
        iconBgClass:
          'bg-amber-100 text-amber-600 dark:bg-amber-950/80 dark:text-amber-400',
        dotClass: 'bg-amber-500',
        badgeClass:
          'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
      };
    default:
      return {
        label: 'Informasi',
        cardClass:
          'border-emerald-200/80 bg-emerald-50/35 dark:border-emerald-900/50 dark:bg-emerald-950/20',
        iconBgClass:
          'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-400',
        dotClass: 'bg-emerald-500',
        badgeClass:
          'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
      };
  }
}

export function getUserInitials(
  name: string | null | undefined,
  email?: string | null
): string {
  const source = (name || email || 'SH').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}
