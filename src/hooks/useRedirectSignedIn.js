'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getRoleHome } from '../utils/authRedirect';

/**
 * Sends an already-authenticated visitor to their role's home screen.
 *
 * This covers the Android OAuth case where the WebView reloads after the PKCE
 * exchange: the session is saved but the login/sign-up screen is still on
 * screen. The redirect is deferred so it never runs inside Supabase's
 * synchronous auth notification or while its storage lock is still held.
 *
 * The bridge itself finishes the normal flow with a full app reload, so this
 * hook intentionally has no live SIGNED_IN listener; mounting a data screen
 * in the middle of the exchange is what caused the dashboard to stall.
 */
export default function useRedirectSignedIn(supabase) {
  const router = useRouter();

  useEffect(() => {
    let active = true;
    let timer = null;

    const checkExistingSession = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const user = data?.session?.user;

        if (!active || !user) return;

        timer = window.setTimeout(() => {
          if (!active) return;

          try {
            router.replace(getRoleHome(user));
          } catch (error) {
            console.error('Could not redirect the signed-in user:', error);
          }
        }, 250);
      } catch {
        // Without a readable session the page stays usable for a fresh login.
      }
    };

    void checkExistingSession();

    return () => {
      active = false;
      if (timer) window.clearTimeout(timer);
    };
  }, [router, supabase]);
}
