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
import { formatClockTime, getUserInitials } from '@/lib/formatters';
import { AuthModal } from '@/components/AuthModal';

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', shortLabel: 'Dashboard', icon: LayoutGrid },
  { href: '/grafik', label: 'Grafik Sensor', shortLabel: 'Grafik', icon: Activity },
  { href: '/kontrol', label: 'Kontrol & Otomatisasi', shortLabel: 'Kontrol', icon: SlidersHorizontal },
  { href: '/notifikasi', label: 'Notifikasi', shortLabel: 'Notifikasi', icon: Bell },
  { href: '/laporan', label: 'Laporan & Data', shortLabel: 'Laporan', icon: FileSpreadsheet },
  { href: '/pengaturan', label: 'Pengaturan', shortLabel: 'Pengaturan', icon: Settings },
];

const REALTIME_LABEL: Record<string, { text: string; dot: string }> = {
  connected: { text: 'Realtime Aktif', dot: 'bg-emerald-500' },
  connecting: { text: 'Menghubungkan', dot: 'bg-amber-400 animate-pulse' },
  reconnecting: { text: 'Menghubungkan Ulang', dot: 'bg-amber-500 animate-pulse' },
  disconnected: { text: 'Terputus', dot: 'bg-slate-400' },
  error: { text: 'Gangguan Realtime', dot: 'bg-red-500' },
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

  const rtInfo = REALTIME_LABEL[realtimeStatus] || REALTIME_LABEL.connecting;
  const displayName =
    profile?.name?.trim() || user?.email?.split('@')[0] || 'Pengguna Tamu';
  const displayRole = profile?.role?.trim() || (user ? 'Anggota Rumah' : 'Belum Masuk');
  const initials = getUserInitials(profile?.name, user?.email);

  return (
    <div className="min-h-screen bg-[#F7F7F3] text-[#14201B] transition-colors dark:bg-[#0C1311] dark:text-[#E8EFEA]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-[#E5E7DF] bg-white lg:flex dark:border-[#253630] dark:bg-[#131D1A]">
        {/* Brand */}
        <div className="flex items-center gap-3 border-b border-[#E5E7DF] px-5 py-5 dark:border-[#253630]">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#144738] to-[#1E6C56] text-white shadow-sm">
            <Home className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-[#14201B] dark:text-white">
              Smart House 1
            </p>
            <p className="truncate text-[11px] font-medium text-[#5C6B63] dark:text-[#98A8A0]">
              Web Control Room
            </p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);
            const showBadge =
              item.href === '/notifikasi' && notificationsEnabled && unreadCount > 0;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-[#E5EFEA] font-semibold text-[#144738] dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'text-[#5C6B63] hover:bg-[#F3F4EE] hover:text-[#14201B] dark:text-[#98A8A0] dark:hover:bg-[#1B2925] dark:hover:text-[#E8EFEA]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {showBadge && (
                  <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Realtime & User Card */}
        <div className="space-y-3 border-t border-[#E5E7DF] p-4 dark:border-[#253630]">
          <div className="flex items-center justify-between rounded-xl bg-[#F3F4EE] px-3 py-2 text-xs dark:bg-[#1B2925]">
            <span className="flex items-center gap-2 font-medium text-[#14201B] dark:text-[#E8EFEA]">
              <span className={`h-2 w-2 rounded-full ${rtInfo.dot}`} />
              {rtInfo.text}
            </span>
            <span className="font-mono text-[11px] text-[#5C6B63] dark:text-[#98A8A0]">
              {formatClockTime(lastUpdatedAt)}
            </span>
          </div>

          {user ? (
            <Link
              href="/pengaturan"
              className="flex items-center gap-3 rounded-xl border border-[#E5E7DF] bg-[#F7F7F3] p-2.5 transition hover:bg-[#F3F4EE] dark:border-[#253630] dark:bg-[#1B2925]"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#144738] text-xs font-bold text-white">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-[#14201B] dark:text-[#E8EFEA]">
                  {displayName}
                </p>
                <p className="truncate text-[11px] text-[#5C6B63] dark:text-[#98A8A0]">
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
      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Top Control Bar */}
        <header className="sticky top-0 z-20 border-b border-[#E5E7DF] bg-[#F7F7F3]/90 backdrop-blur-md dark:border-[#253630] dark:bg-[#0C1311]/90">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
            <div className="flex items-center gap-2.5 lg:hidden">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#144738] text-white">
                <Home className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-bold leading-tight">Smart House 1</p>
                <p className="text-[10px] text-[#5C6B63] dark:text-[#98A8A0]">
                  Web Control Room
                </p>
              </div>
            </div>

            <div className="hidden items-center gap-2 text-xs text-[#5C6B63] lg:flex dark:text-[#98A8A0]">
              <span className={`h-2 w-2 rounded-full ${rtInfo.dot}`} />
              <span className="font-medium">{rtInfo.text}</span>
              <span>•</span>
              <span>Update: {formatClockTime(lastUpdatedAt)}</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={refreshAll}
                disabled={isRefreshing}
                title="Muat ulang data"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E5E7DF] bg-white px-3 text-xs font-medium text-[#14201B] transition hover:bg-[#F3F4EE] disabled:opacity-60 dark:border-[#253630] dark:bg-[#131D1A] dark:text-[#E8EFEA] dark:hover:bg-[#1B2925]"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
                />
                <span className="hidden sm:inline">Segarkan</span>
              </button>

              <button
                type="button"
                onClick={toggleDarkMode}
                title={darkMode ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Gelap'}
                aria-label="Ubah tema warna"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5E7DF] bg-white text-[#14201B] transition hover:bg-[#F3F4EE] dark:border-[#253630] dark:bg-[#131D1A] dark:text-[#E8EFEA] dark:hover:bg-[#1B2925]"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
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
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 pb-24 sm:px-6 lg:py-7 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E5E7DF] bg-white/95 backdrop-blur-md lg:hidden dark:border-[#253630] dark:bg-[#131D1A]/95">
        <div className="grid grid-cols-6 gap-0.5 px-1 py-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);
            const showBadge =
              item.href === '/notifikasi' && notificationsEnabled && unreadCount > 0;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-medium transition ${
                  active
                    ? 'bg-[#E5EFEA] font-semibold text-[#144738] dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'text-[#5C6B63] dark:text-[#98A8A0]'
                }`}
              >
                <div className="relative">
                  <Icon className="h-4 w-4" />
                  {showBadge && (
                    <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-bold text-white">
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
                    : 'border-[#E5E7DF] bg-white text-[#14201B] dark:border-[#253630] dark:bg-[#131D1A] dark:text-[#E8EFEA]';

            return (
              <div
                key={toast.id}
                className={`flex items-start justify-between gap-2.5 rounded-2xl border p-3.5 shadow-lg ${variantStyle}`}
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold">{toast.title}</p>
                  {toast.description && (
                    <p className="mt-0.5 text-[11px] opacity-85">{toast.description}</p>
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

