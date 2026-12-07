'use client';

import { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { createAppSupabaseClient } from '../utils/supabaseClient';
import {
  OAUTH_ERROR_KEY,
  formatOAuthCallbackError,
  formatOAuthError,
  parseOAuthCallbackUrl,
} from '../utils/oauth';

// MainActivity also forwards warm-start deep links through this DOM event.
// Keeping it alongside Capacitor's appUrlOpen listener means the sign-in still
// finishes if the native plugin event is missed.
const NATIVE_OAUTH_EVENT = 'biosight:oauth';

// After a successful exchange we reload the app shell. Android can still report
// the same launch URL to the reloaded page, so remember the consumed code.
const OAUTH_HANDLED_CODE_KEY = 'biosight:oauth:handled-code';

/**
 * Hands the Google/Facebook OAuth result from Chrome back to the Capacitor app.
 * The provider redirects to the HTTPS /auth/callback page first, that page
 * offers an "Open BioSight" button, and Android opens
 * com.biosight.app://auth/callback?code=...; this component exchanges the PKCE
 * code for a session inside the WebView that started the flow.
 */
export default function NativeOAuthBridge() {
  const [supabase] = useState(() => createAppSupabaseClient());
  const handledUrls = useRef(new Set());

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return undefined;

    let disposed = false;
    let appListener = null;
    let completed = false;

    const returnToLoginWithError = (message) => {
      if (disposed) return;
      try {
        sessionStorage.setItem(OAUTH_ERROR_KEY, message);
      } catch {
        // Session storage can be unavailable in rare WebView states.
      }
      window.location.replace('/login');
    };

    const finishOAuth = async (rawUrl) => {
      if (!rawUrl || completed) return;

      const { code, error, errorDescription } = parseOAuthCallbackUrl(rawUrl);

      // The same result can arrive twice: Capacitor's appUrlOpen event and
      // MainActivity's direct WebView injection. Deduplicate by code (not just
      // the full URL) so a second path cannot consume the one-time code again.
      const dedupeKey = code ? `code:${code}` : rawUrl;
      if (handledUrls.current.has(dedupeKey)) return;

      // A reload after a successful exchange can receive the same launch URL
      // again. Ignore a code this app shell already completed.
      if (code) {
        try {
          if (sessionStorage.getItem(OAUTH_HANDLED_CODE_KEY) === code) return;
        } catch {
          // Session storage can be unavailable in rare WebView states.
        }
      }

      handledUrls.current.add(dedupeKey);

      // Do not block the code exchange on closing Chrome. On Android the
      // browser may already be closed (or the plugin call may never resolve)
      // when the custom-scheme link hands control back to the app.
      try {
        const closing = Browser.close();
        if (closing?.catch) closing.catch(() => {});
      } catch {
        // The browser may already be closed (cold start).
      }

      if (error || errorDescription) {
        returnToLoginWithError(formatOAuthCallbackError(errorDescription || error));
        return;
      }

      if (!code) {
        returnToLoginWithError(
          'The sign-in link is missing its code. Please try again from the login screen.'
        );
        return;
      }

      const recoverCompletedSignIn = () => {
        completed = true;

        // Remember the consumed code before reloading. Without this, Android
        // can hand the same launch URL to the reloaded page, which would try
        // to exchange it again and reload in a loop.
        try {
          sessionStorage.setItem(OAUTH_HANDLED_CODE_KEY, code);
        } catch {
          // Session storage can be unavailable in rare WebView states.
        }

        // Always reload the app shell instead of changing screens inside the
        // current page. When the dashboard is mounted by a client-side route
        // immediately after the PKCE exchange, its first data load can hang
        // on its loading skeleton. A full load starts a fresh Supabase client
        // that reads the saved session from localStorage, which is the same
        // path as a cold start and is known to work.
        //
        // Capacitor serves every extensionless path from index.html, so '/'
        // is the safe entry point; the root page then redirects to the
        // student/educator/admin home for the saved role.
        window.location.replace('/');
      };

      const finishWithExistingSession = async () => {
        try {
          const { data } = await supabase.auth.getSession();
          const user = data?.session?.user;

          if (!user) return false;

          recoverCompletedSignIn();
          return true;
        } catch {
          return false;
        }
      };

      try {
        const { error: exchangeError } =
          await supabase.auth.exchangeCodeForSession(code);

        if (exchangeError) {
          // A duplicate delivery can lose the race after the first exchange
          // already succeeded. If a session exists, finish successfully.
          if (await finishWithExistingSession()) return;

          console.error('Native OAuth code exchange failed:', exchangeError);
          returnToLoginWithError(formatOAuthError(exchangeError));
          return;
        }

        // Do not gate this on `disposed`: the effect can be torn down while
        // the WebView resumes from Chrome, but the session is already saved
        // and the user still needs to leave the login screen.
        recoverCompletedSignIn();
      } catch (exchangeError) {
        if (await finishWithExistingSession()) return;

        console.error('Native OAuth code exchange threw:', exchangeError);
        returnToLoginWithError(formatOAuthError(exchangeError));
      }
    };

    const domListener = (event) => {
      const url =
        event?.detail ||
        (typeof event?.data === 'string' ? event.data : null);
      if (url) void finishOAuth(url);
    };

    window.addEventListener(NATIVE_OAUTH_EVENT, domListener);

    const setup = async () => {
      try {
        appListener = await App.addListener('appUrlOpen', ({ url }) => {
          if (/^com\.biosight\.app:\/\//i.test(url || '')) {
            void finishOAuth(url);
          }
        });

        // Handles a cold start where Android launched BioSight directly from
        // the OAuth redirect instead of bringing an already-open app forward.
        const launch = await App.getLaunchUrl();
        if (launch?.url) void finishOAuth(launch.url);
      } catch (error) {
        console.error('Could not attach the native OAuth listener:', error);
      }
    };

    void setup();

    // MainActivity can inject the URL before this effect attaches. Read any
    // value that arrived during that short window.
    try {
      const pending = window.__BIOSIGHT_OAUTH_URL__;
      if (pending) {
        window.__BIOSIGHT_OAUTH_URL__ = null;
        void finishOAuth(pending);
      }
    } catch {
      // Non-Android or script injection unavailable.
    }

    return () => {
      disposed = true;
      window.removeEventListener(NATIVE_OAUTH_EVENT, domListener);
      appListener?.remove?.();
    };
  }, [supabase]);

  return null;
}
