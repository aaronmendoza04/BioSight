'use client';

import React, { useState } from 'react';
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
  LogIn,
  Mail,
  MailCheck,
  MapPin,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { getAuthCallbackUrl } from '../../utils/authRedirect';
import { createAppSupabaseClient } from '../../utils/supabaseClient';
import useRedirectSignedIn from '../../hooks/useRedirectSignedIn';
import SocialAuthButtons from '../../components/SocialAuthButtons';

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Privacy Policy State
  const [agreeToPrivacy, setAgreeToPrivacy] = useState(false);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [awaitingVerification, setAwaitingVerification] = useState(false);

  // Resend state
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState('');
  const [resendFailed, setResendFailed] = useState(false);

  const [supabase] = useState(() => createAppSupabaseClient());

  // If the native OAuth exchange finishes after a WebView reload, the session
  // exists but this page is still on screen. Redirect as soon as it appears.
  useRedirectSignedIn(supabase);

  const handleSignup = async (event) => {
    event.preventDefault();

    // Sign up and email verification require the network. Keep this explicit
    // so the offline experience never blocks opening cached screens.
    if (!navigator.onLine) {
      setError('You are offline. Creating an account needs an internet connection.');
      return;
    }

    setLoading(true);
    setError('');
    setResendMessage('');

    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
        // Supabase sends the confirmation email via the SMTP configured in
        // the dashboard and brings the user back here after verification.
        emailRedirectTo: getAuthCallbackUrl(),
      },
    });

    if (signUpError) {
      setError(signUpError.message);
      setLoading(false);
      return;
    }

    setLoading(false);

    // If "Confirm email" is disabled in Supabase, a session is returned
    // immediately. Otherwise the user must verify first.
    if (data?.session) {
      setSuccess(true);
      setTimeout(() => router.push('/dashboard'), 1800);
    } else {
      setAwaitingVerification(true);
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
        : 'Verification email sent again. Check your inbox and spam folder.'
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
              Start your
              <br />
              field journey.
            </h1>
            <p className="mt-4 max-w-sm text-sm font-medium leading-relaxed text-emerald-100/90">
              Create a profile to scan wildlife, save discoveries, unlock lessons,
              and join a community protecting Mindoro.
            </p>

            <div className="mt-8 space-y-3">
              {[
                { icon: Camera, text: 'AI wildlife identification' },
                { icon: MapPin, text: 'Conservation sightings and maps' },
                { icon: MessageCircle, text: 'Community, classes, and badges' },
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
            <ShieldCheck size={13} /> Built for conservation explorers
          </div>
        </section>

        <section className="p-6 sm:p-8">
          <div className="mb-5 flex items-center justify-between">
            <Link
              href="/"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-emerald-200 bg-white/80 text-emerald-700 shadow-sm transition-all hover:scale-105 hover:bg-emerald-50 dark:border-emerald-500/20 dark:bg-slate-800 dark:text-emerald-300"
            >
              <ArrowLeft size={19} strokeWidth={2.5} />
            </Link>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[9px] font-black uppercase tracking-wider text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
              <Sparkles size={11} /> Student access
            </span>
          </div>

          <div className="lg:hidden">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-lime-500 text-white shadow-lg shadow-emerald-500/25">
              <Leaf size={28} strokeWidth={2} />
            </div>
            <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-800 dark:text-white">
              New Explorer
            </h1>
            <p className="mt-2 text-sm font-medium text-slate-500 dark:text-slate-400">
              Create your profile to start your journey.
            </p>
          </div>

          <div className="hidden lg:block">
            <h2 className="text-2xl font-black tracking-tight text-slate-800 dark:text-white">
              Create your explorer account
            </h2>
            <p className="mt-1 text-sm font-medium text-slate-500 dark:text-slate-400">
              Your Mindoro field station is a few details away.
            </p>
          </div>

          {error && (
            <div className="mt-5 flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-bold text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400">
              <AlertTriangle size={18} className="mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {awaitingVerification ? (
            <div className="mt-8 animate-in zoom-in duration-500 text-center">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[1.75rem] border border-emerald-200 bg-emerald-50 dark:border-emerald-500/20 dark:bg-emerald-500/10">
                <MailCheck size={38} className="text-emerald-500" strokeWidth={2.2} />
              </div>
              <h2 className="mt-5 text-xl font-black text-slate-800 dark:text-white">
                Verify your email
              </h2>
              <p className="mt-2 text-sm font-medium leading-relaxed text-slate-500 dark:text-slate-400">
                We sent a confirmation link to
                <br />
                <span className="font-bold text-slate-700 dark:text-slate-200">
                  {email}
                </span>
              </p>
              <p className="mt-3 text-xs font-medium leading-relaxed text-slate-400 dark:text-slate-500">
                Click the link in that email to activate your account. If you
                don&apos;t see it, check your spam folder.
              </p>

              {resendMessage && (
                <div
                  className={`mt-4 rounded-2xl border px-4 py-3 text-xs font-semibold ${
                    resendFailed
                      ? 'border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400'
                  }`}
                >
                  {resendMessage}
                </div>
              )}

              <div className="mt-6 space-y-3">
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resending}
                  className="flex w-full items-center justify-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 py-3.5 text-sm font-bold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-60 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400"
                >
                  {resending ? (
                    <>
                      <Loader2 size={17} className="animate-spin" /> Sending…
                    </>
                  ) : (
                    <>
                      <RefreshCw size={16} /> Resend verification email
                    </>
                  )}
                </button>

                <Link
                  href="/login"
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/30 transition-all hover:shadow-emerald-500/50"
                >
                  <LogIn size={16} /> Already verified? Log in
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    setAwaitingVerification(false);
                    setResendMessage('');
                  }}
                  className="text-xs font-semibold text-slate-400 transition hover:text-emerald-600 dark:text-slate-500"
                >
                  Use a different email address
                </button>
              </div>
            </div>
          ) : success ? (
            <div className="mt-8 animate-in zoom-in rounded-[2rem] border border-emerald-200 bg-emerald-50 p-8 text-center font-medium text-emerald-700 duration-500 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400">
              <CheckCircle2 size={48} className="mx-auto mb-4 text-emerald-500" />
              <h3 className="mb-2 text-lg font-black">Account Created!</h3>
              <p className="text-sm opacity-80">Welcome aboard. Taking you to your dashboard…</p>
            </div>
          ) : (
            <>
              <SocialAuthButtons
                supabase={supabase}
                onError={setError}
                mode="signup"
                className="mt-6"
              />

              <div className="my-5 flex items-center gap-3">
                <span className="h-px flex-1 bg-slate-100 dark:bg-slate-800" />
                <span className="text-[9px] font-black uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500">
                  or sign up with email
                </span>
                <span className="h-px flex-1 bg-slate-100 dark:bg-slate-800" />
              </div>

              <form onSubmit={handleSignup} className="space-y-3.5">
                <div className="space-y-1.5">
                  <label className="ml-1 text-[10px] font-black uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                    Display Name
                  </label>
                  <div className="relative">
                    <User
                      size={18}
                      className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="text"
                      value={fullName}
                      onChange={(event) => setFullName(event.target.value)}
                      className="w-full rounded-2xl border border-emerald-200 bg-slate-50 py-3 pl-12 pr-4 text-sm font-medium text-slate-800 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
                      placeholder="e.g. Tamaraw Ranger"
                      autoComplete="name"
                      required
                    />
                  </div>
                </div>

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
                      className="w-full rounded-2xl border border-emerald-200 bg-slate-50 py-3 pl-12 pr-4 text-sm font-medium text-slate-800 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
                      placeholder="explorer@biosight.com"
                      autoComplete="email"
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
                      className="w-full rounded-2xl border border-emerald-200 bg-slate-50 py-3 pl-12 pr-12 text-sm font-medium text-slate-800 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
                      placeholder="Minimum 6 characters"
                      autoComplete="new-password"
                      required
                      minLength={6}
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

                <div className="flex items-start gap-3 px-1 pt-1">
                  <input
                    type="checkbox"
                    id="privacy"
                    required
                    checked={agreeToPrivacy}
                    onChange={(event) => setAgreeToPrivacy(event.target.checked)}
                    className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 accent-emerald-600 focus:ring-emerald-500"
                  />
                  <label
                    htmlFor="privacy"
                    className="cursor-pointer text-[11px] font-medium leading-snug text-slate-500 dark:text-slate-400"
                  >
                    I agree to the{' '}
                    <Link
                      href="/privacy"
                      className="font-bold text-emerald-600 hover:underline dark:text-emerald-400"
                    >
                      Privacy Policy
                    </Link>{' '}
                    and consent to the collection of my data, including camera
                    and location access.
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={loading || !agreeToPrivacy}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 py-4 text-sm font-bold text-white shadow-lg shadow-emerald-500/20 transition-all hover:scale-[1.02] disabled:scale-100 disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <Loader2 size={18} className="animate-spin" /> Creating
                      Profile…
                    </>
                  ) : (
                    <>
                      Join the Team <ArrowRight size={18} strokeWidth={2.5} />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-5 border-t border-slate-100 pt-5 text-center dark:border-slate-800">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Already an explorer?{' '}
                  <Link href="/login" className="font-bold text-emerald-600 hover:underline dark:text-emerald-400">
                    Log in here
                  </Link>
                </p>
                <p className="mt-2 text-[10px] font-medium text-slate-400">
                  Teacher?{' '}
                  <Link href="/educator/signup" className="font-bold text-slate-500 hover:underline">
                    Educator sign up
                  </Link>
                </p>
                <p className="mt-2 text-[10px] font-medium text-slate-400">
                  No app yet?{' '}
                  <Link href="/download" className="font-bold text-emerald-600 hover:underline dark:text-emerald-400">
                    Download BioSight
                  </Link>
                </p>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
