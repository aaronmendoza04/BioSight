// Central place for auth redirect URLs.
// The SMTP credentials live in Supabase only — never in the client bundle.

const FALLBACK_SITE_URL = 'https://biosight-psi-beryl.vercel.app';

export function isNativeApp() {
  if (typeof window === 'undefined') return false;
  const cap = window.Capacitor;
  const capacitorNative =
    cap?.isNative === true ||
    (typeof cap?.isNativePlatform === 'function' && cap.isNativePlatform());
  // Capacitor's Android/iOS WebView serves the exported app from localhost.
  const webViewOrigin =
    window.location.hostname === 'localhost' && window.location.port === '';
  return Boolean(capacitorNative || webViewOrigin);
}

export function getSiteBaseUrl() {
  if (typeof window === 'undefined') return FALLBACK_SITE_URL;

  if (isNativeApp()) {
    const configured =
      process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_API_BASE_URL;
    return configured && /^https?:\/\//i.test(configured)
      ? configured.replace(/\/+$/, '')
      : FALLBACK_SITE_URL;
  }

  return window.location.origin;
}

/**
 * URL Supabase should send the user to after they click the email link.
 * Native signup links open the deployed website (a normal browser), so the
 * account can be verified from any device.
 */
export function getAuthCallbackUrl() {
  return `${getSiteBaseUrl()}/auth/callback`;
}

/**
 * URL Supabase should send the user to after they click the password-reset
 * link. On native, this opens the deployed website in a normal browser.
 */
export function getPasswordResetUrl() {
  return `${getSiteBaseUrl()}/auth/reset-password`;
}

export function getRoleHome(user) {
  const role = user?.app_metadata?.role ?? user?.user_metadata?.role;
  if (role === 'admin') return '/admin';
  if (role === 'educator') return '/educator';
  return '/dashboard';
}
