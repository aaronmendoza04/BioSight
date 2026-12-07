'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import {
  Leaf, Loader2, CheckCircle2, AlertTriangle, ArrowRight, LogIn,
} from 'lucide-react';
import { getRoleHome } from '../../../utils/authRedirect';
import {
  SOCIAL_PROVIDERS,
  buildNativeOAuthReturnUrl,
  formatOAuthCallbackError,
} from '../../../utils/oauth';

export default function AuthCallbackPage() {
  const router = useRouter();

  // Query parameters are read in the effect below, never during render.
  // Reading window.location here would make the server HTML differ from the
  // client HTML and trigger a hydration mismatch on the OAuth return.
  const [status, setStatus] = useState('verifying');
  const [message, setMessage] = useState('Just a moment…');
  const [home, setHome] = useState('/dashboard');
  const [isSocial, setIsSocial] = useState(false);
  const [nativeReturnUrl, setNativeReturnUrl] = useState('');
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    let redirectTimer = null;
    let nativeProbeTimer = null;

    // Capture the original query string *before* any Supabase client runs.
    // Supabase may remove `?code=` from the URL while auto-detecting it, and we
    // need to know that this was a code-flow link even if exchange fails.
    const params = new URLSearchParams(window.location.search);
    const nativeHandoff = params.get('native') === '1';
    const socialHint = nativeHandoff || Boolean(params.get('social'));
    const errorDescription =
      params.get('error_description') || params.get('error');

    const finishInNativeApp = () => {
      const deepLink = buildNativeOAuthReturnUrl(window.location.href);

      setIsSocial(true);
      setStatus('native');
      setNativeReturnUrl(deepLink);
      setMessage(
        errorDescription
          ? formatOAuthCallbackError(errorDescription)
          : 'Your sign-in is ready. Tap below to finish in the BioSight app.'
      );

      // Best-effort automatic hand-off. Some Android Chrome versions block a
      // custom-scheme navigation that is not a direct user action, so the
      // "Open BioSight" button stays on screen as the reliable path.
      nativeProbeTimer = window.setTimeout(() => {
        try {
          const probe = document.createElement('iframe');
          probe.style.display = 'none';
          probe.src = deepLink;
          document.body.appendChild(probe);
          window.setTimeout(() => probe.remove(), 2500);
        } catch {
          // The button below still works.
        }
      }, 600);
    };

    if (nativeHandoff) {
      if (!params.get('code') && !errorDescription) {
        setIsSocial(true);
        setStatus('error');
        setMessage(
          'This sign-in link is missing its code. Please start again from the login screen.'
        );
        return undefined;
      }

      finishInNativeApp();
      return () => {
        if (nativeProbeTimer) window.clearTimeout(nativeProbeTimer);
      };
    }

    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );

    const waitForSession = async (timeoutMs = 5000) => {
      const startedAt = Date.now();
      while (Date.now() - startedAt < timeoutMs) {
        const { data } = await supabase.auth.getSession();
        if (data.session) return data.session;
        await new Promise((resolve) => setTimeout(resolve, 300));
      }
      return null;
    };

    const showConfirmed = () => {
      setStatus('confirmed');
      setMessage(
        'Your email address is confirmed. Sign in on this device to continue.'
      );
    };

    const run = async () => {
      // State updates happen after hydration, so the first client render
      // matches the server-rendered loading screen exactly.
      setIsSocial(socialHint);
      setMessage(
        socialHint
          ? 'Completing your social sign-in…'
          : 'Confirming your email address…'
      );

      if (errorDescription) {
        setStatus('error');
        setMessage(
          formatOAuthCallbackError(
            errorDescription ||
              'This verification link is invalid or has expired.'
          )
        );
        return;
      }

      const tokenHash = params.get('token_hash');
      const type = params.get('type') || 'email';
      const code = params.get('code');

      try {
        let session = null;

        if (tokenHash) {
          // Cross-device friendly flow (recommended email template).
          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type,
          });
          if (error) throw error;

          const { data } = await supabase.auth.getSession();
          session = data.session;

          if (!session) {
            // The OTP was valid, so the email is confirmed even if the
            // browser session could not be created.
            showConfirmed();
            return;
          }
        } else {
          // PKCE / implicit link. createBrowserClient handles these itself.
          session = await waitForSession();

          if (!session && code) {
            const { error } = await supabase.auth.exchangeCodeForSession(code);

            if (error) {
              if (socialHint) throw error;

              // Supabase already verified the email before redirecting here.
              // The exchange only fails because the original browser's PKCE
              // verifier is unavailable (different browser/device).
              console.warn(
                'Email was confirmed, but the browser session could not be created:',
                error.message
              );
              showConfirmed();
              return;
            }

            const { data } = await supabase.auth.getSession();
            session = data.session;

            if (!session) {
              if (socialHint) {
                throw new Error(
                  'We could not complete social sign-in. Please try again from the login screen.'
                );
              }
              showConfirmed();
              return;
            }
          }

          if (!session && code) {
            if (socialHint) {
              throw new Error(
                'We could not complete social sign-in. Please try again from the login screen.'
              );
            }
            showConfirmed();
            return;
          }
        }

        if (!session) {
          throw new Error(
            'This verification link is missing its token. Please request a new verification email.'
          );
        }

        const { data: { user } } = await supabase.auth.getUser();
        const destination = getRoleHome(user);
        const provider = user?.app_metadata?.provider || params.get('social') || '';
        const socialFlow = Boolean(provider && provider !== 'email');
        const providerLabel =
          SOCIAL_PROVIDERS[provider]?.label ||
          (provider
            ? provider.charAt(0).toUpperCase() + provider.slice(1)
            : '');

        setHome(destination);
        setIsSocial(socialFlow);
        setStatus('success');
        setMessage(
          socialFlow
            ? `${providerLabel ? `Signed in with ${providerLabel}. ` : ''}Signing you in…`
            : 'Your email is verified. Signing you in…'
        );

        redirectTimer = window.setTimeout(() => {
          router.replace(destination);
        }, 2200);
      } catch (err) {
        console.error('Auth callback error:', err);
        const technical = err?.message || '';

        // A redirect containing `code` means Supabase already confirmed the
        // email server-side. A failed exchange only means we cannot create a
        // session on this particular browser/device. Social sign-in is
        // different: without the session, the user is not signed in at all.
        if (code && !tokenHash && !socialHint) {
          console.warn(
            'Showing confirmed state instead of failure:',
            technical
          );
          showConfirmed();
          return;
        }

        setStatus('error');
        setMessage(
          formatOAuthCallbackError(
            technical ||
              (socialHint
                ? 'We could not complete social sign-in. Please try again.'
                : 'We could not verify this link. Please request a new verification email.')
          )
        );
      }
    };

    run();

    return () => {
      if (redirectTimer) window.clearTimeout(redirectTimer);
    };
  }, [router]);

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-stone-50 px-5 py-10 font-sans selection:bg-emerald-500/30 dark:bg-slate-950">
      <div className="pointer-events-none absolute -left-24 top-[-10%] h-[26rem] w-[26rem] rounded-full bg-emerald-400/20 blur-[120px] dark:bg-emerald-500/10" />
      <div className="pointer-events-none absolute bottom-[-15%] right-[-10%] h-[26rem] w-[26rem] rounded-full bg-lime-400/20 blur-[120px] dark:bg-lime-500/10" />

      <div className="relative z-10 w-full max-w-md rounded-[2.5rem] border border-white/60 bg-white/80 p-8 text-center shadow-2xl shadow-slate-200/60 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-black/40">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-tr from-emerald-500 to-green-600 text-white shadow-lg shadow-emerald-500/30">
          <Leaf size={28} strokeWidth={2.2} />
        </div>

        <p className="mb-1 text-[10px] font-black uppercase tracking-[0.28em] text-emerald-600 dark:text-emerald-400">
          BioSight
        </p>

        {status === 'verifying' && (
          <>
            <div className="mx-auto mt-6 flex h-14 w-14 items-center justify-center">
              <span className="absolute h-14 w-14 animate-ping rounded-full bg-emerald-400/20" />
              <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-500/30">
                <Loader2 size={22} className="animate-spin" />
              </span>
            </div>
            <h1 className="mt-6 text-2xl font-black tracking-tight text-slate-800 dark:text-white">
              Completing sign-in
            </h1>
            <p className="mt-2 text-sm font-medium text-slate-500 dark:text-slate-400">
              {message}
            </p>
          </>
        )}

        {status === 'native' && (
          <>
            <div className="mx-auto mt-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-tr from-emerald-500 to-green-600 text-white shadow-lg shadow-emerald-500/30">
              <Leaf size={30} strokeWidth={2.2} />
            </div>
            <h1 className="mt-6 text-2xl font-black tracking-tight text-slate-800 dark:text-white">
              Finish in the BioSight app
            </h1>
            <p className="mt-2 text-sm font-medium leading-relaxed text-slate-500 dark:text-slate-400">
              {message}
            </p>

            <a
              href={nativeReturnUrl}
              className="mt-7 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/30 transition-all hover:shadow-emerald-500/50 active:scale-[0.99]"
            >
              Open BioSight <ArrowRight size={17} />
            </a>

            <p className="mt-4 text-xs font-medium leading-relaxed text-slate-400 dark:text-slate-500">
              Tap the button above to return to the app and complete sign-in.
              If it does nothing, open BioSight from your home screen and try
              again.
            </p>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="mx-auto mt-6 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/30">
              <CheckCircle2 size={34} strokeWidth={2.2} />
            </div>
            <h1 className="mt-6 text-2xl font-black tracking-tight text-slate-800 dark:text-white">
              {isSocial ? "You're signed in!" : 'Email verified!'}
            </h1>
            <p className="mt-2 text-sm font-medium leading-relaxed text-slate-500 dark:text-slate-400">
              {message}
            </p>

            <div className="mt-7 space-y-3">
              <button
                onClick={() => router.replace(home)}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/30 transition-all hover:shadow-emerald-500/50 active:scale-[0.99]"
              >
                Continue to BioSight <ArrowRight size={17} />
              </button>
            </div>

            {!isSocial && (
              <p className="mt-4 text-xs font-medium leading-relaxed text-slate-400 dark:text-slate-500">
                Signed up in the Android app? Return to BioSight and sign in with your email and password.
              </p>
            )}
          </>
        )}

        {status === 'confirmed' && (
          <>
            <div className="mx-auto mt-6 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/30">
              <CheckCircle2 size={34} strokeWidth={2.2} />
            </div>
            <h1 className="mt-6 text-2xl font-black tracking-tight text-slate-800 dark:text-white">
              Email confirmed
            </h1>
            <p className="mt-2 text-sm font-medium leading-relaxed text-slate-500 dark:text-slate-400">
              {message}
            </p>

            <div className="mt-7 space-y-3">
              <Link
                href="/login"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/30 transition-all hover:shadow-emerald-500/50"
              >
                <LogIn size={17} /> Go to sign in
              </Link>
              <Link
                href="/"
                className="flex w-full items-center justify-center gap-2 rounded-full border border-slate-200 bg-white py-3.5 text-sm font-bold text-slate-600 transition hover:border-emerald-200 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                Back to home
              </Link>
            </div>

            <p className="mt-4 text-xs font-medium leading-relaxed text-slate-400 dark:text-slate-500">
              Educator?{' '}
              <Link href="/educator/login" className="font-bold text-emerald-600 hover:underline dark:text-emerald-400">
                Use the educator sign-in
              </Link>
              . Using the Android app? Return to BioSight and sign in there.
            </p>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="mx-auto mt-6 flex h-16 w-16 items-center justify-center rounded-full bg-rose-50 text-rose-500 ring-1 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:ring-rose-500/30">
              <AlertTriangle size={32} strokeWidth={2.2} />
            </div>
            <h1 className="mt-6 text-2xl font-black tracking-tight text-slate-800 dark:text-white">
              {isSocial ? 'Sign-in did not finish' : 'Link expired or already used'}
            </h1>
            <p className="mt-2 text-sm font-medium leading-relaxed text-slate-500 dark:text-slate-400">
              {message}
            </p>

            <div className="mt-7 space-y-3">
              <Link
                href="/login"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/30 transition-all hover:shadow-emerald-500/50"
              >
                <LogIn size={17} /> Go to sign in
              </Link>
              <Link
                href={isSocial ? '/login' : '/signup'}
                className="flex w-full items-center justify-center gap-2 rounded-full border border-slate-200 bg-white py-3.5 text-sm font-bold text-slate-600 transition hover:border-emerald-200 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                {isSocial ? 'Try signing in again' : 'Use a different email'}
              </Link>
            </div>

            <p className="mt-4 text-xs font-medium leading-relaxed text-slate-400 dark:text-slate-500">
              {isSocial
                ? 'Return to the login screen and start the Google or Facebook sign-in again. If it keeps failing, the provider may not be enabled in Supabase yet.'
                : 'If you already clicked a confirmation link, your email is probably confirmed. Try signing in first — you may not need a new email.'}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
