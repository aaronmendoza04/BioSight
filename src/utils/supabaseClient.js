import { createBrowserClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { isNativeApp } from './authRedirect';

let nativeSupabaseClient = null;

/**
 * Web uses cookie-backed sessions so the Next.js proxy can read them.
 * The Capacitor app uses localStorage, matching the native login/dashboard.
 *
 * Native also uses the PKCE flow so Google/Facebook sign-in can hand a short
 * `code` back to the app through the com.biosight.app:// deep link.
 *
 * Keep one native client for the whole WebView. The login page starts the
 * flow and NativeOAuthBridge finishes it; both must use the same client and
 * the same PKCE verifier storage entry.
 */
export function createAppSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (isNativeApp()) {
    if (!nativeSupabaseClient) {
      nativeSupabaseClient = createClient(url, key, {
        auth: {
          storage: window.localStorage,
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false,
          flowType: 'pkce',
        },
      });
    }
    return nativeSupabaseClient;
  }

  return createBrowserClient(url, key);
}
