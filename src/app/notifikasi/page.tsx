'use client';

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCheck,
  Info,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { useSmartHouse } from '@/context/SmartHouseContext';
import {
  SUBSYSTEM_META,
  SUBSYSTEM_ORDER,
  NotificationSeverity,
  SubsystemType,
} from '@/types/smarthouse';
import {
  formatShortDateTime,
  getSeverityInfo,
  getSubsystemTitle,
} from '@/lib/formatters';
import { EmptyOrRlsState } from '@/components/EmptyOrRlsState';

export default function NotifikasiPage() {
  const {
    notifications,
    unreadCount,
    notificationsEnabled,
    toggleNotificationsEnabled,
    errors,
    loading,
    isRefreshing,
    refreshAll,
    markNotificationRead,
    markAllNotificationsRead,
  } = useSmartHouse();

  const [readFilter, setReadFilter] = useState<'all' | 'unread'>('all');
  const [severityFilter, setSeverityFilter] = useState<NotificationSeverity | 'all'>('all');
  const [subsystemFilter, setSubsystemFilter] = useState<SubsystemType | 'all'>('all');

  const filteredNotifications = useMemo(() => {
    return notifications.filter((n) => {
      if (readFilter === 'unread' && n.is_read) return false;
      if (severityFilter !== 'all' && n.severity !== severityFilter) return false;
      if (subsystemFilter !== 'all' && n.subsystem !== subsystemFilter) return false;
      return true;
    });
  }, [notifications, readFilter, severityFilter, subsystemFilter]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14201B] dark:text-white">
            Notifikasi
          </h1>
          <p className="text-sm text-[#5C6B63] dark:text-[#98A8A0]">
            Peringatan bahaya, status subsistem, dan informasi sistem rumah
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={markAllNotificationsRead}
            disabled={unreadCount === 0}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-[#144738] transition hover:bg-[#E5EFEA] disabled:cursor-not-allowed disabled:opacity-45 dark:text-emerald-300 dark:hover:bg-emerald-950/50"
          >
            <CheckCheck className="h-4 w-4" />
            Dibaca Semua
          </button>
          <button
            type="button"
            onClick={refreshAll}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7DF] bg-white px-3.5 py-2 text-xs font-semibold text-[#14201B] shadow-2xs transition hover:bg-[#F3F4EE] disabled:opacity-60 dark:border-[#253630] dark:bg-[#131D1A] dark:text-[#E8EFEA]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            Segarkan
          </button>
        </div>
      </div>

      {/* Notification Active Toggle Banner */}
      <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#E5E7DF] bg-white px-5 py-4 shadow-2xs dark:border-[#253630] dark:bg-[#131D1A]">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F3F4EE] text-[#14201B] dark:bg-[#1B2925] dark:text-emerald-300">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#14201B] dark:text-white">
              Notifikasi Aktif
            </p>
            <p className="text-xs text-[#5C6B63] dark:text-[#98A8A0]">
              Peringatan bahaya &amp; badge merah aktif
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={notificationsEnabled}
          aria-label="Aktifkan peringatan notifikasi"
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

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setReadFilter('all')}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
              readFilter === 'all'
                ? 'border-[#144738]/25 bg-[#E5EFEA] text-[#144738] dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'border-[#E5E7DF] bg-white text-[#5C6B63] hover:text-[#14201B] dark:border-[#253630] dark:bg-[#131D1A] dark:text-[#98A8A0]'
            }`}
          >
            {readFilter === 'all' && <Check className="h-3.5 w-3.5" />}
            Semua ({notifications.length})
          </button>

          <button
            type="button"
            onClick={() => setReadFilter('unread')}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
              readFilter === 'unread'
                ? 'border-[#144738]/25 bg-[#E5EFEA] text-[#144738] dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'border-[#E5E7DF] bg-white text-[#5C6B63] hover:text-[#14201B] dark:border-[#253630] dark:bg-[#131D1A] dark:text-[#98A8A0]'
            }`}
          >
            {readFilter === 'unread' && <Check className="h-3.5 w-3.5" />}
            Belum Dibaca ({unreadCount})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter tingkat keparahan"
            value={severityFilter}
            onChange={(e) =>
              setSeverityFilter(e.target.value as NotificationSeverity | 'all')
            }
            className="rounded-xl border border-[#E5E7DF] bg-white px-3 py-1.5 text-xs font-semibold text-[#14201B] outline-none dark:border-[#253630] dark:bg-[#131D1A] dark:text-[#E8EFEA]"
          >
            <option value="all">Semua Tingkat</option>
            <option value="critical">Kritis</option>
            <option value="warning">Peringatan</option>
            <option value="info">Informasi</option>
          </select>

          <select
            aria-label="Filter subsistem"
            value={subsystemFilter}
            onChange={(e) =>
              setSubsystemFilter(e.target.value as SubsystemType | 'all')
            }
            className="rounded-xl border border-[#E5E7DF] bg-white px-3 py-1.5 text-xs font-semibold text-[#14201B] outline-none dark:border-[#253630] dark:bg-[#131D1A] dark:text-[#E8EFEA]"
          >
            <option value="all">Semua Subsistem</option>
            {SUBSYSTEM_ORDER.map((s) => (
              <option key={s} value={s}>
                {SUBSYSTEM_META[s].title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Notification List */}
      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl border border-[#E5E7DF] bg-white dark:border-[#253630] dark:bg-[#131D1A]"
            />
          ))}
        </div>
      ) : filteredNotifications.length === 0 ? (
        <EmptyOrRlsState
          title={
            readFilter === 'unread'
              ? 'Tidak Ada Notifikasi Belum Dibaca'
              : 'Belum Ada Notifikasi'
          }
          description="Semua peringatan keamanan, energi, dan perangkat akan tercatat di sini secara real-time."
          error={errors.notifications}
        />
      ) : (
        <div className="space-y-3">
          {filteredNotifications.map((notif) => {
            const sev = getSeverityInfo(notif.severity);

            return (
              <div
                key={notif.id}
                className={`flex items-start justify-between gap-4 rounded-2xl border p-4 transition ${
                  notif.is_read
                    ? 'border-[#E5E7DF] bg-white/80 opacity-80 dark:border-[#253630] dark:bg-[#131D1A]/80'
                    : sev.cardClass
                }`}
              >
                <div className="flex min-w-0 items-start gap-3.5">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${sev.iconBgClass}`}
                  >
                    {notif.severity === 'critical' ? (
                      <ShieldAlert className="h-5 w-5" />
                    ) : notif.severity === 'warning' ? (
                      <AlertTriangle className="h-5 w-5" />
                    ) : (
                      <Info className="h-5 w-5" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-[#14201B] dark:text-white">
                        {notif.title}
                      </h3>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${sev.badgeClass}`}
                      >
                        {sev.label}
                      </span>
                    </div>

                    <p className="mt-1 text-xs leading-relaxed text-[#43524A] dark:text-[#B5C4BC]">
                      {notif.message}
                    </p>

                    <p className="mt-2 text-[11px] font-medium text-[#7A877F] dark:text-[#7E9087]">
                      {getSubsystemTitle(notif.subsystem)} •{' '}
                      {formatShortDateTime(notif.created_at)}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-2">
                  {!notif.is_read ? (
                    <>
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${sev.dotClass}`}
                        title="Belum dibaca"
                      />
                      <button
                        type="button"
                        onClick={() => markNotificationRead(notif.id)}
                        className="rounded-lg border border-[#E5E7DF] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#144738] transition hover:bg-[#E5EFEA] dark:border-[#253630] dark:bg-[#1B2925] dark:text-emerald-300"
                      >
                        Tandai dibaca
                      </button>
                    </>
                  ) : (
                    <span className="text-[11px] font-medium text-[#7A877F] dark:text-[#7E9087]">
                      Dibaca
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

