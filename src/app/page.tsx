'use client';

import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  Bell,
  CheckCircle2,
  ChevronRight,
  Clock,
  Lock,
  RefreshCw,
  ShieldAlert,
  SlidersHorizontal,
  XCircle,
} from 'lucide-react';
import { useSmartHouse } from '@/context/SmartHouseContext';
import {
  formatClockTime,
  formatRelativeTime,
  formatShortDateTime,
  getCommandStatusInfo,
  getDeviceDisplayName,
  getSeverityInfo,
  getSubsystemTitle,
  parseSubsystemReadings,
} from '@/lib/formatters';
import { SubsystemIcon } from '@/components/SubsystemIcon';
import { EmptyOrRlsState } from '@/components/EmptyOrRlsState';

export default function DashboardPage() {
  const {
    user,
    profile,
    subsystems,
    devices,
    deviceCommands,
    controlLogs,
    notifications,
    errors,
    loading,
    isRefreshing,
    lastUpdatedAt,
    unreadCount,
    refreshAll,
    setAuthModalOpen,
  } = useSmartHouse();

  const greetingName =
    profile?.name?.trim() || user?.email?.split('@')[0] || 'Pengguna';

  const totalSubsystems = subsystems.length;
  const onlineSubsystems = subsystems.filter((s) => s.is_online).length;

  const hasCriticalNotification = notifications.some(
    (n) => !n.is_read && n.severity === 'critical'
  );
  const hasAnyAlert =
    subsystems.some((s) => s.has_alert) ||
    notifications.some((n) => !n.is_read && n.severity !== 'info');

  const safetySubsystem = subsystems.find((s) => s.type === 'safety');
  const safetyAlarm = devices.find((d) => d.id === 'safety_alarm');

  let securityStatus: 'Aman' | 'Waspada' | 'Bahaya' = 'Aman';
  if (safetyAlarm?.is_active || safetySubsystem?.has_alert || hasCriticalNotification) {
    securityStatus = 'Bahaya';
  } else if (hasAnyAlert) {
    securityStatus = 'Waspada';
  }

  let systemHeroLabel = 'Sistem Normal';
  let systemHeroDot = 'bg-emerald-400';
  if (securityStatus === 'Bahaya') {
    systemHeroLabel = 'Bahaya Terdeteksi';
    systemHeroDot = 'bg-red-400 animate-pulse';
  } else if (
    securityStatus === 'Waspada' ||
    (totalSubsystems > 0 && onlineSubsystems < totalSubsystems)
  ) {
    systemHeroLabel = 'Perlu Perhatian';
    systemHeroDot = 'bg-amber-400 animate-pulse';
  }

  const autoModeCount = devices.filter((d) => d.is_auto_mode).length;
  const recentNotifications = notifications.slice(0, 4);

  const recentControlItems =
    deviceCommands.length > 0
      ? deviceCommands.slice(0, 4).map((cmd) => ({
          id: cmd.id,
          title: `${getDeviceDisplayName(cmd.device_id)} • ${cmd.command_label}`,
          subtitle: `${cmd.actor || 'Sistem'} • ${formatShortDateTime(cmd.created_at)}`,
          status: cmd.status,
        }))
      : controlLogs.slice(0, 4).map((log) => ({
          id: log.id,
          title: `${log.device_name} • ${log.command_label}`,
          subtitle: `${log.actor || 'Otomatisasi Sistem'} • ${formatShortDateTime(log.created_at)}`,
          status: log.status,
        }));

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14201B] dark:text-white">
            Smart House 1
          </h1>
          <p className="text-sm text-[#5C6B63] dark:text-[#98A8A0]">
            Halo, {greetingName}
          </p>
        </div>

        <button
          type="button"
          onClick={refreshAll}
          disabled={isRefreshing}
          className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7DF] bg-white px-3.5 py-2 text-xs font-semibold text-[#14201B] shadow-2xs transition hover:bg-[#F3F4EE] disabled:opacity-60 dark:border-[#253630] dark:bg-[#131D1A] dark:text-[#E8EFEA] dark:hover:bg-[#1B2925]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          Muat Ulang
        </button>
      </div>

      {/* Non-blocking RLS Login CTA when unauthenticated & empty */}
      {!loading && !user && subsystems.length === 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#144738] text-white">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#14201B] dark:text-emerald-100">
                Masuk untuk Mengakses Data Rumah
              </p>
              <p className="text-xs text-[#43564D] dark:text-emerald-200/80">
                Database Supabase menerapkan Row Level Security (RLS). Silakan masuk
                dengan akun Smart House 1 Anda untuk melihat data realtime.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="shrink-0 rounded-xl bg-[#144738] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1B5C49]"
          >
            Masuk Akun
          </button>
        </div>
      )}

      {/* Hero Summary Card: Ringkasan Rumah */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#144738] via-[#175544] to-[#1E6C56] p-5 text-white shadow-md sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
            <span className={`h-2 w-2 rounded-full ${systemHeroDot}`} />
            {systemHeroLabel}
          </span>
          <span className="text-xs font-medium text-emerald-100/90">
            Update: {formatClockTime(lastUpdatedAt)}
          </span>
        </div>

        <h2 className="mt-4 text-xl font-bold tracking-tight sm:text-2xl">
          Ringkasan Rumah
        </h2>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3.5 backdrop-blur-xs">
            <p className="text-xs font-medium text-emerald-100/80">Perangkat Aktif</p>
            <p className="mt-1 text-lg font-bold">
              {totalSubsystems > 0 ? `${onlineSubsystems}/${totalSubsystems} online` : '0/0 online'}
            </p>
          </div>

          <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3.5 backdrop-blur-xs">
            <p className="text-xs font-medium text-emerald-100/80">Kondisi Keamanan</p>
            <p className="mt-1 text-lg font-bold">{securityStatus}</p>
          </div>

          <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3.5 backdrop-blur-xs">
            <p className="text-xs font-medium text-emerald-100/80">
              Notifikasi Belum Dibaca
            </p>
            <p className="mt-1 text-lg font-bold">{unreadCount} pesan</p>
          </div>

          <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3.5 backdrop-blur-xs">
            <p className="text-xs font-medium text-emerald-100/80">Otomatisasi Aktif</p>
            <p className="mt-1 text-lg font-bold">
              {devices.length > 0 ? `${autoModeCount}/${devices.length} perangkat` : '0/0 perangkat'}
            </p>
          </div>
        </div>
      </section>

      {/* Subsystems Section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold tracking-wider text-[#5C6B63] uppercase dark:text-[#98A8A0]">
            SUBSISTEM RUMAH
          </h2>
          <Link
            href="/grafik"
            className="text-xs font-medium text-[#5C6B63] transition hover:text-[#144738] dark:text-[#98A8A0] dark:hover:text-emerald-300"
          >
            Ketuk kartu untuk grafik
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-44 animate-pulse rounded-2xl border border-[#E5E7DF] bg-white p-5 dark:border-[#253630] dark:bg-[#131D1A]"
              />
            ))}
          </div>
        ) : subsystems.length === 0 ? (
          <EmptyOrRlsState
            title="Belum Ada Data Subsistem"
            description="Subsistem Parkiran, Jemuran & Lampu, Keamanan, dan Energi belum tersedia."
            error={errors.subsystems}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {subsystems.map((sub) => {
              const items = parseSubsystemReadings(sub.readings, sub.metrics);
              const title = getSubsystemTitle(sub.type, sub.title);

              return (
                <Link
                  key={sub.type}
                  href={`/grafik?subsystem=${sub.type}`}
                  className={`group flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-2xs transition hover:-translate-y-0.5 hover:shadow-md dark:bg-[#131D1A] ${
                    sub.has_alert
                      ? 'border-red-300 dark:border-red-900/70'
                      : 'border-[#E5E7DF] hover:border-emerald-300 dark:border-[#253630] dark:hover:border-emerald-800'
                  }`}
                >
                  <div>
                    {/* Card Header */}
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <SubsystemIcon type={sub.type} hasAlert={sub.has_alert} />
                        <div>
                          <h3 className="text-base font-bold text-[#14201B] dark:text-white">
                            {title}
                          </h3>
                          <p className="text-[11px] text-[#5C6B63] dark:text-[#98A8A0]">
                            Terakhir terlihat: {formatRelativeTime(sub.last_seen_at || sub.updated_at)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {sub.has_alert && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 dark:bg-red-950/60 dark:text-red-300">
                            <ShieldAlert className="h-3 w-3" />
                            Peringatan
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            sub.is_online
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              sub.is_online ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                          />
                          {sub.is_online ? 'Online' : 'Offline'}
                        </span>
                        <ChevronRight className="h-4 w-4 text-[#8C9891] transition group-hover:translate-x-0.5 group-hover:text-[#144738] dark:group-hover:text-emerald-300" />
                      </div>
                    </div>

                    {/* Metric Tiles */}
                    {items.length > 0 ? (
                      <div className="mt-4 grid grid-cols-2 gap-2.5">
                        {items.map((item) => (
                          <div
                            key={item.key}
                            className="rounded-xl bg-[#F3F4EE] px-3.5 py-2.5 dark:bg-[#1B2925]"
                          >
                            <p className="truncate text-[11px] font-medium text-[#5C6B63] dark:text-[#98A8A0]">
                              {item.label}
                            </p>
                            <p className="mt-0.5 truncate text-sm font-bold text-[#14201B] dark:text-white">
                              {item.value}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="mt-4 rounded-xl bg-[#F3F4EE] px-3.5 py-3 text-xs text-[#5C6B63] dark:bg-[#1B2925] dark:text-[#98A8A0]">
                        Menunggu pembacaan sensor dari subsistem ini.
                      </div>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Bottom Quick Overview Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Recent Notifications Preview */}
        <section className="rounded-2xl border border-[#E5E7DF] bg-white p-5 shadow-2xs dark:border-[#253630] dark:bg-[#131D1A]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#144738] dark:text-emerald-300" />
              <h2 className="text-sm font-bold text-[#14201B] dark:text-white">
                Notifikasi Terbaru
              </h2>
            </div>
            <Link
              href="/notifikasi"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#144738] hover:underline dark:text-emerald-300"
            >
              Lihat Semua
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-3 space-y-2.5">
            {recentNotifications.length === 0 ? (
              <p className="rounded-xl bg-[#F3F4EE] p-4 text-center text-xs text-[#5C6B63] dark:bg-[#1B2925] dark:text-[#98A8A0]">
                Belum ada notifikasi sistem tercatat.
              </p>
            ) : (
              recentNotifications.map((notif) => {
                const sev = getSeverityInfo(notif.severity);
                return (
                  <div
                    key={notif.id}
                    className={`flex items-start justify-between gap-3 rounded-xl border p-3 ${sev.cardClass}`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#14201B] dark:text-white">
                        {notif.title}
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-[#5C6B63] dark:text-[#98A8A0]">
                        {notif.message}
                      </p>
                      <p className="mt-1 text-[10px] text-[#7A877F] dark:text-[#7E9087]">
                        {getSubsystemTitle(notif.subsystem)} •{' '}
                        {formatShortDateTime(notif.created_at)}
                      </p>
                    </div>
                    {!notif.is_read && (
                      <span
                        className={`mt-1 h-2 w-2 shrink-0 rounded-full ${sev.dotClass}`}
                        title="Belum dibaca"
                      />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Recent Control History Preview */}
        <section className="rounded-2xl border border-[#E5E7DF] bg-white p-5 shadow-2xs dark:border-[#253630] dark:bg-[#131D1A]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-[#144738] dark:text-emerald-300" />
              <h2 className="text-sm font-bold text-[#14201B] dark:text-white">
                Riwayat Controlling Terbaru
              </h2>
            </div>
            <Link
              href="/kontrol"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#144738] hover:underline dark:text-emerald-300"
            >
              Buka Kontrol
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-3 space-y-2.5">
            {recentControlItems.length === 0 ? (
              <p className="rounded-xl bg-[#F3F4EE] p-4 text-center text-xs text-[#5C6B63] dark:bg-[#1B2925] dark:text-[#98A8A0]">
                Belum ada riwayat pengendalian perangkat.
              </p>
            ) : (
              recentControlItems.map((item) => {
                const st = getCommandStatusInfo(item.status);
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E7DF] bg-[#F7F7F3]/60 px-3.5 py-2.5 dark:border-[#253630] dark:bg-[#1B2925]/60"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      {item.status === 'success' ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      ) : item.status === 'failed' ? (
                        <XCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                      ) : (
                        <Clock className="h-4 w-4 shrink-0 text-amber-500" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#14201B] dark:text-white">
                          {item.title}
                        </p>
                        <p className="truncate text-[11px] text-[#5C6B63] dark:text-[#98A8A0]">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${st.badgeClass}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${st.dotClass}`} />
                      {st.label}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-[#E5E7DF] pt-3 text-xs text-[#5C6B63] dark:border-[#253630] dark:text-[#98A8A0]">
            <span className="inline-flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5" />
              Sinkronisasi otomatis Supabase Realtime
            </span>
            <Link
              href="/grafik"
              className="font-semibold text-[#144738] hover:underline dark:text-emerald-300"
            >
              Grafik Sensor →
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
