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
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E5E7DF] bg-white shadow-2xl dark:border-[#253630] dark:bg-[#131D1A]">
        <div className="bg-gradient-to-r from-[#144738] to-[#1E6C56] px-6 py-5 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                <Lock className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-bold">Masuk ke Smart House 1</h2>
                <p className="text-xs text-emerald-100/85">
                  Autentikasi Supabase untuk akses data & kontrol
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
              className="mb-1.5 block text-xs font-semibold text-[#14201B] dark:text-[#E8EFEA]"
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
              className="w-full rounded-xl border border-[#E5E7DF] bg-[#F7F7F3] px-3.5 py-2.5 text-sm text-[#14201B] outline-none transition focus:border-[#144738] focus:bg-white dark:border-[#253630] dark:bg-[#1B2925] dark:text-[#E8EFEA] dark:focus:border-emerald-500"
            />
          </div>

          <div>
            <label
              htmlFor="sh-password"
              className="mb-1.5 block text-xs font-semibold text-[#14201B] dark:text-[#E8EFEA]"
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
              className="w-full rounded-xl border border-[#E5E7DF] bg-[#F7F7F3] px-3.5 py-2.5 text-sm text-[#14201B] outline-none transition focus:border-[#144738] focus:bg-white dark:border-[#253630] dark:bg-[#1B2925] dark:text-[#E8EFEA] dark:focus:border-emerald-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setAuthModalOpen(false)}
              className="rounded-xl border border-[#E5E7DF] px-4 py-2.5 text-sm font-medium text-[#5C6B63] transition hover:bg-[#F3F4EE] dark:border-[#253630] dark:text-[#98A8A0] dark:hover:bg-[#1B2925]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#144738] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1B5C49] disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Masuk
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

