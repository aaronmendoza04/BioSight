'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  Leaf,
  Loader2,
  Lock,
  Mail,
  MailCheck,
  MapPin,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { getAuthCallbackUrl } from '../../utils/authRedirect';
import { OAUTH_ERROR_KEY } from '../../utils/oauth';
import { createAppSupabaseClient } from '../../utils/supabaseClient';
import useRedirectSignedIn from '../../hooks/useRedirectSignedIn';
import SocialAuthButtons from '../../components/SocialAuthButtons';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState('');
  const [resendFailed, setResendFailed] = useState(false);

  // Keep one stable client so the connection is never destroyed on re-render.
  const [supabase] = useState(() => createAppSupabaseClient());

  // If the native OAuth exchange finishes after a WebView reload, the session
  // exists but this page is still on screen. Redirect as soon as it appears.
  useRedirectSignedIn(supabase);

  useEffect(() => {
    // NativeOAuthBridge stores a friendly message here if the social flow
    // fails after returning from the system browser.
    let errorTimer = null;

    try {
      const storedError = sessionStorage.getItem(OAUTH_ERROR_KEY);
      if (storedError) {
        sessionStorage.removeItem(OAUTH_ERROR_KEY);
        // Defer the state update so the initial paint is not interrupted.
        errorTimer = window.setTimeout(() => setError(storedError), 0);
      }
    } catch {
      // Session storage can be unavailable in some WebView states.
    }

    return () => {
      if (errorTimer) window.clearTimeout(errorTimer);
    };
  }, []);

  const handleLogin = async (event) => {
    event.preventDefault();

    // Auth actions always need the network. Keep this explicit and harmless
    // offline: the rest of the app can still open cached screens.
    if (!navigator.onLine) {
      setError('You are offline. Sign in needs an internet connection; cached screens are still available.');
      return;
    }

    setLoading(true);
    setError('');
    setResendMessage('');
    setNeedsVerification(false);

    const { error: loginError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (loginError) {
      const unconfirmed = /email not confirmed|not confirmed/i.test(loginError.message || '');
      if (unconfirmed) {
        setNeedsVerification(true);
        setError('Your email has not been verified yet. Check your inbox, or resend the verification email below.');
      } else {
        setError(loginError.message);
      }
      setLoading(false);
    } else {
      router.refresh();
      router.push('/dashboard');
    }
  };

  const handleResend = async () => {
    if (!email) return;

    if (!navigator.onLine) {
      setResendFailed(true);
      setResendMessage('You are offline. Resending a verification email needs an internet connection.');
      return;
    }

    setResending(true);
    setResendMessage('');

    const { error: resendError } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: getAuthCallbackUrl() },
    });

    setResending(false);
    setResendFailed(Boolean(resendError));
    setResendMessage(
      resendError
        ? resendError.message
        : 'Verification email sent. Check your inbox and spam folder.'
    );
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-stone-50 px-4 py-10 font-sans text-slate-800 selection:bg-emerald-500/30 dark:bg-slate-950 dark:text-white sm:px-6">
      <div className="pointer-events-none absolute right-[-10%] top-[-10%] h-[50%] w-[50%] rounded-full bg-emerald-400/20 blur-[120px] dark:bg-emerald-500/10" />
      <div className="pointer-events-none absolute bottom-[-15%] left-[-10%] h-[50%] w-[50%] rounded-full bg-lime-500/15 blur-[120px] dark:bg-lime-500/10" />

      <div className="relative z-10 grid w-full max-w-5xl overflow-hidden rounded-[2.5rem] border border-white/80 bg-white/80 shadow-2xl shadow-slate-300/40 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-black/30 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative hidden overflow-hidden bg-gradient-to-br from-emerald-950 via-emerald-900 to-lime-500 p-9 text-white lg:flex lg:flex-col lg:justify-between">
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-lime-300/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 left-1/4 h-56 w-56 rounded-full bg-emerald-300/15 blur-3xl" />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-lime-200/70 to-transparent" />
          <div className="biosight-splash-scan pointer-events-none absolute inset-x-0 h-32 bg-gradient-to-b from-transparent via-lime-100/10 to-transparent" />

          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <div className="relative flex h-14 w-14 items-center justify-center">
                <span className="absolute inset-0 animate-ping rounded-full bg-lime-300/20 [animation-duration:1.8s]" />
                <span className="absolute inset-1 rounded-2xl border border-white/15 bg-white/10 backdrop-blur-md" />
                <img
                  src="/icon-512x512_512x512.png"
                  alt="BioSight icon"
                  width={64}
                  height={64}
                  className="relative h-9 w-9 rounded-xl object-contain"
                  draggable="false"
                />
              </div>
              <div>
                <p className="text-[9px] font-black uppercase tracking-[0.2em] text-emerald-200/80">
                  BioSight
                </p>
                <p className="text-lg font-black tracking-tight">Student Explorer</p>
              </div>
            </div>

            <h1 className="mt-12 text-4xl font-black leading-[1.02] tracking-tight">
              Explore Mindoro
              <br />
              in full color.
            </h1>
            <p className="mt-4 max-w-sm text-sm font-medium leading-relaxed text-emerald-100/90">
              Scan wildlife, chart conservation sightings, learn with BioBot, and
              share discoveries with your community.
            </p>

            <div className="mt-8 space-y-3">
              {[
                { icon: Camera, text: 'AI wildlife scanning and sightings' },
                { icon: MapPin, text: 'Conservation maps and offline vault' },
                { icon: MessageCircle, text: 'Community posts, lessons, and badges' },
              ].map((item) => (
                <div
                  key={item.text}
                  className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-3.5 py-3 backdrop-blur-md"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/15">
                    <item.icon size={16} strokeWidth={2.3} />
                  </span>
                  <span className="text-xs font-semibold text-emerald-50">
                    {item.text}
                  </span>
                  <CheckCircle2 size={14} className="ml-auto text-lime-300" />
                </div>
              ))}
            </div>
          </div>

          <div className="relative z-10 mt-8 flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.16em] text-emerald-200/80">
            <ShieldCheck size={13} /> Offline-ready explorer access
          </div>
        </section>

        <section className="p-6 sm:p-9">
          <div className="mb-6 flex items-center justify-between lg:mb-8">
            <Link
              href="/"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-emerald-200 bg-white/80 text-emerald-700 shadow-sm transition-all hover:scale-105 hover:bg-emerald-50 dark:border-emerald-500/20 dark:bg-slate-800 dark:text-emerald-300"
            >
              <ArrowLeft size={19} strokeWidth={2.5} />
            </Link>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[9px] font-black uppercase tracking-wider text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
              <Sparkles size={11} /> Student portal
            </span>
          </div>

          <div className="lg:hidden">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-lime-500 text-white shadow-lg shadow-emerald-500/25">
              <Leaf size={28} strokeWidth={2} />
            </div>
            <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-800 dark:text-white">
              Student Explorer
            </h1>
            <p className="mt-2 text-sm font-medium text-slate-500 dark:text-slate-400">
              Sign in to scan wildlife, learn, and explore Mindoro.
            </p>
          </div>

          <div className="hidden lg:block">
            <h2 className="text-2xl font-black tracking-tight text-slate-800 dark:text-white">
              Welcome back
            </h2>
            <p className="mt-1 text-sm font-medium text-slate-500 dark:text-slate-400">
              Ready to explore Mindoro&apos;s biodiversity?
            </p>
          </div>

          {error && (
            <div className="mt-5 flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-bold text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400">
              <AlertTriangle size={18} className="mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {needsVerification && (
            <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-500/30 dark:bg-amber-500/10">
              <div className="flex items-start gap-3">
                <MailCheck size={18} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-amber-800 dark:text-amber-300">
                    Verify your email first
                  </p>
                  <p className="mt-1 text-xs font-medium leading-relaxed text-amber-700/80 dark:text-amber-400/80">
                    We can send a fresh confirmation link to{' '}
                    <span className="font-bold">{email}</span>.
                  </p>

                  {resendMessage && (
                    <p
                      className={`mt-2 text-xs font-semibold ${
                        resendFailed
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {resendMessage}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={resending}
                    className="mt-3 inline-flex items-center gap-2 rounded-full bg-amber-500 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-amber-600 disabled:opacity-60"
                  >
                    {resending ? (
                      <>
                        <Loader2 size={14} className="animate-spin" /> Sending…
                      </>
                    ) : (
                      <>
                        <RefreshCw size={14} /> Resend verification email
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          <SocialAuthButtons
            supabase={supabase}
            onError={setError}
            className="mt-6"
          />

          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-slate-100 dark:bg-slate-800" />
            <span className="text-[9px] font-black uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500">
              or use your email
            </span>
            <span className="h-px flex-1 bg-slate-100 dark:bg-slate-800" />
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="ml-1 text-[10px] font-black uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                Email Address
              </label>
              <div className="relative">
                <Mail
                  size={18}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  className="w-full rounded-2xl border border-emerald-200 bg-slate-50 py-3.5 pl-12 pr-4 font-medium text-slate-800 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
                  placeholder="explorer@biosight.com"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="ml-1 text-[10px] font-black uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                Password
              </label>
              <div className="relative">
                <Lock
                  size={18}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  className="w-full rounded-2xl border border-emerald-200 bg-slate-50 py-3.5 pl-12 pr-12 font-medium text-slate-800 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-500/10"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <Link
                href="/forgot-password"
                className="text-xs font-bold text-emerald-600 transition hover:underline dark:text-emerald-400"
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 py-4 text-sm font-bold text-white shadow-lg shadow-emerald-500/20 transition-all hover:scale-[1.02] disabled:scale-100 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" /> Authenticating...
                </>
              ) : (
                <>
                  Explore Now <ArrowRight size={18} strokeWidth={2.5} />
                </>
              )}
            </button>
          </form>

          <div className="mt-7 border-t border-slate-100 pt-5 text-center dark:border-slate-800">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              New explorer?{' '}
              <Link href="/signup" className="font-bold text-emerald-600 hover:underline dark:text-emerald-400">
                Join the team
              </Link>
            </p>
            <p className="mt-2 text-[10px] font-medium text-slate-400">
              Teacher?{' '}
              <Link href="/educator/login" className="font-bold text-slate-500 hover:underline">
                Educator sign in
              </Link>
            </p>
            <p className="mt-2 text-[10px] font-medium text-slate-400">
              No app yet?{' '}
              <Link href="/download" className="font-bold text-emerald-600 hover:underline dark:text-emerald-400">
                Download BioSight
              </Link>
            </p>
            <div className="mt-4 flex items-center justify-center gap-2 text-[9px] font-bold uppercase tracking-[0.16em] text-emerald-600/80 dark:text-emerald-400/80">
              <Users size={12} /> Community powered explorer access
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
