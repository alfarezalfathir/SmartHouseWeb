import { DeviceId, RealtimeStatus, SubsystemType } from '@/types/smarthouse';

export const SUBSYSTEM_ORDER: SubsystemType[] = [
  'parking',
  'laundry_light',
  'safety',
  'energy',
];

export const SUBSYSTEM_META: Record<
  SubsystemType,
  {
    type: SubsystemType;
    title: string;
    description: string;
  }
> = {
  parking: {
    type: 'parking',
    title: 'Parkiran',
    description: 'Sensor slot kendaraan dan palang parkir otomatis',
  },
  laundry_light: {
    type: 'laundry_light',
    title: 'Jemuran & Lampu',
    description: 'Pemantauan suhu, kelembapan, jemuran, dan lampu rumah',
  },
  safety: {
    type: 'safety',
    title: 'Keamanan',
    description: 'Deteksi kebocoran gas, api, dan sirine darurat',
  },
  energy: {
    type: 'energy',
    title: 'Energi',
    description: 'Pemantauan panel surya, baterai, tegangan, dan daya',
  },
};

export const DEVICE_ORDER: DeviceId[] = [
  'parking_gate',
  'clothesline',
  'house_lamp',
  'safety_alarm',
];

export const DEVICE_DEFAULT_NAMES: Record<DeviceId, string> = {
  parking_gate: 'Palang Parkir',
  clothesline: 'Jemuran Pakaian',
  house_lamp: 'Lampu LED Rumah',
  safety_alarm: 'Alarm Darurat',
};

export interface NavRouteItem {
  href: string;
  label: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  group: 'monitoring' | 'operasional' | 'sistem';
}

export const NAV_ROUTES: NavRouteItem[] = [
  {
    href: '/',
    label: 'Dashboard',
    shortLabel: 'Dashboard',
    title: 'Ringkasan Rumah',
    subtitle: 'Pemantauan subsistem, keamanan, dan aktivitas terkini',
    group: 'monitoring',
  },
  {
    href: '/grafik',
    label: 'Grafik Sensor',
    shortLabel: 'Grafik',
    title: 'Grafik Sensor',
    subtitle: 'Riwayat pembacaan sensor dan metrik tiap subsistem',
    group: 'monitoring',
  },
  {
    href: '/kontrol',
    label: 'Kontrol & Otomatisasi',
    shortLabel: 'Kontrol',
    title: 'Kontrol & Otomatisasi',
    subtitle: 'Pengendalian perangkat dan riwayat eksekusi perintah',
    group: 'operasional',
  },
  {
    href: '/notifikasi',
    label: 'Notifikasi',
    shortLabel: 'Notifikasi',
    title: 'Notifikasi',
    subtitle: 'Peringatan bahaya, status subsistem, dan informasi sistem',
    group: 'operasional',
  },
  {
    href: '/laporan',
    label: 'Laporan & Data',
    shortLabel: 'Laporan',
    title: 'Laporan & Data',
    subtitle: 'Ekspor Excel/CSV dan impor data ke Supabase',
    group: 'sistem',
  },
  {
    href: '/pengaturan',
    label: 'Pengaturan',
    shortLabel: 'Pengaturan',
    title: 'Pengaturan',
    subtitle: 'Profil akun, koneksi Supabase Realtime, dan preferensi',
    group: 'sistem',
  },
];

export const NAV_GROUPS: {
  key: NavRouteItem['group'];
  label: string;
}[] = [
  { key: 'monitoring', label: 'Monitoring' },
  { key: 'operasional', label: 'Operasional' },
  { key: 'sistem', label: 'Sistem' },
];

export const REALTIME_STATUS_META: Record<
  RealtimeStatus,
  { text: string; dot: string }
> = {
  connected: { text: 'Realtime Aktif', dot: 'bg-emerald-500' },
  connecting: { text: 'Menghubungkan', dot: 'bg-amber-400 animate-pulse' },
  reconnecting: { text: 'Menghubungkan Ulang', dot: 'bg-amber-500 animate-pulse' },
  disconnected: { text: 'Terputus', dot: 'bg-slate-400' },
  error: { text: 'Gangguan Realtime', dot: 'bg-red-500' },
};

