'use client';

import { AlertTriangle, Database, Lock, RefreshCw, ShieldAlert } from 'lucide-react';
import { useSmartHouse } from '@/context/SmartHouseContext';

interface EmptyOrRlsStateProps {
  title: string;
  description: string;
  error?: string | null;
  onRetry?: () => void;
  compact?: boolean;
}

export function EmptyOrRlsState({
  title,
  description,
  error,
  onRetry,
  compact = false,
}: EmptyOrRlsStateProps) {
  const { user, isHouseMember, setAuthModalOpen, refreshAll, isRefreshing } =
    useSmartHouse();

  const handleRetry = onRetry ?? refreshAll;

  if (error) {
    return (
      <div
        className={`rounded-2xl border border-red-200 bg-red-50/70 text-red-900 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200 ${
          compact ? 'p-4' : 'p-6 sm:p-8'
        }`}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600 dark:bg-red-900/60 dark:text-red-300">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold">Gagal Memuat Data</h3>
              <p className="mt-1 text-xs leading-relaxed text-red-800/90 dark:text-red-200/80">
                {error}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRetry}
            disabled={isRefreshing}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-red-300 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-60 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            Coba Lagi
          </button>
        </div>
      </div>
    );
  }

  // Case 1: Not signed in & table returned empty (likely Supabase RLS active)
  if (!user) {
    return (
      <div
        className={`rounded-2xl border border-[#E5E7DF] bg-white text-center shadow-xs dark:border-[#253630] dark:bg-[#131D1A] ${
          compact ? 'p-5' : 'p-8 sm:p-10'
        }`}
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-[#144738] dark:bg-emerald-950/60 dark:text-emerald-300">
          <Lock className="h-6 w-6" />
        </div>
        <h3 className="mt-3 text-base font-semibold text-[#14201B] dark:text-[#E8EFEA]">
          {title}
        </h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-[#5C6B63] dark:text-[#98A8A0]">
          {description} Data tidak ditampilkan atau dilindungi oleh kebijakan keamanan
          baris (RLS) Supabase sebelum Anda masuk.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#144738] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1B5C49]"
          >
            <Lock className="h-4 w-4" />
            Masuk Akun Supabase
          </button>
          <button
            type="button"
            onClick={handleRetry}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7DF] bg-[#F7F7F3] px-4 py-2.5 text-sm font-medium text-[#14201B] transition hover:bg-[#ECEEE6] disabled:opacity-60 dark:border-[#253630] dark:bg-[#1B2925] dark:text-[#E8EFEA]"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            Muat Ulang
          </button>
        </div>
      </div>
    );
  }

  // Case 2: Signed in, but not in house_members
  if (isHouseMember === false) {
    return (
      <div
        className={`rounded-2xl border border-amber-200 bg-amber-50/70 text-center dark:border-amber-900/60 dark:bg-amber-950/25 ${
          compact ? 'p-5' : 'p-8'
        }`}
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h3 className="mt-3 text-base font-semibold text-amber-950 dark:text-amber-200">
          Akses Anggota Rumah Belum Terdaftar
        </h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-amber-900/80 dark:text-amber-200/80">
          Akun Anda sudah masuk, namun belum terdaftar pada tabel{' '}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs dark:bg-amber-900/60">
            house_members
          </code>
          . Hubungi admin kelompok untuk menambahkan akses rumah.
        </p>
      </div>
    );
  }

  // Case 3: Genuinely empty data
  return (
    <div
      className={`rounded-2xl border border-[#E5E7DF] bg-white text-center shadow-xs dark:border-[#253630] dark:bg-[#131D1A] ${
        compact ? 'p-5' : 'p-8 sm:p-10'
      }`}
    >
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F3F4EE] text-[#5C6B63] dark:bg-[#1B2925] dark:text-[#98A8A0]">
        <Database className="h-6 w-6" />
      </div>
      <h3 className="mt-3 text-base font-semibold text-[#14201B] dark:text-[#E8EFEA]">
        {title}
      </h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-[#5C6B63] dark:text-[#98A8A0]">
        {description}
      </p>
      <div className="mt-4">
        <button
          type="button"
          onClick={handleRetry}
          disabled={isRefreshing}
          className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7DF] bg-[#F7F7F3] px-4 py-2 text-xs font-semibold text-[#14201B] transition hover:bg-[#ECEEE6] disabled:opacity-60 dark:border-[#253630] dark:bg-[#1B2925] dark:text-[#E8EFEA]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          Muat Ulang Data
        </button>
      </div>
    </div>
  );
}

