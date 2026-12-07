'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createBrowserClient } from '@supabase/ssr';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Lock,
  Mail,
  MailCheck,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { getAuthCallbackUrl } from '../../../utils/authRedirect';

export default function EducatorLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState('');
  const [resendFailed, setResendFailed] = useState(false);
  const router = useRouter();

  const [supabase] = useState(() =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    )
  );

  const handleLogin = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setResendMessage('');
    setNeedsVerification(false);

    const { error: loginError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (loginError) {
      const unconfirmed = /email not confirmed|not confirmed/i.test(
        loginError.message || ''
      );

      if (unconfirmed) {
        setNeedsVerification(true);
        setError(
          'Your email has not been verified yet. Check your inbox, or resend the verification email below.'
        );
      } else {
        setError(loginError.message);
      }

      setLoading(false);
    } else {
      router.push('/educator');
    }
  };

  const handleResend = async () => {
    if (!email) return;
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
      <div className="pointer-events-none absolute bottom-[-15%] left-[-10%] h-[50%] w-[50%] rounded-full bg-teal-500/15 blur-[120px] dark:bg-teal-500/10" />

      <div className="relative z-10 grid w-full max-w-5xl overflow-hidden rounded-[2.5rem] border border-white/80 bg-white/80 shadow-2xl shadow-slate-300/40 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-black/30 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative hidden overflow-hidden bg-gradient-to-br from-emerald-950 via-emerald-800 to-green-600 p-9 text-white lg:flex lg:flex-col lg:justify-between">
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-lime-300/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 left-1/4 h-56 w-56 rounded-full bg-emerald-300/15 blur-3xl" />
          <div className="absolute -bottom-10 right-4 opacity-10">
            <GraduationCap size={240} strokeWidth={0.8} />
          </div>

          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/20 bg-white/10 shadow-lg backdrop-blur-md">
                <GraduationCap size={29} strokeWidth={2} />
              </div>
              <div>
                <p className="text-[9px] font-black uppercase tracking-[0.2em] text-emerald-200/80">
                  BioSight
                </p>
                <p className="text-lg font-black tracking-tight">Educator Portal</p>
              </div>
            </div>

            <h1 className="mt-12 text-4xl font-black leading-[1.02] tracking-tight">
              Teach conservation
              <br />
              where it happens.
            </h1>
            <p className="mt-4 max-w-sm text-sm font-medium leading-relaxed text-emerald-100/90">
              Bring field discoveries, BioBot lessons, class curriculum, and a
              private group chat into one classroom experience.
            </p>

            <div className="mt-8 space-y-3">
              {[
                { icon: Users, text: 'Class rosters and student progress' },
                { icon: MessageCircle, text: 'Automatic class group chat' },
                { icon: BookOpen, text: 'Modules, files, and AI quizzes' },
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
            <ShieldCheck size={13} /> Verified educator access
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
              <Sparkles size={11} /> Teacher portal
            </span>
          </div>

          <div className="lg:hidden">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-green-600 text-white shadow-lg shadow-emerald-500/25">
              <GraduationCap size={28} strokeWidth={2} />
            </div>
            <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-800 dark:text-white">
              Educator Portal
            </h1>
            <p className="mt-2 text-sm font-medium text-slate-500 dark:text-slate-400">
              Sign in to manage your classes, curricula, and group chats.
            </p>
          </div>

          <div className="hidden lg:block">
            <h2 className="text-2xl font-black tracking-tight text-slate-800 dark:text-white">
              Welcome back
            </h2>
            <p className="mt-1 text-sm font-medium text-slate-500 dark:text-slate-400">
              Sign in to your classroom command center.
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
                <MailCheck
                  size={18}
                  className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400"
                />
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

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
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
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3.5 pl-12 pr-4 font-medium text-slate-800 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
                  placeholder="teacher@school.edu"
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
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3.5 pl-12 pr-12 font-medium text-slate-800 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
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
                href="/forgot-password?role=educator"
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
                  Sign In to Portal <ArrowRight size={18} strokeWidth={2.5} />
                </>
              )}
            </button>
          </form>

          <div className="mt-7 border-t border-slate-100 pt-5 text-center dark:border-slate-800">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Not a registered educator?{' '}
              <Link
                href="/educator/signup"
                className="font-bold text-emerald-600 hover:underline dark:text-emerald-400"
              >
                Create an account
              </Link>
            </p>
            <p className="mt-2 text-[10px] font-medium text-slate-400">
              Looking for the student app?{' '}
              <Link href="/login" className="font-bold text-slate-500 hover:underline">
                Student sign in
              </Link>
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
