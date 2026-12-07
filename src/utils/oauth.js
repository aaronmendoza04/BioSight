import { getAuthCallbackUrl, isNativeApp } from './authRedirect';

/**
 * Custom URL scheme used by the Android app to return from the system browser
 * after Google/Facebook sign-in. Keep this in sync with AndroidManifest.xml and
 * the Supabase Auth redirect allow list.
 */
export const NATIVE_OAUTH_SCHEME = 'com.biosight.app';
export const NATIVE_OAUTH_REDIRECT = `${NATIVE_OAUTH_SCHEME}://auth/callback`;
export const OAUTH_ERROR_KEY = 'biosight_oauth_error';

export const SOCIAL_PROVIDERS = {
  google: {
    id: 'google',
    label: 'Google',
    accountLabel: 'Google account',
  },
  facebook: {
    id: 'facebook',
    label: 'Facebook',
    accountLabel: 'Facebook account',
  },
};

function safeNextPath(next) {
  if (!next || typeof next !== 'string') return null;
  // Only allow same-site relative paths; never an external redirect.
  if (!next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) {
    return null;
  }
  return next;
}

export function getOAuthRedirectUrl(provider, { next } = {}) {
  if (isNativeApp()) {
    // Supabase sends Chrome to the normal HTTPS callback first. That page
    // hands the short-lived PKCE code to the app with an explicit tap. A
    // server-side 302 straight to com.biosight.app:// is blocked by some
    // Android Chrome/Custom Tab versions, which leaves the app waiting
    // forever even though the account chooser succeeded.
    const url = new URL(getAuthCallbackUrl());
    url.searchParams.set('native', '1');
    url.searchParams.set('social', provider);
    return url.toString();
  }

  const url = new URL(getAuthCallbackUrl());
  url.searchParams.set('social', provider);

  const nextPath = safeNextPath(next);
  if (nextPath) url.searchParams.set('next', nextPath);

  return url.toString();
}

/**
 * Converts the HTTPS callback URL into the custom-scheme URL the Android app
 * understands. Only the auth result fields are copied; unrelated query
 * parameters are ignored.
 */
export function buildNativeOAuthReturnUrl(callbackUrl) {
  const source = new URL(callbackUrl);
  const target = new URL(NATIVE_OAUTH_REDIRECT);
  const hashParams = new URLSearchParams(
    source.hash && source.hash.startsWith('#') ? source.hash.slice(1) : ''
  );

  const pick = (key) => source.searchParams.get(key) || hashParams.get(key);

  for (const key of [
    'code',
    'error',
    'error_code',
    'error_description',
    'message',
    'social',
  ]) {
    const value = pick(key);
    if (value) target.searchParams.set(key, value);
  }

  return target.toString();
}

/**
 * Starts the provider flow.
 *
 * Web: Supabase redirects the current tab, then returns to /auth/callback.
 * Native: we get the authorize URL and open it in the system browser, then the
 * Android app receives `com.biosight.app://auth/callback?code=...` (handled by
 * NativeOAuthBridge).
 */
export async function startSocialLogin(supabase, provider, { next } = {}) {
  if (!SOCIAL_PROVIDERS[provider]) {
    throw new Error('That sign-in provider is not supported.');
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error(
      'You are offline. Google and Facebook sign-in need an internet connection.'
    );
  }

  const native = isNativeApp();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: getOAuthRedirectUrl(provider, { next }),
      skipBrowserRedirect: native,
      ...(provider === 'google'
        ? { queryParams: { prompt: 'select_account' } }
        : {}),
    },
  });

  if (error) throw error;

  if (native) {
    if (!data?.url) {
      throw new Error('Could not start sign-in. Please try again.');
    }

    const { Browser } = await import('@capacitor/browser');
    await Browser.open({ url: data.url, presentationStyle: 'popover' });
  }

  return data;
}

/**
 * Turns provider/Supabase errors into messages a student can understand.
 */
export function formatOAuthError(error) {
  const raw =
    typeof error === 'string'
      ? error
      : error?.message || error?.error_description || '';

  return formatOAuthCallbackError(raw);
}

export function formatOAuthCallbackError(rawMessage) {
  const message = String(rawMessage || '').replace(/\+/g, ' ').trim();

  if (!message) {
    return 'Sign-in could not be completed. Please try again.';
  }

  if (/provider is not enabled|unsupported provider/i.test(message)) {
    return 'This sign-in option is not enabled on the BioSight server yet. Enable it in Supabase → Authentication → Providers.';
  }

  if (/redirect_uri_mismatch|redirect uri mismatch/i.test(message)) {
    return 'The sign-in redirect URL is not configured correctly. Add the BioSight callback URL to the provider settings.';
  }

  if (/app not setup|app not active|app is not set up/i.test(message)) {
    return 'The Facebook app is still in Development mode. Add this account as a tester in the Meta developer dashboard, or switch the app to Live.';
  }

  if (/access_denied|user denied|user cancelled|user canceled/i.test(message)) {
    return 'Sign-in was cancelled. You can try again or use your email and password.';
  }

  if (/pkce|code verifier/i.test(message)) {
    return 'The sign-in session could not be verified. Please start the sign-in again from this screen.';
  }

  if (/fetch|network|offline/i.test(message)) {
    return 'We could not reach the sign-in provider. Check your internet connection and try again.';
  }

  return message;
}

/**
 * Reads the session/error fields from the custom-scheme callback URL.
 */
export function parseOAuthCallbackUrl(rawUrl) {
  if (!rawUrl) {
    return { code: null, error: null, errorDescription: null, provider: null };
  }

  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { code: null, error: null, errorDescription: null, provider: null };
  }

  const hashParams = new URLSearchParams(
    parsed.hash && parsed.hash.startsWith('#') ? parsed.hash.slice(1) : ''
  );

  const pick = (key) => parsed.searchParams.get(key) || hashParams.get(key);

  return {
    code: pick('code'),
    error: pick('error') || pick('error_code'),
    errorDescription: pick('error_description') || pick('message'),
    provider: pick('social') || pick('provider'),
  };
}
