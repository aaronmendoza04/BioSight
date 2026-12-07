'use client';

import { useEffect } from 'react';
import { createAppSupabaseClient } from '../utils/supabaseClient';

const RUNNER_LABEL = 'com.biosight.notifications';
const POLL_INTERVAL_MS = 60000;

/**
 * Bridges Supabase notifications to the device.
 *
 * - While the app is open: polls for new notification rows and raises a local
 *   notification (native) or a browser notification (web).
 * - While the app is closed/backgrounded: hands the session + newest timestamp
 *   to the Capacitor Background Runner so its periodic task can poll Supabase
 *   and raise native notifications without the web view running.
 */
export default function NotificationBridge() {
  useEffect(() => {
    let disposed = false;
    let pollTimer = null;
    let channel = null;
    let lastSeen = null;
    let activeUserId = null;
    let isNative = false;
    let runnerModule = null;
    let localNotificationsModule = null;

    const supabase = createAppSupabaseClient();

    const notificationsEnabled = () => {
      try {
        return localStorage.getItem('biosight_notif') === 'true';
      } catch (error) {
        return false;
      }
    };

    const dispatchRunner = async (event, details) => {
      if (!isNative) return null;
      try {
        if (!runnerModule) {
          runnerModule = await import('@capacitor/background-runner');
        }
        return await runnerModule.BackgroundRunner.dispatchEvent({
          label: RUNNER_LABEL,
          event,
          details,
        });
      } catch (error) {
        console.warn('Background runner unavailable:', error);
        return null;
      }
    };

    const syncRunnerSession = async (session, latestSeen) => {
      if (!session?.user) return;
      await dispatchRunner('syncSession', {
        supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
        anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        userId: session.user.id,
        accessToken: session.access_token,
        enabled: notificationsEnabled(),
        lastSeen: latestSeen || lastSeen || undefined,
      });
    };

    const showDeviceNotification = async (notification) => {
      if (!notificationsEnabled()) return;
      if (typeof window !== 'undefined' && window.location.pathname.startsWith('/notifications')) {
        return;
      }

      const title = 'BioSight';
      const body = `${notification.actor_name ? `${notification.actor_name} ` : ''}${
        notification.message || 'New activity on BioSight'
      }`;

      try {
        if (isNative) {
          if (!localNotificationsModule) {
            localNotificationsModule = await import('@capacitor/local-notifications');
          }
          const { LocalNotifications } = localNotificationsModule;
          const permission = await LocalNotifications.checkPermissions();
          if (permission.display !== 'granted') return;

          await LocalNotifications.schedule({
            notifications: [
              {
                id: Math.floor(Date.now() % 2147483647),
                title,
                body,
                autoCancel: true,
              },
            ],
          });
        } else if (
          typeof Notification !== 'undefined' &&
          Notification.permission === 'granted'
        ) {
          new Notification(title, {
            body,
            icon: '/icon-192x192_192x192.png',
          });
        }
      } catch (error) {
        console.warn('Unable to display notification:', error);
      }
    };

    const fetchLatestSeen = async (userId) => {
      const { data } = await supabase
        .from('notifications')
        .select('created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1);
      return data?.[0]?.created_at || null;
    };

    const checkForNew = async () => {
      if (disposed || !activeUserId || !notificationsEnabled()) return;

      let query = supabase
        .from('notifications')
        .select('id, actor_name, message, created_at')
        .eq('user_id', activeUserId)
        .order('created_at', { ascending: true })
        .limit(10);

      if (lastSeen) {
        query = query.gt('created_at', lastSeen);
      }

      const { data, error } = await query;
      if (error || !data || data.length === 0) return;

      if (!lastSeen) {
        lastSeen = data[data.length - 1].created_at;
        return;
      }

      for (const notification of data) {
        await showDeviceNotification(notification);
        lastSeen = notification.created_at;
        await dispatchRunner('markSeen', { lastSeen: notification.created_at });
      }
    };

    const setup = async () => {
      try {
        const { Capacitor } = await import('@capacitor/core');
        isNative = Capacitor.isNativePlatform();
      } catch (error) {
        isNative = false;
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session?.user) {
        activeUserId = session.user.id;
        lastSeen = await fetchLatestSeen(session.user.id);
        await syncRunnerSession(session, lastSeen);
        await checkForNew();
        pollTimer = setInterval(checkForNew, POLL_INTERVAL_MS);
      }

      if (activeUserId) {
        try {
          channel = supabase
            .channel('biosight-notifications-bridge')
            .on(
              'postgres_changes',
              {
                event: 'INSERT',
                schema: 'public',
                table: 'notifications',
                filter: `user_id=eq.${activeUserId}`,
              },
              async (payload) => {
                const notification = payload.new;
                if (!notification?.created_at) return;
                if (lastSeen && notification.created_at <= lastSeen) return;

                await showDeviceNotification(notification);
                lastSeen = notification.created_at;
                await dispatchRunner('markSeen', { lastSeen: notification.created_at });
              }
            )
            .subscribe();
        } catch (error) {
          console.warn('Realtime notification bridge unavailable:', error);
        }
      }

      const handleSettingsChanged = async () => {
        const {
          data: { session: currentSession },
        } = await supabase.auth.getSession();
        if (!currentSession?.user) return;
        activeUserId = currentSession.user.id;
        await syncRunnerSession(currentSession, lastSeen);
      };

      const handleVisibilityChange = async () => {
        if (document.visibilityState !== 'visible') return;
        const {
          data: { session: currentSession },
        } = await supabase.auth.getSession();
        if (!currentSession?.user) return;

        activeUserId = currentSession.user.id;
        const latest = await fetchLatestSeen(currentSession.user.id);
        lastSeen = latest || lastSeen;
        await syncRunnerSession(currentSession, latest);
      };

      // Supabase keeps its auth lock held while it notifies listeners. Doing
      // Supabase calls inside this callback (auth or database) waits for that
      // same lock and deadlocks the sign-in that raised the event. The callback
      // must return immediately, so queue the work on a later task.
      const deferUntilUnlocked = (task) => {
        window.setTimeout(() => {
          if (disposed) return;
          Promise.resolve()
            .then(task)
            .catch((error) => {
              console.warn('Notification auth sync failed:', error);
            });
        }, 0);
      };

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((event, currentSession) => {
        if (event === 'SIGNED_OUT') {
          activeUserId = null;
          lastSeen = null;
          if (pollTimer) clearInterval(pollTimer);
          pollTimer = null;
          deferUntilUnlocked(() => dispatchRunner('clearSession'));
          return;
        }

        if (!currentSession?.user) return;

        activeUserId = currentSession.user.id;
        deferUntilUnlocked(async () => {
          const latest = await fetchLatestSeen(currentSession.user.id);
          lastSeen = latest || lastSeen;
          await syncRunnerSession(currentSession, latest);
          if (!pollTimer) pollTimer = setInterval(checkForNew, POLL_INTERVAL_MS);
        });
      });

      window.addEventListener('biosight:notif-changed', handleSettingsChanged);
      document.addEventListener('visibilitychange', handleVisibilityChange);

      return () => {
        window.removeEventListener('biosight:notif-changed', handleSettingsChanged);
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        subscription?.unsubscribe();
      };
    };

    const setupPromise = setup();

    return () => {
      disposed = true;
      if (pollTimer) clearInterval(pollTimer);
      if (channel) supabase.removeChannel(channel);
      setupPromise.then((cleanup) => cleanup?.()).catch(() => {});
    };
  }, []);

  return null;
}
