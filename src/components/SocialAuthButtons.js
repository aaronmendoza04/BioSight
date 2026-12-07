'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { isNativeApp } from '../utils/authRedirect';
import { formatOAuthError, startSocialLogin } from '../utils/oauth';

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.86-3c-1.08.72-2.45 1.15-4.08 1.15-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28a7.2 7.2 0 0 1 0-4.56V6.63H1.29a12 12 0 0 0 0 10.74l3.98-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.35.61 4.6 1.8l3.42-3.42A11.5 11.5 0 0 0 12 0 12 12 0 0 0 1.29 6.63l3.98 3.09C6.22 6.87 8.87 4.77 12 4.77Z"
      />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path
        fill="#1877F2"
        d="M24 12a12 12 0 1 0-13.88 11.85v-8.38H7.08V12h3.04V9.36c0-3 1.79-4.67 4.53-4.67 1.31 0 2.68.23 2.68.23v2.95h-1.51c-1.49 0-1.96.93-1.96 1.88V12h3.33l-.53 3.47h-2.8v8.38A12 12 0 0 0 24 12Z"
      />
      <path
        fill="#fff"
        d="m16.67 15.47.53-3.47h-3.33V9.75c0-.95.47-1.88 1.96-1.88h1.51V4.92s-1.37-.23-2.68-.23c-2.74 0-4.53 1.67-4.53 4.67V12H7.08v3.47h3.04v8.38a12.1 12.1 0 0 0 3.75 0v-8.38h2.8Z"
      />
    </svg>
  );
}

/**
 * Google + Facebook account buttons shared by the login and sign-up pages.
 * On web the OAuth provider redirects back to /auth/callback; in the Android
 * app NativeOAuthBridge handles the custom-scheme return.
 */
export default function SocialAuthButtons({
  supabase,
  onError,
  mode = 'login',
  next,
  className = '',
}) {
  const [busyProvider, setBusyProvider] = useState(null);
  const resetTimer = useRef(null);

  useEffect(() => {
    return () => {
      if (resetTimer.current) clearTimeout(resetTimer.current);
    };
  }, []);

  const handleProvider = async (provider) => {
    if (busyProvider) return;

    setBusyProvider(provider);
    if (onError) onError('');

    try {
      await startSocialLogin(supabase, provider, { next });

      // On the web the page is already redirecting. In the Android app the
      // system browser is open; re-enable the buttons eventually in case the
      // user closes it without finishing.
      if (isNativeApp()) {
        resetTimer.current = setTimeout(() => setBusyProvider(null), 30000);
      }
    } catch (error) {
      console.error(`${provider} sign-in failed:`, error);
      setBusyProvider(null);
      if (onError) onError(formatOAuthError(error));
    }
  };

  const actionLabel = mode === 'signup' ? 'Sign up' : 'Continue';

  return (
    <div className={`space-y-2.5 ${className}`}>
      <button
        type="button"
        onClick={() => handleProvider('google')}
        disabled={Boolean(busyProvider)}
        aria-busy={busyProvider === 'google'}
        className="flex w-full items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-bold text-slate-700 shadow-sm transition-all hover:-translate-y-0.5 hover:border-emerald-200 hover:bg-emerald-50/60 hover:shadow-md disabled:translate-y-0 disabled:cursor-wait disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-emerald-500/30 dark:hover:bg-emerald-500/10"
      >
        {busyProvider === 'google' ? (
          <Loader2 size={18} className="animate-spin text-emerald-600 dark:text-emerald-400" />
        ) : (
          <GoogleIcon />
        )}
        {busyProvider === 'google' ? 'Connecting to Google…' : `${actionLabel} with Google`}
      </button>

      <button
        type="button"
        onClick={() => handleProvider('facebook')}
        disabled={Boolean(busyProvider)}
        aria-busy={busyProvider === 'facebook'}
        className="flex w-full items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-bold text-slate-700 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#1877F2]/30 hover:bg-[#1877F2]/5 hover:shadow-md disabled:translate-y-0 disabled:cursor-wait disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-[#1877F2]/40 dark:hover:bg-[#1877F2]/10"
      >
        {busyProvider === 'facebook' ? (
          <Loader2 size={18} className="animate-spin text-[#1877F2]" />
        ) : (
          <FacebookIcon />
        )}
        {busyProvider === 'facebook' ? 'Connecting to Facebook…' : `${actionLabel} with Facebook`}
      </button>

      {mode === 'signup' && (
        <p className="px-1 text-center text-[10px] font-medium leading-relaxed text-slate-400 dark:text-slate-500">
          By continuing with Google or Facebook, you agree to the{' '}
          <Link
            href="/privacy"
            className="font-bold text-emerald-600 hover:underline dark:text-emerald-400"
          >
            Privacy Policy
          </Link>
          .
        </p>
      )}
    </div>
  );
}
