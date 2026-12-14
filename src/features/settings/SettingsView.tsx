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
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Switch } from '@/components/ui/Switch';

export function SettingsView() {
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
      {/* Profile Card */}
      <section className="bg-grid-subtle rounded-2xl border border-[#1B5644] bg-[#123F32] p-5 text-white sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/15 text-lg font-bold tracking-wide text-white">
              {initials}
            </div>
            <div>
              <h2 className="text-lg font-bold">{displayName}</h2>
              <p className="text-xs text-emerald-100/80">{displayEmail}</p>
              <span className="mt-2 inline-flex items-center rounded-full bg-black/25 px-3 py-0.5 text-[11px] font-semibold text-emerald-100">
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
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-bold text-[#123F32] transition hover:bg-emerald-50"
            >
              <LogIn className="h-4 w-4" />
              Masuk Akun Supabase
            </button>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 7 cols: Backend & Diagnostics */}
        <section className="space-y-3 lg:col-span-7">
          <h2 className="text-xs font-bold tracking-wider text-[#55635C] uppercase dark:text-[#98A8A0]">
            Koneksi Backend &amp; Supabase
          </h2>

          <div className="divide-y divide-[#E4E6DE] rounded-2xl border border-[#E4E6DE] bg-white dark:divide-[#22332D] dark:border-[#22332D] dark:bg-[#121C19]">
            <div className="flex items-center justify-between gap-4 px-5 py-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-200/60 bg-indigo-50/80 text-indigo-700 dark:border-indigo-900/60 dark:bg-indigo-950/60 dark:text-indigo-300">
                  <Database className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#121D18] dark:text-white">
                    Endpoint Supabase
                  </p>
                  <p className="font-mono text-xs text-[#55635C] dark:text-[#98A8A0]">
                    {supabaseHost || 'Dikonfigurasi di .env.local'}
                  </p>
                </div>
              </div>
              <StatusBadge label="Terhubung" tone="emerald" />
            </div>

            <div className="flex items-center justify-between gap-4 px-5 py-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200/70 bg-emerald-50/80 text-[#144738] dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <Radio className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#121D18] dark:text-white">
                    Status Realtime (postgres_changes)
                  </p>
                  <p className="text-xs text-[#55635C] dark:text-[#98A8A0]">
                    {realtimeBadge}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 px-5 py-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E4E6DE] bg-[#F2F3ED] text-[#45544D] dark:border-[#22332D] dark:bg-[#192622] dark:text-[#98A8A0]">
                  <UserCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#121D18] dark:text-white">
                    Keanggotaan Rumah (house_members)
                  </p>
                  <p className="text-xs text-[#55635C] dark:text-[#98A8A0]">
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

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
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
                className="rounded-xl border border-[#E4E6DE] bg-white px-3.5 py-2.5 dark:border-[#22332D] dark:bg-[#121C19]"
              >
                <p className="truncate font-mono text-[11px] text-[#55635C] dark:text-[#98A8A0]">
                  {stat.label}
                </p>
                <p className="mt-0.5 text-base font-bold tabular-nums text-[#121D18] dark:text-white">
                  {stat.count}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Right 5 cols: Preferences & Project Info */}
        <div className="space-y-6 lg:col-span-5">
          <section className="space-y-3">
            <h2 className="text-xs font-bold tracking-wider text-[#55635C] uppercase dark:text-[#98A8A0]">
              Preferensi Aplikasi
            </h2>

            <div className="divide-y divide-[#E4E6DE] rounded-2xl border border-[#E4E6DE] bg-white dark:divide-[#22332D] dark:border-[#22332D] dark:bg-[#121C19]">
              <div className="flex items-center justify-between gap-4 px-5 py-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200/70 bg-emerald-50/80 text-[#144738] dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <Moon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#121D18] dark:text-white">
                      Mode Gelap
                    </p>
                    <p className="text-xs text-[#55635C] dark:text-[#98A8A0]">
                      Ubah tampilan warna terang atau gelap
                    </p>
                  </div>
                </div>

                <Switch
                  checked={darkMode}
                  ariaLabel="Aktifkan Mode Gelap"
                  onChange={toggleDarkMode}
                />
              </div>

              <div className="flex items-center justify-between gap-4 px-5 py-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-200/70 bg-amber-50/80 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/60 dark:text-amber-300">
                    <Bell className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#121D18] dark:text-white">
                      Peringatan Notifikasi
                    </p>
                    <p className="text-xs text-[#55635C] dark:text-[#98A8A0]">
                      Terima peringatan bahaya gas, api, dan baterai rendah
                    </p>
                  </div>
                </div>

                <Switch
                  checked={notificationsEnabled}
                  ariaLabel="Aktifkan Peringatan Notifikasi"
                  onChange={toggleNotificationsEnabled}
                />
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-xs font-bold tracking-wider text-[#55635C] uppercase dark:text-[#98A8A0]">
              Tentang Proyek
            </h2>

            <div className="divide-y divide-[#E4E6DE] rounded-2xl border border-[#E4E6DE] bg-white dark:divide-[#22332D] dark:border-[#22332D] dark:bg-[#121C19]">
              <div className="flex items-center gap-3.5 px-5 py-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200/70 bg-emerald-50/80 text-[#144738] dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <Home className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#121D18] dark:text-white">
                    Smart House 1 — Kelompok 4
                  </p>
                  <p className="text-xs text-[#55635C] dark:text-[#98A8A0]">
                    Praktikum Pemrograman IoT • Informatika ITENAS
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3.5 px-5 py-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E4E6DE] bg-[#F2F3ED] text-[#45544D] dark:border-[#22332D] dark:bg-[#192622] dark:text-[#98A8A0]">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#121D18] dark:text-white">
                    Sumber Data Saat Ini
                  </p>
                  <p className="text-xs text-[#55635C] dark:text-[#98A8A0]">
                    Supabase Live Database • Sinkronisasi Realtime Aktif
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

