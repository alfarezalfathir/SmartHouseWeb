'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  Bell,
  FileSpreadsheet,
  Home,
  LayoutGrid,
  LogIn,
  Moon,
  RefreshCw,
  Settings,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import { useSmartHouse } from '@/state/SmartHouseContext';
import { NAV_ROUTES, REALTIME_STATUS_META } from '@/lib/constants';
import { formatClockTime, getUserInitials } from '@/lib/formatters';
import { AuthModal } from '@/ui/layout/AuthModal';

const ROUTE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  '/': LayoutGrid,
  '/grafik': Activity,
  '/kontrol': SlidersHorizontal,
  '/notifikasi': Bell,
  '/laporan': FileSpreadsheet,
  '/pengaturan': Settings,
};

export function ControlRoomShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    user,
    profile,
    unreadCount,
    notificationsEnabled,
    realtimeStatus,
    lastUpdatedAt,
    isRefreshing,
    refreshAll,
    darkMode,
    toggleDarkMode,
    setAuthModalOpen,
    toasts,
    dismissToast,
  } = useSmartHouse();

  const activeRoute =
    NAV_ROUTES.find((r) =>
      r.href === '/' ? pathname === '/' : pathname.startsWith(r.href)
    ) ?? NAV_ROUTES[0];

  const rtInfo =
    REALTIME_STATUS_META[realtimeStatus] || REALTIME_STATUS_META.connecting;
  const displayName =
    profile?.name?.trim() || user?.email?.split('@')[0] || 'Pengguna Tamu';
  const initials = getUserInitials(profile?.name, user?.email);

  const primaryRoutes = NAV_ROUTES.filter((r) => r.href !== '/pengaturan');
  const settingsRoute = NAV_ROUTES.find((r) => r.href === '/pengaturan');

  return (
    <div className="bg-control-canvas min-h-screen text-[#121D18] transition-colors dark:text-[#E7EEE9]">
      {/* Desktop Floating Icon Rail */}
      <aside className="fixed top-4 bottom-4 left-4 z-30 hidden w-[68px] flex-col items-center justify-between rounded-[26px] border border-[#DCE4DC] bg-white/90 py-3.5 shadow-sm backdrop-blur-md lg:flex dark:border-[#20322B] dark:bg-[#111B17]/90">
        <Link
          href="/"
          title="Smart House 1 — Dashboard"
          className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#144738] text-white shadow-xs transition hover:bg-[#1B5C49]"
        >
          <Home className="h-4.5 w-4.5" />
        </Link>

        <nav className="flex flex-col items-center gap-2">
          {primaryRoutes.map((item) => {
            const Icon = ROUTE_ICONS[item.href] || LayoutGrid;
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);
            const showBadge =
              item.href === '/notifikasi' &&
              notificationsEnabled &&
              unreadCount > 0;

            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                aria-label={item.label}
                className={`group relative flex h-10 w-10 items-center justify-center rounded-full transition ${
                  active
                    ? 'bg-[#144738] text-white shadow-sm dark:bg-emerald-600'
                    : 'text-[#5C6B63] hover:bg-[#EBF0EB] hover:text-[#121D18] dark:text-[#98A8A0] dark:hover:bg-[#1A2A24] dark:hover:text-white'
                }`}
              >
                <Icon className="h-4.5 w-4.5" />
                {showBadge && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-bold tabular-nums text-white ring-2 ring-white dark:ring-[#111B17]">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
                <span className="pointer-events-none absolute left-14 z-50 hidden whitespace-nowrap rounded-lg bg-[#121D18] px-2.5 py-1 text-[11px] font-semibold text-white opacity-0 shadow-md transition-opacity group-hover:block group-hover:opacity-100 dark:bg-white dark:text-[#121D18]">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="flex flex-col items-center gap-2.5">
          {settingsRoute && (
            <Link
              href={settingsRoute.href}
              title={settingsRoute.label}
              aria-label={settingsRoute.label}
              className={`group relative flex h-10 w-10 items-center justify-center rounded-full transition ${
                pathname.startsWith('/pengaturan')
                  ? 'bg-[#144738] text-white shadow-sm dark:bg-emerald-600'
                  : 'text-[#5C6B63] hover:bg-[#EBF0EB] hover:text-[#121D18] dark:text-[#98A8A0] dark:hover:bg-[#1A2A24] dark:hover:text-white'
              }`}
            >
              <Settings className="h-4.5 w-4.5" />
              <span className="pointer-events-none absolute left-14 z-50 hidden whitespace-nowrap rounded-lg bg-[#121D18] px-2.5 py-1 text-[11px] font-semibold text-white opacity-0 shadow-md transition-opacity group-hover:block group-hover:opacity-100 dark:bg-white dark:text-[#121D18]">
                Pengaturan
              </span>
            </Link>
          )}

          {user ? (
            <Link
              href="/pengaturan"
              title={`${displayName} — Pengaturan Akun`}
              className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#DCE4DC] bg-[#144738] text-xs font-bold text-white transition hover:border-[#144738] dark:border-[#20322B]"
            >
              {initials}
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              title="Masuk Akun Supabase"
              aria-label="Masuk Akun Supabase"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#DCE4DC] bg-[#F2F5F2] text-[#144738] transition hover:bg-[#E6EFEA] dark:border-[#20322B] dark:bg-[#182520] dark:text-emerald-300"
            >
              <LogIn className="h-4 w-4" />
            </button>
          )}
        </div>
      </aside>

      {/* Main Workspace Container */}
      <div className="flex min-h-screen flex-col lg:pl-[96px]">
        <header className="sticky top-0 z-20 px-4 pt-3 sm:px-6 lg:pr-7 lg:pl-3">
          <div className="mx-auto flex h-14 max-w-[1420px] items-center justify-between gap-3 rounded-[20px] border border-[#DCE4DC]/90 bg-white/85 px-4 shadow-2xs backdrop-blur-md dark:border-[#20322B] dark:bg-[#111B17]/85">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#144738] text-white lg:hidden">
                <Home className="h-4 w-4" />
              </div>
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="truncate text-sm font-bold tracking-tight text-[#121D18] sm:text-base dark:text-white">
                  Smart House 1
                </span>
                <span className="hidden text-[#CBD3CB] sm:inline dark:text-[#2A3F37]">
                  /
                </span>
                <span className="hidden truncate rounded-full bg-[#EEF3EE] px-2.5 py-0.5 text-xs font-semibold text-[#144738] sm:inline-block dark:bg-[#182822] dark:text-emerald-300">
                  {activeRoute.title}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <div className="hidden items-center gap-2 rounded-full border border-[#DCE4DC] bg-[#F6F8F6] px-3 py-1.5 text-xs md:flex dark:border-[#20322B] dark:bg-[#182520]">
                <span className="relative flex h-2 w-2 items-center justify-center">
                  {realtimeStatus === 'connected' && (
                    <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
                  )}
                  <span className={`relative h-2 w-2 rounded-full ${rtInfo.dot}`} />
                </span>
                <span className="font-semibold text-[#121D18] dark:text-[#E7EEE9]">
                  {rtInfo.text}
                </span>
                <span className="text-[#CBD3CB] dark:text-[#2A3F37]">|</span>
                <span className="font-mono text-[11px] tabular-nums text-[#55635C] dark:text-[#98A8A0]">
                  {formatClockTime(lastUpdatedAt)}
                </span>
              </div>

              <button
                type="button"
                onClick={refreshAll}
                disabled={isRefreshing}
                title="Segarkan seluruh data"
                aria-label="Segarkan data"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DCE4DC] bg-white text-[#121D18] transition hover:bg-[#EEF3EE] active:scale-95 disabled:opacity-60 dark:border-[#20322B] dark:bg-[#182520] dark:text-[#E7EEE9] dark:hover:bg-[#20322B]"
              >
                <RefreshCw
                  className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
                />
              </button>

              <Link
                href="/notifikasi"
                title="Buka Notifikasi"
                aria-label="Buka Notifikasi"
                className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[#DCE4DC] bg-white text-[#121D18] transition hover:bg-[#EEF3EE] active:scale-95 dark:border-[#20322B] dark:bg-[#182520] dark:text-[#E7EEE9] dark:hover:bg-[#20322B]"
              >
                <Bell className="h-4 w-4" />
                {notificationsEnabled && unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-bold tabular-nums text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>

              <button
                type="button"
                onClick={toggleDarkMode}
                title={darkMode ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Gelap'}
                aria-label="Ubah tema warna"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DCE4DC] bg-white text-[#121D18] transition hover:bg-[#EEF3EE] active:scale-95 dark:border-[#20322B] dark:bg-[#182520] dark:text-[#E7EEE9] dark:hover:bg-[#20322B]"
              >
                {darkMode ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </button>

              {!user && (
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#144738] px-3.5 text-xs font-semibold text-white transition hover:bg-[#1B5C49]"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Masuk</span>
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1420px] flex-1 px-4 py-5 pb-24 sm:px-6 lg:pr-7 lg:pl-3 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[#DCE4DC] bg-white/95 backdrop-blur-md lg:hidden dark:border-[#20322B] dark:bg-[#111B17]/95">
        <div className="grid grid-cols-6 gap-0.5 px-1 py-1.5">
          {NAV_ROUTES.map((item) => {
            const Icon = ROUTE_ICONS[item.href] || LayoutGrid;
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);
            const showBadge =
              item.href === '/notifikasi' &&
              notificationsEnabled &&
              unreadCount > 0;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-medium transition ${
                  active
                    ? 'bg-[#E6EFEA] font-semibold text-[#144738] dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'text-[#55635C] dark:text-[#98A8A0]'
                }`}
              >
                <div className="relative">
                  <Icon className="h-4 w-4" />
                  {showBadge && (
                    <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-bold tabular-nums text-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </div>
                <span className="truncate">{item.shortLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div className="fixed right-4 bottom-20 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2 lg:bottom-5">
          {toasts.map((toast) => {
            const variantStyle =
              toast.variant === 'error'
                ? 'border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-100'
                : toast.variant === 'warning'
                  ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100'
                  : toast.variant === 'success'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100'
                    : 'border-[#DCE4DC] bg-white text-[#121D18] dark:border-[#20322B] dark:bg-[#111B17] dark:text-[#E7EEE9]';

            return (
              <div
                key={toast.id}
                className={`animate-toast-in flex items-start justify-between gap-2.5 rounded-2xl border p-3.5 shadow-lg ${variantStyle}`}
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold">{toast.title}</p>
                  {toast.description && (
                    <p className="mt-0.5 text-[11px] opacity-85">
                      {toast.description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Tutup notifikasi"
                  className="shrink-0 rounded-lg p-1 opacity-70 hover:opacity-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <AuthModal />
    </div>
  );
}

