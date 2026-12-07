'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Capacitor, registerPlugin } from '@capacitor/core';

const BackHandler = registerPlugin('BackHandler');

/**
 * On native Android, the hardware back button should navigate within the app
 * (history back) instead of exiting the app. Returns `true` to consume the
 * event so Capacitor does not exit immediately.
 */
export default function MobileBackHandler() {
  const router = useRouter();
  const handlerRef = useRef(null);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return undefined;
    if (!Capacitor.isPluginAvailable('BackHandler')) return undefined;

    let disposed = false;

    BackHandler.addListener('backButton', () => {
      router.back();
      return true;
    })
      .then((handler) => {
        if (disposed) {
          handler?.remove?.();
          return;
        }
        handlerRef.current = handler;
      })
      .catch(() => {});

    return () => {
      disposed = true;
      handlerRef.current?.remove?.();
      handlerRef.current = null;
    };
  }, [router]);

  return null;
}
