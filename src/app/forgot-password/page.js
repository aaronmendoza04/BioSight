'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { createBrowserClient } from '@supabase/ssr';
import {
  ArrowLeft, Mail, KeyRound, Loader2, MailCheck, AlertTriangle,
  RefreshCw, LogIn, ArrowRight,
} from 'lucide-react';
import { getPasswordResetUrl } from '../../utils/authRedirect';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [backHref, setBackHref] = useState('/login');
  const [backLabel, setBackLabel] = useState('Back to sign in');

  const [supabase] = useState(() =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    )
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const role = params.get('role');
    const prefillEmail = params.get('email');

    if (prefillEmail) setEmail(prefillEmail);

    if (role === 'educator') {
      setBackHref('/educator/login');
      setBackLabel('Back to educator sign in');
    } else if (role === 'admin') {
      setBackHref('/admin/login');
      setBackLabel('Back to admin sign in');
    }
  }, []);

  const sendReset = async () => {
    if (!email) return;
    setLoading(true);
    setError('');

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      email,
      { redirectTo: getPasswordResetUrl() }
    );

    setLoading(false);

    if (resetError) {
      setError(resetError.message);
      return;
    }

    setSent(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await sendReset();
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-x-hidden bg-stone-50 px-5 py-12 font-sans selection:bg-emerald-500/30 dark:bg-slate-950">
      <div className="pointer-events-none absolute right-[-10%] top-[-10%] h-[50%] w-[50%] rounded-full bg-green-500/20 blur-[120px] dark:bg-lime-500/10" />
      <div className="pointer-events-none absolute bottom-[-10%] left-[-10%] h-[50%] w-[50%] rounded-full bg-emerald-400/20 blur-[120px] dark:bg-emerald-500/10" />

      <div className="absolute left-6 top-6 z-20">
        <Link href={backHref}>
          <button className="flex h-11 w-11 items-center justify-center rounded-full border border-white/40 bg-white/60 text-slate-600 shadow-sm backdrop-blur-md transition-all hover:scale-105 dark:border-slate-700/50 dark:bg-slate-800/60 dark:text-slate-300">
            <ArrowLeft strokeWidth={2.5} size={20} />
          </button>
        </Link>
      </div>

      <div className="relative z-10 w-full max-w-md rounded-[2.5rem] border border-white/60 bg-white/80 p-8 shadow-2xl shadow-slate-200/50 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-black/40">
        <div className="mx-auto mb-6 flex h-16 w-16 rotate-3 items-center justify-center rounded-2xl bg-gradient-to-tr from-emerald-500 to-green-600 text-white shadow-lg shadow-emerald-500/30 transition-transform duration-500 hover:rotate-6">
          <KeyRound size={28} strokeWidth={2} />
        </div>

        <div className="mb-8 text-center">
          <h2 className="text-2xl font-black tracking-tight text-slate-800 dark:text-white">
            {sent ? 'Check your email' : 'Forgot password?'}
          </h2>
          <p className="mt-2 text-sm font-medium text-slate-500 dark:text-slate-400">
            {sent
              ? 'Your reset link is on its way.'
              : 'Enter your account email and we’ll send you a secure reset link.'}
          </p>
        </div>

        {error && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {sent ? (
          <div className="text-center animate-in zoom-in duration-500">
            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:ring-emerald-500/30">
              <MailCheck size={38} className="text-emerald-500" strokeWidth={2.2} />
            </div>

            <p className="text-sm font-medium leading-relaxed text-slate-500 dark:text-slate-400">
              We sent a password reset link to
              <br />
              <span className="font-bold text-slate-700 dark:text-slate-200">{email}</span>
            </p>
            <p className="mt-3 text-xs font-medium leading-relaxed text-slate-400 dark:text-slate-500">
              Check your inbox and spam folder. The link can only be used once.
            </p>

            <div className="mt-6 space-y-3">
              <button
                type="button"
                onClick={sendReset}
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 py-3.5 text-sm font-bold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-60 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400"
              >
                {loading ? (
                  <>
                    <Loader2 size={17} className="animate-spin" /> Sending…
                  </>
                ) : (
                  <>
                    <RefreshCw size={16} /> Resend reset link
                  </>
                )}
              </button>

              <Link
                href={backHref}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/30 transition-all hover:shadow-emerald-500/50"
              >
                <LogIn size={16} /> {backLabel}
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <label className="ml-1 block text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                Email Address
              </label>
              <div className="group relative">
                <div className="pointer-events-none absolute inset-y-0 left-4 flex items-center">
                  <Mail size={18} className="text-slate-400 transition-colors group-focus-within:text-emerald-500" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3.5 pl-11 pr-4 text-sm font-medium text-slate-800 outline-none transition-all placeholder-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/50 dark:border-slate-700 dark:bg-slate-800/50 dark:text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 py-4 text-sm font-bold text-white shadow-lg shadow-emerald-500/30 transition-all hover:scale-[1.02] hover:shadow-emerald-500/50 disabled:scale-100 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={17} className="animate-spin" /> Sending…
                </>
              ) : (
                <>
                  Send reset link <ArrowRight size={17} />
                </>
              )}
            </button>

            <Link
              href={backHref}
              className="block text-center text-xs font-bold text-slate-400 transition hover:text-emerald-600 dark:text-slate-500 dark:hover:text-emerald-400"
            >
              {backLabel}
            </Link>
          </form>
        )}

        <p className="mt-6 border-t border-slate-100 pt-5 text-center text-xs font-medium leading-relaxed text-slate-400 dark:border-slate-800 dark:text-slate-500">
          Remembered it?{' '}
          <Link href={backHref} className="font-bold text-emerald-600 hover:underline dark:text-emerald-400">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
