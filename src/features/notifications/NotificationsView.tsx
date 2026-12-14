'use client';

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCheck,
  Info,
  ShieldAlert,
} from 'lucide-react';
import { useSmartHouse } from '@/context/SmartHouseContext';
import { SUBSYSTEM_META, SUBSYSTEM_ORDER } from '@/lib/constants';
import { NotificationSeverity, SubsystemType } from '@/types/smarthouse';
import {
  formatShortDateTime,
  getSeverityInfo,
  getSubsystemTitle,
} from '@/lib/formatters';
import { EmptyOrRlsState } from '@/components/ui/EmptyOrRlsState';
import { Switch } from '@/components/ui/Switch';

export function NotificationsView() {
  const {
    notifications,
    unreadCount,
    notificationsEnabled,
    toggleNotificationsEnabled,
    errors,
    loading,
    markNotificationRead,
    markAllNotificationsRead,
  } = useSmartHouse();

  const [readFilter, setReadFilter] = useState<'all' | 'unread'>('all');
  const [severityFilter, setSeverityFilter] = useState<
    NotificationSeverity | 'all'
  >('all');
  const [subsystemFilter, setSubsystemFilter] = useState<
    SubsystemType | 'all'
  >('all');

  const filteredNotifications = useMemo(() => {
    return notifications.filter((n) => {
      if (readFilter === 'unread' && n.is_read) return false;
      if (severityFilter !== 'all' && n.severity !== severityFilter)
        return false;
      if (subsystemFilter !== 'all' && n.subsystem !== subsystemFilter)
        return false;
      return true;
    });
  }, [notifications, readFilter, severityFilter, subsystemFilter]);

  return (
    <div className="space-y-5">
      {/* Notification Active Toggle Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E4E6DE] bg-white px-5 py-4 dark:border-[#22332D] dark:bg-[#121C19]">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E4E6DE] bg-[#F2F3ED] text-[#144738] dark:border-[#22332D] dark:bg-[#192622] dark:text-emerald-300">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#121D18] dark:text-white">
              Notifikasi Aktif
            </p>
            <p className="text-xs text-[#55635C] dark:text-[#98A8A0]">
              Peringatan bahaya real-time dan badge merah di navigasi aktif
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={markAllNotificationsRead}
            disabled={unreadCount === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4E6DE] bg-[#F6F6F2] px-3.5 py-2 text-xs font-semibold text-[#144738] transition hover:bg-[#E6EFEA] disabled:cursor-not-allowed disabled:opacity-45 dark:border-[#22332D] dark:bg-[#192622] dark:text-emerald-300"
          >
            <CheckCheck className="h-4 w-4" />
            Dibaca Semua
          </button>

          <Switch
            checked={notificationsEnabled}
            ariaLabel="Aktifkan peringatan notifikasi"
            onChange={toggleNotificationsEnabled}
          />
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setReadFilter('all')}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold tabular-nums transition ${
              readFilter === 'all'
                ? 'border-[#144738]/25 bg-[#E6EFEA] text-[#144738] dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'border-[#E4E6DE] bg-white text-[#55635C] hover:text-[#121D18] dark:border-[#22332D] dark:bg-[#121C19] dark:text-[#98A8A0]'
            }`}
          >
            {readFilter === 'all' && <Check className="h-3.5 w-3.5" />}
            Semua ({notifications.length})
          </button>

          <button
            type="button"
            onClick={() => setReadFilter('unread')}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold tabular-nums transition ${
              readFilter === 'unread'
                ? 'border-[#144738]/25 bg-[#E6EFEA] text-[#144738] dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'border-[#E4E6DE] bg-white text-[#55635C] hover:text-[#121D18] dark:border-[#22332D] dark:bg-[#121C19] dark:text-[#98A8A0]'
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
            className="rounded-xl border border-[#E4E6DE] bg-white px-3 py-1.5 text-xs font-semibold text-[#121D18] outline-none dark:border-[#22332D] dark:bg-[#121C19] dark:text-[#E7EEE9]"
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
            className="rounded-xl border border-[#E4E6DE] bg-white px-3 py-1.5 text-xs font-semibold text-[#121D18] outline-none dark:border-[#22332D] dark:bg-[#121C19] dark:text-[#E7EEE9]"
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

      {/* Notification List with crisp 3px left severity accent */}
      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl border border-[#E4E6DE] bg-white dark:border-[#22332D] dark:bg-[#121C19]"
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
        <div className="space-y-2.5">
          {filteredNotifications.map((notif) => {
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
                className={`relative flex items-start justify-between gap-4 overflow-hidden rounded-2xl border bg-white py-4 pr-4 pl-5 transition dark:bg-[#121C19] ${
                  notif.is_read
                    ? 'border-[#E4E6DE] opacity-75 dark:border-[#22332D]'
                    : 'border-[#D3D8CD] dark:border-[#2C4038]'
                }`}
              >
                <span
                  className={`absolute inset-y-0 left-0 w-1 ${
                    notif.is_read ? 'bg-[#D5DBD0] dark:bg-[#273932]' : stripeColor
                  }`}
                />

                <div className="flex min-w-0 items-start gap-3.5">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${sev.iconBgClass}`}
                  >
                    {notif.severity === 'critical' ? (
                      <ShieldAlert className="h-4.5 w-4.5" />
                    ) : notif.severity === 'warning' ? (
                      <AlertTriangle className="h-4.5 w-4.5" />
                    ) : (
                      <Info className="h-4.5 w-4.5" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-[#121D18] dark:text-white">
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

                    <p className="mt-2 text-[11px] font-medium tabular-nums text-[#7A877F] dark:text-[#7E9087]">
                      {getSubsystemTitle(notif.subsystem)} •{' '}
                      {formatShortDateTime(notif.created_at)}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-2">
                  {!notif.is_read ? (
                    <>
                      <span
                        className={`h-2 w-2 rounded-full ${sev.dotClass}`}
                        title="Belum dibaca"
                      />
                      <button
                        type="button"
                        onClick={() => markNotificationRead(notif.id)}
                        className="rounded-lg border border-[#E4E6DE] bg-[#F6F6F2] px-2.5 py-1 text-[11px] font-semibold text-[#144738] transition hover:bg-[#E6EFEA] dark:border-[#22332D] dark:bg-[#192622] dark:text-emerald-300"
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

