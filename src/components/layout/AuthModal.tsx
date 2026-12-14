'use client';

import { FormEvent, useState } from 'react';
import { Loader2, Lock, X } from 'lucide-react';
import { useSmartHouse } from '@/context/SmartHouseContext';

export function AuthModal() {
  const { authModalOpen, setAuthModalOpen, signIn } = useSmartHouse();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!authModalOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    const { error } = await signIn(email.trim(), password);
    setSubmitting(false);
    if (error) {
      setErrorMsg(error);
    } else {
      setPassword('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E4E6DE] bg-white shadow-2xl dark:border-[#22332D] dark:bg-[#121C19]">
        <div className="bg-[#123F32] px-6 py-5 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10">
                <Lock className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-bold">Masuk ke Smart House 1</h2>
                <p className="text-xs text-emerald-100/80">
                  Autentikasi Supabase untuk akses data dan kontrol
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAuthModalOpen(false)}
              aria-label="Tutup modal masuk"
              className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {errorMsg && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          <div>
            <label
              htmlFor="sh-email"
              className="mb-1.5 block text-xs font-semibold text-[#121D18] dark:text-[#E7EEE9]"
            >
              Email Akun
            </label>
            <input
              id="sh-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@smarthouse.id"
              className="w-full rounded-xl border border-[#E4E6DE] bg-[#F6F6F2] px-3.5 py-2.5 text-sm text-[#121D18] outline-none transition focus:border-[#144738] focus:bg-white dark:border-[#22332D] dark:bg-[#192622] dark:text-[#E7EEE9] dark:focus:border-emerald-500"
            />
          </div>

          <div>
            <label
              htmlFor="sh-password"
              className="mb-1.5 block text-xs font-semibold text-[#121D18] dark:text-[#E7EEE9]"
            >
              Kata Sandi
            </label>
            <input
              id="sh-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-[#E4E6DE] bg-[#F6F6F2] px-3.5 py-2.5 text-sm text-[#121D18] outline-none transition focus:border-[#144738] focus:bg-white dark:border-[#22332D] dark:bg-[#192622] dark:text-[#E7EEE9] dark:focus:border-emerald-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setAuthModalOpen(false)}
              className="rounded-xl border border-[#E4E6DE] px-4 py-2 text-xs font-semibold text-[#55635C] transition hover:bg-[#F2F3ED] dark:border-[#22332D] dark:text-[#98A8A0] dark:hover:bg-[#192622]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#144738] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#1B5C49] disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Masuk
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

