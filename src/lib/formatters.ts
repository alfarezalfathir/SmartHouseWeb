import {
  CommandStatus,
  DeviceId,
  NormalizedReadingItem,
  NotificationSeverity,
  SubsystemType,
} from '@/types/smarthouse';
import { DEVICE_DEFAULT_NAMES, SUBSYSTEM_META } from '@/lib/constants';

const KEY_LABEL_MAP: Record<string, string> = {
  slot: 'Slot',
  slots: 'Slot',
  slots_used: 'Slot Terisi',
  slots_total: 'Total Slot',
  parking_slot: 'Slot',
  occupied_slots: 'Slot Terisi',
  palang: 'Palang',
  gate: 'Palang',
  gate_status: 'Palang',
  parking_gate: 'Palang',
  temperature: 'Suhu',
  temp: 'Suhu',
  suhu: 'Suhu',
  humidity: 'Kelembapan',
  kelembapan: 'Kelembapan',
  jemuran: 'Jemuran',
  clothesline: 'Jemuran',
  clothesline_status: 'Jemuran',
  lampu: 'Lampu',
  lamp: 'Lampu',
  house_lamp: 'Lampu',
  light: 'Cahaya',
  ldr: 'Intensitas Cahaya',
  is_dark: 'Kondisi Gelap',
  rain: 'Sensor Hujan',
  hujan: 'Sensor Hujan',
  is_raining: 'Hujan',
  gas: 'Kadar Gas',
  gas_level: 'Kadar Gas',
  gas_ppm: 'Kadar Gas',
  gas_detected: 'Deteksi Gas',
  kadar_gas: 'Kadar Gas',
  flame: 'Deteksi Api',
  flame_detected: 'Deteksi Api',
  fire: 'Deteksi Api',
  api: 'Deteksi Api',
  deteksi_api: 'Deteksi Api',
  smoke: 'Asap',
  alarm: 'Alarm',
  safety_alarm: 'Alarm',
  battery: 'Baterai',
  baterai: 'Baterai',
  battery_pct: 'Baterai',
  battery_percent: 'Baterai',
  battery_level: 'Baterai',
  charging: 'Pengisian',
  solar: 'Panel Surya',
  solar_panel: 'Panel Surya',
  solar_watt: 'Panel Surya',
  panel_surya: 'Panel Surya',
  voltage: 'Tegangan',
  tegangan: 'Tegangan',
  power: 'Daya',
  daya: 'Daya',
  watt: 'Daya',
  current: 'Arus',
  arus: 'Arus',
  status: 'Status',
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function tryParseJson(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
    (trimmed.startsWith('[') && trimmed.endsWith(']'))
  ) {
    try {
      return JSON.parse(trimmed) as unknown;
    } catch {
      return value;
    }
  }
  return value;
}

function formatKeyLabel(rawKey: string): string {
  const normalized = rawKey.trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (KEY_LABEL_MAP[normalized]) {
    return KEY_LABEL_MAP[normalized];
  }
  return rawKey
    .replace(/[_-]+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatReadingValue(rawValue: unknown, rawUnit?: unknown): { value: string; unit?: string } {
  const unit = typeof rawUnit === 'string' && rawUnit.trim() ? rawUnit.trim() : undefined;

  if (typeof rawValue === 'boolean') {
    return { value: rawValue ? 'Aktif' : 'Nonaktif', unit };
  }
  if (typeof rawValue === 'number') {
    const formatted = Number.isInteger(rawValue)
      ? String(rawValue)
      : rawValue.toFixed(1).replace(/\.0$/, '');
    return { value: unit ? `${formatted} ${unit}` : formatted, unit };
  }
  if (typeof rawValue === 'string') {
    const trimmed = rawValue.trim();
    if (!trimmed) return { value: '-', unit };
    if (unit && !trimmed.toLowerCase().includes(unit.toLowerCase())) {
      return { value: `${trimmed} ${unit}`, unit };
    }
    return { value: trimmed, unit };
  }
  if (rawValue === null || rawValue === undefined) {
    return { value: '-', unit };
  }
  return { value: String(rawValue), unit };
}

function extractItemsFromSource(source: unknown): NormalizedReadingItem[] {
  const parsed = tryParseJson(source);
  const items: NormalizedReadingItem[] = [];

  if (Array.isArray(parsed)) {
    parsed.forEach((entry, index) => {
      if (!isRecord(entry)) return;
      const rawLabel =
        (typeof entry.label === 'string' && entry.label) ||
        (typeof entry.name === 'string' && entry.name) ||
        (typeof entry.parameter_name === 'string' && entry.parameter_name) ||
        (typeof entry.key === 'string' && entry.key) ||
        `Metrik ${index + 1}`;
      const rawVal = entry.value ?? entry.val ?? entry.state ?? entry.status;
      if (rawVal === undefined) return;
      const { value, unit } = formatReadingValue(rawVal, entry.unit);
      items.push({
        key: rawLabel.toLowerCase().replace(/\s+/g, '_'),
        label: formatKeyLabel(rawLabel),
        value,
        unit,
      });
    });
    return items;
  }

  if (isRecord(parsed)) {
    for (const [k, v] of Object.entries(parsed)) {
      if (v === undefined || v === null) continue;
      if (isRecord(v) && ('value' in v || 'val' in v || 'label' in v)) {
        const label = typeof v.label === 'string' ? v.label : formatKeyLabel(k);
        const { value, unit } = formatReadingValue(v.value ?? v.val, v.unit);
        items.push({
          key: k.toLowerCase(),
          label,
          value,
          unit,
        });
      } else if (!Array.isArray(v) && !isRecord(v)) {
        const { value, unit } = formatReadingValue(v);
        items.push({
          key: k.toLowerCase(),
          label: formatKeyLabel(k),
          value,
          unit,
        });
      }
    }
  }

  return items;
}

export function parseSubsystemReadings(
  readings: unknown,
  metrics: unknown
): NormalizedReadingItem[] {
  const metricItems = extractItemsFromSource(metrics);
  const sourceItems =
    metricItems.length > 0 ? metricItems : extractItemsFromSource(readings);

  const seen = new Map<string, NormalizedReadingItem>();
  for (const item of sourceItems) {
    const dedupeKey = item.label.toLowerCase();
    if (!seen.has(dedupeKey)) {
      seen.set(dedupeKey, item);
    }
  }

  return Array.from(seen.values());
}

export function getSubsystemTitle(type: SubsystemType | string, fallback?: string): string {
  if (type in SUBSYSTEM_META) {
    return SUBSYSTEM_META[type as SubsystemType].title;
  }
  return fallback || type;
}

export function getDeviceDisplayName(deviceId: DeviceId | string, fallback?: string): string {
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

export function getUserInitials(name: string | null | undefined, email?: string | null): string {
  const source = (name || email || 'SH').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export type SubsystemVisualSnapshot =
  | {
      type: 'parking';
      slotsUsed: number;
      slotsTotal: number;
      gateOpen: boolean;
      gateLabel: string;
    }
  | {
      type: 'laundry_light';
      tempC: number | null;
      humidityPct: number | null;
      clotheslineOut: boolean;
      clotheslineLabel: string;
      lampOn: boolean;
      lampLabel: string;
    }
  | {
      type: 'safety';
      gasPpm: number | null;
      flameDetected: boolean;
      flameLabel: string;
      alarmActive: boolean;
    }
  | {
      type: 'energy';
      batteryPct: number | null;
      charging: boolean;
      chargingLabel: string;
    };

function buildLookupMap(readings: unknown, metrics: unknown): Map<string, unknown> {
  const map = new Map<string, unknown>();

  const absorb = (source: unknown) => {
    const parsed = tryParseJson(source);
    if (Array.isArray(parsed)) {
      for (const entry of parsed) {
        if (!isRecord(entry)) continue;
        const rawKey =
          (typeof entry.key === 'string' && entry.key) ||
          (typeof entry.label === 'string' && entry.label) ||
          (typeof entry.name === 'string' && entry.name) ||
          (typeof entry.parameter_name === 'string' && entry.parameter_name);
        const val = entry.value ?? entry.val ?? entry.state ?? entry.status;
        if (rawKey && val !== undefined) {
          map.set(rawKey.trim().toLowerCase().replace(/[\s-]+/g, '_'), val);
        }
      }
      return;
    }
    if (isRecord(parsed)) {
      for (const [k, v] of Object.entries(parsed)) {
        if (v === undefined || v === null) continue;
        const normKey = k.trim().toLowerCase().replace(/[\s-]+/g, '_');
        if (isRecord(v) && ('value' in v || 'val' in v)) {
          map.set(normKey, v.value ?? v.val);
        } else if (!Array.isArray(v) && !isRecord(v)) {
          map.set(normKey, v);
        }
      }
    }
  };

  absorb(readings);
  absorb(metrics);
  return map;
}

function pickFirst(map: Map<string, unknown>, keys: string[]): unknown {
  for (const k of keys) {
    if (map.has(k)) return map.get(k);
  }
  return undefined;
}

function parseNumberFromUnknown(val: unknown): number | null {
  if (typeof val === 'number' && !Number.isNaN(val)) return val;
  if (typeof val === 'string') {
    const match = val.replace(',', '.').match(/-?\d+(\.\d+)?/);
    if (match) {
      const n = Number(match[0]);
      return Number.isNaN(n) ? null : n;
    }
  }
  return null;
}

function parseBoolFromText(val: unknown, trueWords: string[]): boolean {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val > 0;
  if (typeof val === 'string') {
    const lower = val.trim().toLowerCase();
    return trueWords.some((w) => lower.includes(w));
  }
  return false;
}

export function extractSubsystemVisualData(
  type: SubsystemType,
  readings: unknown,
  metrics: unknown
): SubsystemVisualSnapshot {
  const map = buildLookupMap(readings, metrics);

  if (type === 'parking') {
    let slotsUsed = parseNumberFromUnknown(
      pickFirst(map, ['slots_used', 'occupied_slots'])
    );
    let slotsTotal = parseNumberFromUnknown(
      pickFirst(map, ['slots_total', 'total_slots'])
    );

    const slotRaw = pickFirst(map, ['slot', 'slots', 'parking_slot']);
    if (typeof slotRaw === 'string') {
      const ratioMatch = slotRaw.match(/(\d+)\s*\/\s*(\d+)/);
      if (ratioMatch) {
        if (slotsUsed === null) slotsUsed = Number(ratioMatch[1]);
        if (slotsTotal === null) slotsTotal = Number(ratioMatch[2]);
      }
    }

    const total = Math.max(1, Math.min(6, Math.round(slotsTotal ?? 2)));
    const used = Math.max(0, Math.min(total, Math.round(slotsUsed ?? 0)));

    const gateRaw = pickFirst(map, ['palang', 'gate', 'gate_status', 'parking_gate']);
    const gateOpen = parseBoolFromText(gateRaw, ['buka', 'open', 'aktif', 'on']);
    const gateLabel =
      typeof gateRaw === 'string' && gateRaw.trim()
        ? gateRaw.trim()
        : gateOpen
          ? 'Terbuka'
          : 'Tertutup';

    return {
      type: 'parking',
      slotsUsed: used,
      slotsTotal: total,
      gateOpen,
      gateLabel,
    };
  }

  if (type === 'laundry_light') {
    const tempC = parseNumberFromUnknown(
      pickFirst(map, ['suhu', 'temperature', 'temp'])
    );
    const humidityPct = parseNumberFromUnknown(
      pickFirst(map, ['kelembapan', 'humidity'])
    );
    const lineRaw = pickFirst(map, [
      'jemuran',
      'clothesline',
      'clothesline_status',
    ]);
    const clotheslineOut = parseBoolFromText(lineRaw, ['keluar', 'out', 'open']);
    const clotheslineLabel =
      typeof lineRaw === 'string' && lineRaw.trim()
        ? lineRaw.trim()
        : clotheslineOut
          ? 'Keluar'
          : 'Masuk';

    const lampRaw = pickFirst(map, ['lampu', 'lamp', 'house_lamp']);
    const lampOn = parseBoolFromText(lampRaw, ['on', 'nyala', 'aktif']);
    const lampLabel =
      typeof lampRaw === 'string' && lampRaw.trim()
        ? lampRaw.trim()
        : lampOn
          ? 'ON'
          : 'OFF';

    return {
      type: 'laundry_light',
      tempC,
      humidityPct,
      clotheslineOut,
      clotheslineLabel,
      lampOn,
      lampLabel,
    };
  }

  if (type === 'safety') {
    const gasPpm = parseNumberFromUnknown(
      pickFirst(map, ['kadar_gas', 'gas_ppm', 'gas_level', 'gas'])
    );
    const flameRaw = pickFirst(map, [
      'deteksi_api',
      'flame_detected',
      'flame',
      'fire',
      'api',
    ]);
    const flameDetected = parseBoolFromText(flameRaw, [
      'terdeteksi',
      'ada',
      'bahaya',
      'true',
      'ya',
      'detected',
    ]);
    const flameLabel =
      typeof flameRaw === 'string' && flameRaw.trim()
        ? flameRaw.trim()
        : flameDetected
          ? 'Terdeteksi'
          : 'Aman';

    const alarmRaw = pickFirst(map, ['alarm', 'safety_alarm', 'sirine']);
    const alarmActive = parseBoolFromText(alarmRaw, ['on', 'aktif', 'nyala']);

    return {
      type: 'safety',
      gasPpm,
      flameDetected,
      flameLabel,
      alarmActive,
    };
  }

  const batteryPct = parseNumberFromUnknown(
    pickFirst(map, ['baterai', 'battery_pct', 'battery_percent', 'battery_level', 'battery'])
  );
  const chargeRaw = pickFirst(map, [
    'charging',
    'pengisian',
    'panel_surya',
    'solar_panel',
    'solar',
    'status',
  ]);
  const charging = parseBoolFromText(chargeRaw, [
    'mengisi',
    'charging',
    'aktif',
    'on',
    'true',
  ]);
  const chargingLabel =
    typeof chargeRaw === 'string' && chargeRaw.trim()
      ? chargeRaw.trim()
      : charging
        ? 'Mengisi'
        : 'Siaga';

  return {
    type: 'energy',
    batteryPct,
    charging,
    chargingLabel,
  };
}


