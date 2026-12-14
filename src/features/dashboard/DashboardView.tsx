'use client';

import Link from 'next/link';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  Lock,
  SlidersHorizontal,
  XCircle,
} from 'lucide-react';
import { useSmartHouse } from '@/context/SmartHouseContext';
import {
  formatShortDateTime,
  getCommandStatusInfo,
  getDeviceDisplayName,
  getSeverityInfo,
  getSubsystemTitle,
} from '@/lib/formatters';
import { EmptyOrRlsState } from '@/components/ui/EmptyOrRlsState';
import { HouseSummaryPanel } from '@/features/dashboard/HouseSummaryPanel';
import { SubsystemCard } from '@/features/dashboard/SubsystemCard';
import { LiveTelemetryPanel } from '@/features/dashboard/LiveTelemetryPanel';

export function DashboardView() {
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
    lastUpdatedAt,
    unreadCount,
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
  if (
    safetyAlarm?.is_active ||
    safetySubsystem?.has_alert ||
    hasCriticalNotification
  ) {
    securityStatus = 'Bahaya';
  } else if (hasAnyAlert) {
    securityStatus = 'Waspada';
  }

  const autoModeCount = devices.filter((d) => d.is_auto_mode).length;
  const recentNotifications = notifications.slice(0, 4);

  const recentControlItems =
    deviceCommands.length > 0
      ? deviceCommands.slice(0, 5).map((cmd) => ({
          id: cmd.id,
          title: `${getDeviceDisplayName(cmd.device_id)} • ${cmd.command_label}`,
          subtitle: `${cmd.actor || 'Sistem'} • ${formatShortDateTime(cmd.created_at)}`,
          status: cmd.status,
        }))
      : controlLogs.slice(0, 5).map((log) => ({
          id: log.id,
          title: `${log.device_name} • ${log.command_label}`,
          subtitle: `${log.actor || 'Otomatisasi Sistem'} • ${formatShortDateTime(log.created_at)}`,
          status: log.status,
        }));

  return (
    <div className="space-y-6">
      {/* Non-blocking RLS Login CTA when unauthenticated & empty */}
      {!loading && !user && subsystems.length === 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#123F32] text-white">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#121D18] dark:text-emerald-100">
                Masuk untuk Mengakses Data Rumah
              </p>
              <p className="text-xs text-[#43564D] dark:text-emerald-200/80">
                Database Supabase menerapkan Row Level Security (RLS). Silakan
                masuk dengan akun Smart House 1 Anda untuk melihat data
                real-time.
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

      {/* Top Asymmetric Bento Summary */}
      <HouseSummaryPanel
        greetingName={greetingName}
        lastUpdatedAt={lastUpdatedAt}
        subsystems={subsystems}
        onlineSubsystems={onlineSubsystems}
        totalSubsystems={totalSubsystems}
        securityStatus={securityStatus}
        unreadCount={unreadCount}
        autoModeCount={autoModeCount}
        totalDevices={devices.length}
      />

      {/* Subsystems Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold tracking-wider text-[#55635C] uppercase dark:text-[#98A8A0]">
            Subsistem Rumah
          </h2>
          <Link
            href="/grafik"
            className="text-xs font-semibold text-[#55635C] transition hover:text-[#144738] dark:text-[#98A8A0] dark:hover:text-emerald-300"
          >
            Pilih kartu untuk melihat grafik →
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-56 animate-pulse rounded-2xl border border-[#E4E6DE] bg-white p-5 dark:border-[#22332D] dark:bg-[#121C19]"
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
            {subsystems.map((sub) => (
              <SubsystemCard key={sub.type} subsystem={sub} />
            ))}
          </div>
        )}
      </section>

      {/* Live Sensor Trend & Quick Device Control */}
      <LiveTelemetryPanel />

      {/* Bottom Operational Split: Notifications & Recent Control */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Notifications Preview (6 cols) */}
        <section className="rounded-2xl border border-[#E4E6DE] bg-white p-5 lg:col-span-6 dark:border-[#22332D] dark:bg-[#121C19]">
          <div className="flex items-center justify-between border-b border-[#E4E6DE] pb-3.5 dark:border-[#22332D]">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#144738] dark:text-emerald-300" />
              <h2 className="text-sm font-bold text-[#121D18] dark:text-white">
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

          <div className="mt-3.5 space-y-2.5">
            {recentNotifications.length === 0 ? (
              <p className="rounded-xl bg-[#F2F3ED] p-5 text-center text-xs text-[#55635C] dark:bg-[#192622] dark:text-[#98A8A0]">
                Belum ada notifikasi sistem tercatat.
              </p>
            ) : (
              recentNotifications.map((notif) => {
                const sev = getSeverityInfo(notif.severity);
                const stripeColor =
                  notif.severity === 'critical'
                    ? 'bg-red-500'
                    : notif.severity === 'warning'
                      ? 'bg-amber-500'
                      : 'bg-emerald-600';

                return (
                  <div
                    key={notif.id}
                    className="relative flex items-start justify-between gap-3 overflow-hidden rounded-xl border border-[#E4E6DE] bg-[#F9F9F6] py-3 pr-3.5 pl-4 dark:border-[#22332D] dark:bg-[#16221E]"
                  >
                    <span
                      className={`inset-y-0 left-0 w-1 ${stripeColor} absolute`}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#121D18] dark:text-white">
                        {notif.title}
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-[#55635C] dark:text-[#98A8A0]">
                        {notif.message}
                      </p>
                      <p className="mt-1 text-[10px] tabular-nums text-[#7A877F] dark:text-[#7E9087]">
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

        {/* Control History Preview (6 cols) */}
        <section className="rounded-2xl border border-[#E4E6DE] bg-white p-5 lg:col-span-6 dark:border-[#22332D] dark:bg-[#121C19]">
          <div className="flex items-center justify-between border-b border-[#E4E6DE] pb-3.5 dark:border-[#22332D]">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-[#144738] dark:text-emerald-300" />
              <h2 className="text-sm font-bold text-[#121D18] dark:text-white">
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

          <div className="mt-3.5 space-y-2.5">
            {recentControlItems.length === 0 ? (
              <p className="rounded-xl bg-[#F2F3ED] p-5 text-center text-xs text-[#55635C] dark:bg-[#192622] dark:text-[#98A8A0]">
                Belum ada riwayat pengendalian perangkat.
              </p>
            ) : (
              recentControlItems.map((item) => {
                const st = getCommandStatusInfo(item.status);
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#E4E6DE] bg-[#F9F9F6] px-3.5 py-2.5 dark:border-[#22332D] dark:bg-[#16221E]"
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
                        <p className="truncate text-xs font-semibold text-[#121D18] dark:text-white">
                          {item.title}
                        </p>
                        <p className="truncate text-[11px] tabular-nums text-[#55635C] dark:text-[#98A8A0]">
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
        </section>
      </div>
    </div>
  );
}

