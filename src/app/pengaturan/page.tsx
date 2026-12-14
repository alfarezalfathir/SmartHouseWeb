'use client';

import {
  Bell,
  Database,
  Home,
  LogIn,
  LogOut,
  Moon,
  Radio,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useSmartHouse } from '@/context/SmartHouseContext';
import { getUserInitials } from '@/lib/formatters';

export default function PengaturanPage() {
  const {
    user,
    profile,
    isHouseMember,
    signOut,
    setAuthModalOpen,
    subsystems,
    devices,
    deviceCommands,
    controlLogs,
    controlLogsAvailable,
    notifications,
    sensorReadings,
    realtimeStatus,
    darkMode,
    toggleDarkMode,
    notificationsEnabled,
    toggleNotificationsEnabled,
  } = useSmartHouse();

  const displayName =
    profile?.name?.trim() || user?.email?.split('@')[0] || 'Pengguna Tamu';
  const displayEmail = user?.email || 'Belum masuk akun Supabase';
  const displayRole =
    profile?.role?.trim() || (user ? 'Pengguna Terdaftar' : 'Akses Terbatas');
  const initials = getUserInitials(profile?.name, user?.email);

  const supabaseHost = (process.env.NEXT_PUBLIC_SUPABASE_URL || '')
    .replace(/^https?:\/\//, '')
    .replace(/\/$/, '');

  const realtimeBadge =
    realtimeStatus === 'connected'
      ? 'Terhubung (Realtime Aktif)'
      : realtimeStatus === 'connecting'
        ? 'Menghubungkan...'
        : realtimeStatus === 'reconnecting'
          ? 'Menghubungkan Ulang...'
          : 'Terputus';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#14201B] dark:text-white">
          Pengaturan
        </h1>
        <p className="text-sm text-[#5C6B63] dark:text-[#98A8A0]">
          Profil akun, koneksi Supabase Realtime, preferensi tema, dan info proyek
        </p>
      </div>

      {/* Profile Hero Card (matching Flutter reference) */}
      <section className="rounded-3xl bg-gradient-to-r from-[#144738] via-[#175544] to-[#1E6C56] p-5 text-white shadow-md sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white/15 text-lg font-bold tracking-wide text-white backdrop-blur-xs">
              {initials}
            </div>
            <div>
              <h2 className="text-lg font-bold">{displayName}</h2>
              <p className="text-xs text-emerald-100/85">{displayEmail}</p>
              <span className="mt-2 inline-flex items-center rounded-full bg-black/20 px-3 py-0.5 text-[11px] font-semibold text-emerald-100">
                {displayRole}
              </span>
            </div>
          </div>

          {user ? (
            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <LogOut className="h-4 w-4" />
              Keluar Akun
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-bold text-[#144738] transition hover:bg-emerald-50"
            >
              <LogIn className="h-4 w-4" />
              Masuk Akun Supabase
            </button>
          )}
        </div>
      </section>

      {/* Section: Koneksi Backend */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-bold tracking-wider text-[#5C6B63] uppercase dark:text-[#98A8A0]">
          KONEKSI BACKEND &amp; SUPABASE
        </h2>

        <div className="divide-y divide-[#E5E7DF] rounded-2xl border border-[#E5E7DF] bg-white shadow-2xs dark:divide-[#253630] dark:border-[#253630] dark:bg-[#131D1A]">
          <div className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300">
                <Database className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#14201B] dark:text-white">
                  Endpoint Supabase
                </p>
                <p className="font-mono text-xs text-[#5C6B63] dark:text-[#98A8A0]">
                  {supabaseHost || 'Dikonfigurasi di .env.local'}
                </p>
              </div>
            </div>
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              Terhubung
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#144738] dark:bg-emerald-950/60 dark:text-emerald-300">
                <Radio className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#14201B] dark:text-white">
                  Status Realtime (postgres_changes)
                </p>
                <p className="text-xs text-[#5C6B63] dark:text-[#98A8A0]">
                  {realtimeBadge}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                <UserCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#14201B] dark:text-white">
                  Keanggotaan Rumah (house_members)
                </p>
                <p className="text-xs text-[#5C6B63] dark:text-[#98A8A0]">
                  {!user
                    ? 'Masuk akun untuk memeriksa akses anggota rumah'
                    : isHouseMember === true
                      ? 'Terdaftar sebagai anggota rumah aktif'
                      : isHouseMember === false
                        ? 'Belum terdaftar di tabel house_members'
                        : 'Status keanggotaan mengikuti kebijakan RLS'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Diagnostic Table Record Counts */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: 'subsystems', count: subsystems.length },
            { label: 'devices', count: devices.length },
            { label: 'device_commands', count: deviceCommands.length },
            { label: 'sensor_readings', count: sensorReadings.length },
            { label: 'notifications', count: notifications.length },
            {
              label: 'control_logs',
              count: controlLogsAvailable ? controlLogs.length : 'N/A',
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-[#E5E7DF] bg-white px-3.5 py-2.5 dark:border-[#253630] dark:bg-[#131D1A]"
            >
              <p className="truncate font-mono text-[11px] text-[#5C6B63] dark:text-[#98A8A0]">
                {stat.label}
              </p>
              <p className="mt-0.5 text-base font-bold text-[#14201B] dark:text-white">
                {stat.count}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Section: Preferensi Aplikasi */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-bold tracking-wider text-[#5C6B63] uppercase dark:text-[#98A8A0]">
          PREFERENSI APLIKASI
        </h2>

        <div className="divide-y divide-[#E5E7DF] rounded-2xl border border-[#E5E7DF] bg-white shadow-2xs dark:divide-[#253630] dark:border-[#253630] dark:bg-[#131D1A]">
          <div className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#144738] dark:bg-emerald-950/60 dark:text-emerald-300">
                <Moon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#14201B] dark:text-white">
                  Mode Gelap
                </p>
                <p className="text-xs text-[#5C6B63] dark:text-[#98A8A0]">
                  Ubah tampilan warna terang atau gelap
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={darkMode}
              aria-label="Aktifkan Mode Gelap"
              onClick={toggleDarkMode}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors ${
                darkMode ? 'bg-[#144738]' : 'bg-slate-300 dark:bg-slate-600'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                  darkMode ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300">
                <Bell className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#14201B] dark:text-white">
                  Peringatan Notifikasi
                </p>
                <p className="text-xs text-[#5C6B63] dark:text-[#98A8A0]">
                  Terima peringatan bahaya gas, api, dan baterai rendah
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={notificationsEnabled}
              aria-label="Aktifkan Peringatan Notifikasi"
              onClick={toggleNotificationsEnabled}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors ${
                notificationsEnabled
                  ? 'bg-[#144738]'
                  : 'bg-slate-300 dark:bg-slate-600'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                  notificationsEnabled ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* Section: Tentang Proyek */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-bold tracking-wider text-[#5C6B63] uppercase dark:text-[#98A8A0]">
          TENTANG PROYEK
        </h2>

        <div className="divide-y divide-[#E5E7DF] rounded-2xl border border-[#E5E7DF] bg-white shadow-2xs dark:divide-[#253630] dark:border-[#253630] dark:bg-[#131D1A]">
          <div className="flex items-center gap-3.5 px-5 py-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#144738] dark:bg-emerald-950/60 dark:text-emerald-300">
              <Home className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#14201B] dark:text-white">
                Smart House 1 — Kelompok 4
              </p>
              <p className="text-xs text-[#5C6B63] dark:text-[#98A8A0]">
                Praktikum Pemrograman IoT • Informatika ITENAS
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 px-5 py-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#14201B] dark:text-white">
                Sumber Data Saat Ini
              </p>
              <p className="text-xs text-[#5C6B63] dark:text-[#98A8A0]">
                Supabase Live Database • Sinkronisasi Realtime Aktif
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

