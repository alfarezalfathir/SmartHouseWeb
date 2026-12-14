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
import { useSmartHouse } from '@/context/SmartHouseContext';
import {
  NAV_GROUPS,
  NAV_ROUTES,
  REALTIME_STATUS_META,
} from '@/lib/constants';
import { formatClockTime, getUserInitials } from '@/lib/formatters';
import { AuthModal } from '@/components/layout/AuthModal';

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
  const displayRole =
    profile?.role?.trim() || (user ? 'Anggota Rumah' : 'Belum Masuk');
  const initials = getUserInitials(profile?.name, user?.email);

  return (
    <div className="min-h-screen bg-[#F6F6F2] text-[#121D18] transition-colors dark:bg-[#0B110F] dark:text-[#E7EEE9]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-[#E4E6DE] bg-white lg:flex dark:border-[#22332D] dark:bg-[#121C19]">
        {/* Brand */}
        <div className="flex h-16 items-center gap-3 border-b border-[#E4E6DE] px-5 dark:border-[#22332D]">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#123F32] text-white">
            <Home className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-[#121D18] dark:text-white">
              Smart House 1
            </p>
            <p className="truncate text-[11px] font-medium text-[#55635C] dark:text-[#98A8A0]">
              Web Control Room
            </p>
          </div>
        </div>

        {/* Grouped Navigation */}
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
          {NAV_GROUPS.map((group) => {
            const items = NAV_ROUTES.filter((r) => r.group === group.key);
            return (
              <div key={group.key}>
                <p className="mb-1.5 px-3 text-[10px] font-bold tracking-wider text-[#7A877F] uppercase dark:text-[#6E8076]">
                  {group.label}
                </p>
                <div className="space-y-0.5">
                  {items.map((item) => {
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
                        className={`group flex items-center justify-between rounded-xl px-3 py-2 text-[13px] transition ${
                          active
                            ? 'bg-[#E6EFEA] font-semibold text-[#144738] dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'font-medium text-[#55635C] hover:bg-[#F2F3ED] hover:text-[#121D18] dark:text-[#98A8A0] dark:hover:bg-[#192622] dark:hover:text-[#E7EEE9]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          <Icon className="h-4 w-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {showBadge && (
                          <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-white">
                            {unreadCount > 99 ? '99+' : unreadCount}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Bottom User Profile / Sign-In Card */}
        <div className="border-t border-[#E4E6DE] p-3.5 dark:border-[#22332D]">
          {user ? (
            <Link
              href="/pengaturan"
              className="flex items-center gap-3 rounded-xl border border-[#E4E6DE] bg-[#F6F6F2] p-2.5 transition hover:border-[#CFD5C9] hover:bg-[#EFEFE9] dark:border-[#22332D] dark:bg-[#192622] dark:hover:border-[#2F463E]"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#123F32] text-xs font-bold text-white">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-[#121D18] dark:text-[#E7EEE9]">
                  {displayName}
                </p>
                <p className="truncate text-[11px] text-[#55635C] dark:text-[#98A8A0]">
                  {displayRole}
                </p>
              </div>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#144738] px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-[#1B5C49]"
            >
              <LogIn className="h-3.5 w-3.5" />
              Masuk Akun Supabase
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-col lg:pl-60">
        {/* Unified Top Header Bar */}
        <header className="sticky top-0 z-20 border-b border-[#E4E6DE] bg-[#F6F6F2]/90 backdrop-blur-md dark:border-[#22332D] dark:bg-[#0B110F]/90">
          <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            {/* Left: Active Route Title (desktop) / Brand (mobile) */}
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#123F32] text-white lg:hidden">
                <Home className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-base font-bold tracking-tight text-[#121D18] sm:text-lg dark:text-white">
                  {activeRoute.title}
                </h1>
                <p className="hidden truncate text-xs text-[#55635C] sm:block dark:text-[#98A8A0]">
                  {activeRoute.subtitle}
                </p>
              </div>
            </div>

            {/* Right: Single Live Telemetry Strip & Global Actions */}
            <div className="flex shrink-0 items-center gap-2">
              <div className="hidden items-center gap-2 rounded-xl border border-[#E4E6DE] bg-white px-3 py-1.5 text-xs sm:flex dark:border-[#22332D] dark:bg-[#121C19]">
                <span className={`h-2 w-2 rounded-full ${rtInfo.dot}`} />
                <span className="font-medium text-[#121D18] dark:text-[#E7EEE9]">
                  {rtInfo.text}
                </span>
                <span className="text-[#CBD1C8] dark:text-[#2D423A]">|</span>
                <span className="font-mono text-[11px] tabular-nums text-[#55635C] dark:text-[#98A8A0]">
                  {formatClockTime(lastUpdatedAt)}
                </span>
              </div>

              <button
                type="button"
                onClick={refreshAll}
                disabled={isRefreshing}
                title="Muat ulang seluruh data"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E4E6DE] bg-white px-3 text-xs font-semibold text-[#121D18] transition hover:bg-[#F2F3ED] disabled:opacity-60 dark:border-[#22332D] dark:bg-[#121C19] dark:text-[#E7EEE9] dark:hover:bg-[#192622]"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
                />
                <span className="hidden md:inline">Segarkan</span>
              </button>

              <button
                type="button"
                onClick={toggleDarkMode}
                title={darkMode ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Gelap'}
                aria-label="Ubah tema warna"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E4E6DE] bg-white text-[#121D18] transition hover:bg-[#F2F3ED] dark:border-[#22332D] dark:bg-[#121C19] dark:text-[#E7EEE9] dark:hover:bg-[#192622]"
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
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#144738] px-3 text-xs font-semibold text-white transition hover:bg-[#1B5C49] lg:hidden"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Masuk
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:py-7 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E4E6DE] bg-white/95 backdrop-blur-md lg:hidden dark:border-[#22332D] dark:bg-[#121C19]/95">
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
                    : 'border-[#E4E6DE] bg-white text-[#121D18] dark:border-[#22332D] dark:bg-[#121C19] dark:text-[#E7EEE9]';

            return (
              <div
                key={toast.id}
                className={`flex items-start justify-between gap-2.5 rounded-2xl border p-3.5 shadow-lg ${variantStyle}`}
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

