'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import {
  Loader2, KeyRound, Lock, Eye, EyeOff, CheckCircle2, AlertTriangle,
  ArrowRight, LogIn, RefreshCw,
} from 'lucide-react';
import { getRoleHome } from '../../../utils/authRedirect';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [status, setStatus] = useState('verifying');
  const [message, setMessage] = useState('Checking your reset link…');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [home, setHome] = useState('/dashboard');
  const started = useRef(false);

  // Capture the recovery token before createBrowserClient consumes/removes it.
  const initialParams = useRef(
    new URLSearchParams(
      typeof window !== 'undefined' ? window.location.search : ''
    )
  );
  const resetEmail = initialParams.current.get('email') || '';
  const newResetHref = resetEmail
    ? `/forgot-password?email=${encodeURIComponent(resetEmail)}`
    : '/forgot-password';

  const [supabase] = useState(() =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    )
  );

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const params = initialParams.current;

    const waitForSession = async (timeoutMs = 5000) => {
      const startedAt = Date.now();
      while (Date.now() - startedAt < timeoutMs) {
        const { data } = await supabase.auth.getSession();
        if (data.session) return data.session;
        await new Promise((resolve) => setTimeout(resolve, 300));
      }
      return null;
    };

    const run = async () => {
      const errorDescription =
        params.get('error_description') || params.get('error');

      if (errorDescription) {
        setStatus('error');
        setMessage(
          errorDescription.replace(/\+/g, ' ') ||
            'This password reset link is invalid or has expired.'
        );
        return;
      }

      const tokenHash = params.get('token_hash');
      const code = params.get('code');

      try {
        let session = null;

        if (tokenHash) {
          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: 'recovery',
          });
          if (error) throw error;
          session = (await supabase.auth.getSession()).data.session;

          if (!session) {
            throw new Error(
              'Your reset link was valid, but we could not start a session. Please request a new reset link.'
            );
          }
        } else if (code) {
          session = await waitForSession();

          if (!session) {
            const { error } = await supabase.auth.exchangeCodeForSession(code);
            if (error) {
              throw new Error(
                'This reset link was opened in a different browser or device. Please request a new reset link from this browser.'
              );
            }
            session = (await supabase.auth.getSession()).data.session;
          }

          if (!session) {
            throw new Error(
              'We could not open a reset session. Please request a new reset link.'
            );
          }
        } else {
          // If someone is already signed in, let them change their password.
          session = (await supabase.auth.getSession()).data.session;

          if (!session) {
            throw new Error(
              'This reset link is missing its token. Please request a new reset link.'
            );
          }
        }

        setStatus('form');
      } catch (err) {
        console.error('Password reset error:', err);
        setStatus('error');
        setMessage(
          err?.message ||
            'We could not verify this reset link. Please request a new one.'
        );
      }
    };

    run();
  }, [supabase]);

  const handleUpdate = async (e) => {
    e.preventDefault();
    setFormError('');

    if (password.length < 6) {
      setFormError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }

    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      setSaving(false);
      setFormError(error.message);
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    const destination = getRoleHome(user);
    setHome(destination);
    setSaving(false);
    setMessage('Your password has been updated. Signing you in…');
    setStatus('success');

    window.setTimeout(() => router.replace(destination), 2200);
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-stone-50 px-5 py-12 font-sans selection:bg-emerald-500/30 dark:bg-slate-950">
      <div className="pointer-events-none absolute left-[-10%] top-[-10%] h-[50%] w-[50%] rounded-full bg-emerald-400/20 blur-[120px] dark:bg-emerald-500/10" />
      <div className="pointer-events-none absolute bottom-[-10%] right-[-10%] h-[50%] w-[50%] rounded-full bg-green-500/20 blur-[120px] dark:bg-lime-500/10" />

      <div className="relative z-10 w-full max-w-md rounded-[2.5rem] border border-white/60 bg-white/80 p-8 shadow-2xl shadow-slate-200/50 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-black/40">
        <div className="mx-auto mb-6 flex h-16 w-16 -rotate-3 items-center justify-center rounded-2xl bg-gradient-to-tr from-emerald-500 to-green-600 text-white shadow-lg shadow-emerald-500/30 transition-transform duration-500 hover:-rotate-6">
          <KeyRound size={28} strokeWidth={2} />
        </div>

        <div className="mb-8 text-center">
          <p className="mb-1 text-[10px] font-black uppercase tracking-[0.28em] text-emerald-600 dark:text-emerald-400">
            BioSight
          </p>
          <h2 className="text-2xl font-black tracking-tight text-slate-800 dark:text-white">
            {status === 'success'
              ? 'Password updated'
              : status === 'error'
                ? 'Reset link unavailable'
                : 'Choose a new password'}
          </h2>
          <p className="mt-2 text-sm font-medium text-slate-500 dark:text-slate-400">
            {status === 'verifying'
              ? 'Checking your reset link…'
              : status === 'form'
                ? 'Make it something you’ll remember.'
                : message}
          </p>
        </div>

        {status === 'verifying' && (
          <div className="flex flex-col items-center py-8">
            <div className="relative flex h-14 w-14 items-center justify-center">
              <span className="absolute h-14 w-14 animate-ping rounded-full bg-emerald-400/20" />
              <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-500/30">
                <Loader2 size={22} className="animate-spin" />
              </span>
            </div>
            <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-slate-400">
              Verifying link…
            </p>
          </div>
        )}

        {status === 'form' && (
          <form onSubmit={handleUpdate} className="space-y-4">
            {formError && (
              <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400">
                <AlertTriangle size={17} className="mt-0.5 shrink-0" />
                <p>{formError}</p>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="ml-1 block text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                New Password
              </label>
              <div className="group relative">
                <div className="pointer-events-none absolute inset-y-0 left-4 flex items-center">
                  <Lock size={18} className="text-slate-400 transition-colors group-focus-within:text-emerald-500" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  placeholder="At least 6 characters"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3.5 pl-11 pr-12 text-sm font-medium text-slate-800 outline-none transition-all placeholder-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/50 dark:border-slate-700 dark:bg-slate-800/50 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 p-1 text-slate-400 transition-colors hover:text-emerald-500"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} strokeWidth={2.5} /> : <Eye size={18} strokeWidth={2.5} />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="ml-1 block text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                Confirm New Password
              </label>
              <div className="group relative">
                <div className="pointer-events-none absolute inset-y-0 left-4 flex items-center">
                  <Lock size={18} className="text-slate-400 transition-colors group-focus-within:text-emerald-500" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  placeholder="Repeat your new password"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3.5 pl-11 pr-4 text-sm font-medium text-slate-800 outline-none transition-all placeholder-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/50 dark:border-slate-700 dark:bg-slate-800/50 dark:text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 py-4 text-sm font-bold text-white shadow-lg shadow-emerald-500/30 transition-all hover:scale-[1.02] hover:shadow-emerald-500/50 disabled:scale-100 disabled:opacity-50"
            >
              {saving ? (
                <>
                  <Loader2 size={17} className="animate-spin" /> Updating password…
                </>
              ) : (
                <>
                  Update password <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>
        )}

        {status === 'success' && (
          <div className="text-center animate-in zoom-in duration-500">
            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:ring-emerald-500/30">
              <CheckCircle2 size={38} className="text-emerald-500" strokeWidth={2.2} />
            </div>
            <p className="text-sm font-medium leading-relaxed text-slate-500 dark:text-slate-400">
              {message}
            </p>

            <div className="mt-6 space-y-3">
              <button
                type="button"
                onClick={() => router.replace(home)}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/30 transition-all hover:shadow-emerald-500/50"
              >
                Continue to BioSight <ArrowRight size={17} />
              </button>
            </div>

            <p className="mt-4 text-xs font-medium leading-relaxed text-slate-400 dark:text-slate-500">
              Using the Android app? Return to BioSight and sign in with your new password.
            </p>
          </div>
        )}

        {status === 'error' && (
          <div className="text-center">
            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-rose-50 ring-1 ring-rose-200 dark:bg-rose-500/10 dark:ring-rose-500/30">
              <AlertTriangle size={36} className="text-rose-500" strokeWidth={2.2} />
            </div>

            <div className="space-y-3">
              <Link
                href={newResetHref}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/30 transition-all hover:shadow-emerald-500/50"
              >
                <RefreshCw size={16} /> Request a new reset link
              </Link>
              <Link
                href="/login"
                className="flex w-full items-center justify-center gap-2 rounded-full border border-slate-200 bg-white py-3.5 text-sm font-bold text-slate-600 transition hover:border-emerald-200 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                <LogIn size={16} /> Back to sign in
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
