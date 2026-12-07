'use client';

import React, { useEffect, useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import { useRouter } from 'next/navigation';
import {
  Shield, ShieldAlert, Lock, Mail, ArrowRight, AlertCircle, Loader2, Eye,
  EyeOff, Leaf, Fingerprint, Sparkles, ShieldCheck, Globe2, RefreshCw,
  MailCheck, CheckCircle2,
} from 'lucide-react';
import { getAuthCallbackUrl } from '../../../utils/authRedirect';

export default function AdminLogin() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [accessIssue, setAccessIssue] = useState(null);
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState('');
  const [resendFailed, setResendFailed] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false); // Toggle between Login/Signup
  const [showPassword, setShowPassword] = useState(false);

  // Form States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [secretCode, setSecretCode] = useState(''); // Extra security for Admin Signup

  const [supabase] = useState(() =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    )
  );

  // The proxy sends signed-in accounts without an admin role here. Explain
  // why they were bounced instead of leaving them on a silent redirect.
  useEffect(() => {
    try {
      const reason = new URLSearchParams(window.location.search).get('reason');
      if (reason === 'not-admin') setAccessIssue('not-admin');
    } catch {
      // URL parsing is unavailable only in exotic WebView states.
    }
  }, []);

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);
    setNeedsVerification(false);
    setAccessIssue(null);
    setResendMessage('');

    try {
      if (isSignUp) {
        // --- ADMIN SIGN UP LOGIC ---

        // 1. Verify Secret Code (Security Theater for Defense)
        if (secretCode !== 'CAPSTONE2026') {
          throw new Error('Invalid Admin Secret Code. Access Denied.');
        }

        // 2. Create User with 'admin' role metadata
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: 'Admin User',
              role: 'admin', // IMPORTANT: This allows them past the middleware!
            },
            emailRedirectTo: getAuthCallbackUrl(),
          },
        });

        if (signUpError) throw signUpError;

        // If email confirmation is disabled, Supabase returns a session.
        if (data?.session) {
          const { data: { user: newUser } } = await supabase.auth.getUser();

          if (newUser?.app_metadata?.role !== 'admin') {
            await supabase.auth.signOut();
            setAccessIssue('not-admin');
            throw new Error(
              'The account was created, but the administrator role was not applied.'
            );
          }

          router.refresh();
          router.replace('/admin');
        } else {
          setIsSignUp(false);
          setSecretCode('');
          setNotice(
            `Admin account created. We sent a confirmation link to ${email}. Confirm it, then sign in below.`
          );
        }
      } else {
        // --- ADMIN LOGIN LOGIC ---

        const { error: loginError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (loginError) {
          if (/email not confirmed|not confirmed/i.test(loginError.message || '')) {
            setNeedsVerification(true);
            throw new Error(
              'Your email has not been verified yet. Check your inbox, or resend the verification link below.'
            );
          }
          throw loginError;
        }

        // Signing in is not enough: the account must actually carry the admin
        // role in app_metadata. Without this check a normal explorer lands on
        // /admin, gets bounced to the student dashboard, and never learns why.
        const { data: { user: signedInUser }, error: profileError } =
          await supabase.auth.getUser();

        if (profileError) throw profileError;

        if (signedInUser?.app_metadata?.role !== 'admin') {
          await supabase.auth.signOut();
          setAccessIssue('not-admin');
          throw new Error(
            'This account signed in, but it does not have administrator access.'
          );
        }

        // 3. Success! Redirect to the admin console
        router.refresh(); // Update the router cache to know we are logged in
        router.replace('/admin');
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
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
    <div className="relative flex min-h-screen items-stretch overflow-hidden bg-slate-950">
      {/* Ambient background */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 top-0 h-[28rem] w-[28rem] rounded-full bg-emerald-500/15 blur-3xl" />
        <div className="absolute -bottom-32 right-0 h-[30rem] w-[30rem] rounded-full bg-lime-400/10 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
      </div>

      {/* Brand / story panel */}
      <section className="relative z-10 hidden flex-1 flex-col justify-between overflow-hidden bg-gradient-to-br from-emerald-800 via-emerald-900 to-green-950 p-12 lg:flex xl:p-16">
        <div className="pointer-events-none absolute -right-20 top-16 h-72 w-72 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-10 top-24 h-52 w-52 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute bottom-10 left-10 h-40 w-40 rounded-full bg-lime-300/10 blur-2xl" />

        <div className="relative">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-lime-300 to-emerald-400 text-emerald-950 shadow-lg shadow-emerald-500/30">
              <Leaf size={26} strokeWidth={2.6} />
            </div>
            <div>
              <p className="text-xl font-black tracking-tight text-white">BioSight</p>
              <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-emerald-300/80">
                Admin Console
              </p>
            </div>
          </div>

          <h1 className="mt-14 max-w-md text-4xl font-black leading-[1.1] tracking-tight text-white xl:text-5xl">
            Protecting Mindoro,
            <span className="block bg-gradient-to-r from-lime-200 to-emerald-300 bg-clip-text text-transparent">
              one sighting at a time.
            </span>
          </h1>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-emerald-100/70">
            Review field data, guide learners, and keep the BioSight ecosystem healthy — all from one
            command center.
          </p>

          <div className="mt-10 grid max-w-md gap-3">
            {[
              { icon: ShieldCheck, title: 'Verified field data', text: 'Approve citizen-science sightings before they reach the community.' },
              { icon: Sparkles, title: 'AI-assisted insights', text: 'Turn verified scans into spatial reports and conservation actions.' },
              { icon: Globe2, title: 'Built for Mindoro', text: 'Purpose-made for local wildlife, educators, and partner foundations.' },
            ].map(({ icon: Icon, title, text }) => (
              <div
                key={title}
                className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm transition hover:border-lime-300/30 hover:bg-white/10"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-lime-300/15 text-lime-200">
                  <Icon size={17} />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">{title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-emerald-100/60">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-200/50">
          <Fingerprint size={14} /> Encrypted session • Authorized personnel only
        </div>
      </section>

      {/* Auth panel */}
      <section className="relative z-10 flex w-full items-center justify-center px-5 py-10 sm:px-8 lg:w-[32rem] lg:shrink-0 xl:w-[36rem]">
        <div className="w-full max-w-md">
          {/* Mobile brand */}
          <div className="mb-8 flex items-center justify-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-lime-300 to-emerald-400 text-emerald-950 shadow-lg shadow-emerald-500/30">
              <Leaf size={23} strokeWidth={2.6} />
            </div>
            <div>
              <p className="text-lg font-black tracking-tight text-white">BioSight</p>
              <p className="text-[9px] font-bold uppercase tracking-[0.28em] text-emerald-300/70">
                Admin Console
              </p>
            </div>
          </div>

          <div className="rounded-[2rem] border border-white/10 bg-white/[0.06] p-7 shadow-2xl shadow-emerald-950/40 backdrop-blur-2xl sm:p-9">
            <div className="mb-7">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1">
                <Shield size={12} className="text-emerald-300" />
                <span className="text-[10px] font-black uppercase tracking-[0.18em] text-emerald-200">
                  {isSignUp ? 'New admin device' : 'Restricted access'}
                </span>
              </div>
              <h2 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
                {isSignUp ? 'Admin Registration' : 'Welcome back'}
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                {isSignUp
                  ? 'Register this device with the master key to create an admin account.'
                  : 'Sign in to manage the BioSight ecosystem.'}
              </p>
            </div>

            {error && (
              <div className="mb-6 flex items-start gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-rose-200">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {notice && (
              <div className="mb-6 flex items-start gap-2 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-3.5 text-sm text-emerald-100">
                <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-300" />
                <span>{notice}</span>
              </div>
            )}

            {accessIssue === 'not-admin' && (
              <div className="mb-6 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-3.5">
                <div className="flex items-start gap-2">
                  <ShieldAlert size={16} className="mt-0.5 shrink-0 text-amber-300" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-amber-100">
                      Administrator role required
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-amber-200/70">
                      This account signed in, but it has no administrator role. Run{' '}
                      <code className="rounded bg-black/30 px-1 py-0.5 text-[11px]">
                        supabase/admin_console.sql
                      </code>{' '}
                      in the Supabase SQL Editor once, then sign in again. If the migration is
                      already applied, ask an existing administrator to grant this account access.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {needsVerification && (
              <div className="mb-6 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-3.5">
                <div className="flex items-start gap-2">
                  <MailCheck size={16} className="mt-0.5 shrink-0 text-amber-300" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-amber-100">Verify your email first</p>
                    <p className="mt-1 text-xs text-amber-200/70">
                      Send a fresh confirmation link to <span className="font-bold">{email}</span>.
                    </p>
                    {resendMessage && (
                      <p
                        className={`mt-2 text-xs font-semibold ${
                          resendFailed ? 'text-rose-300' : 'text-emerald-300'
                        }`}
                      >
                        {resendMessage}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={handleResend}
                      disabled={resending}
                      className="mt-3 inline-flex items-center gap-2 rounded-full bg-amber-400 px-4 py-2 text-xs font-black text-amber-950 transition hover:bg-amber-300 disabled:opacity-60"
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

            <form onSubmit={handleAuth} className="space-y-4">
              <div className="space-y-1.5">
                <label className="ml-1 text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    className="w-full rounded-2xl border border-white/10 bg-slate-900/60 py-3 pl-11 pr-4 text-sm text-white placeholder-slate-500 outline-none transition focus:border-emerald-400/50 focus:bg-slate-900 focus:ring-4 focus:ring-emerald-500/10"
                    placeholder="admin@biosight.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="ml-1 text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete={isSignUp ? 'new-password' : 'current-password'}
                    className="w-full rounded-2xl border border-white/10 bg-slate-900/60 py-3 pl-11 pr-12 text-sm text-white placeholder-slate-500 outline-none transition focus:border-emerald-400/50 focus:bg-slate-900 focus:ring-4 focus:ring-emerald-500/10"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-500 transition hover:bg-white/5 hover:text-slate-300"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              {isSignUp && (
                <div className="space-y-1.5 animate-in fade-in slide-in-from-top-2 duration-300">
                  <label className="ml-1 flex items-center gap-1 text-[10px] font-black uppercase tracking-[0.16em] text-amber-300">
                    <Shield size={11} /> Master key
                  </label>
                  <input
                    type="password"
                    required
                    className="w-full rounded-2xl border border-amber-400/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-100 placeholder-amber-500/40 outline-none transition focus:border-amber-400/60 focus:ring-4 focus:ring-amber-500/10"
                    placeholder="Enter secret code"
                    value={secretCode}
                    onChange={(e) => setSecretCode(e.target.value)}
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-lime-400 py-3.5 text-sm font-black text-emerald-950 shadow-lg shadow-emerald-500/25 transition-all hover:from-emerald-400 hover:to-lime-300 hover:shadow-emerald-400/40 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" size={18} /> Authenticating...
                  </>
                ) : (
                  <>
                    {isSignUp ? 'Create Admin Account' : 'Access Dashboard'}
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 border-t border-white/5 pt-5 text-center">
              <button
                onClick={() => {
                  setIsSignUp(!isSignUp);
                  setError(null);
                  setNotice(null);
                  setNeedsVerification(false);
                  setResendMessage('');
                  setSecretCode('');
                }}
                className="text-xs font-semibold text-slate-500 transition hover:text-lime-300"
              >
                {isSignUp ? '← Back to login' : 'Register new admin device'}
              </button>
            </div>
          </div>

          <p className="mt-6 text-center text-[10px] font-bold uppercase tracking-[0.2em] text-slate-600">
            BioSight Admin System v1.0 • Restricted Access
          </p>
        </div>
      </section>
    </div>
  );
}
