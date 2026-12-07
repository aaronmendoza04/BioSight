/*
 * BioSight background notification runner.
 *
 * Runs outside the web view (Android WorkManager) roughly every 15 minutes while
 * the app is backgrounded/closed. It polls Supabase for new notification rows and
 * raises a local notification for each one.
 *
 * Session data is pushed into the runner's key/value store by NotificationBridge
 * whenever the user is signed in and the app is in the foreground.
 */

const KEYS = {
  enabled: 'biosight_notif_enabled',
  url: 'biosight_supabase_url',
  anon: 'biosight_supabase_anon',
  userId: 'biosight_user_id',
  access: 'biosight_access_token',
  lastSeen: 'biosight_last_seen',
};

function kvGet(key) {
  try {
    const item = CapacitorKV.get(key);
    return item && item.value ? item.value : null;
  } catch (err) {
    return null;
  }
}

function kvSet(key, value) {
  try {
    if (value === null || value === undefined || value === '') {
      CapacitorKV.remove(key);
    } else {
      CapacitorKV.set(key, String(value));
    }
  } catch (err) {
    // Ignore storage errors — the task will simply try again next time.
  }
}

function newerTimestamp(a, b) {
  if (!a) return b || null;
  if (!b) return a;
  return a > b ? a : b;
}

function clearSessionKeys() {
  Object.values(KEYS).forEach((key) => kvSet(key, null));
}

addEventListener('syncSession', (resolve, reject, args) => {
  try {
    const data = args || {};
    kvSet(KEYS.url, data.supabaseUrl);
    kvSet(KEYS.anon, data.anonKey);
    kvSet(KEYS.userId, data.userId);
    kvSet(KEYS.access, data.accessToken);
    kvSet(KEYS.enabled, data.enabled ? 'true' : 'false');

    if (data.lastSeen) {
      kvSet(KEYS.lastSeen, newerTimestamp(kvGet(KEYS.lastSeen), data.lastSeen));
    }

    resolve({ ok: true });
  } catch (err) {
    reject(err);
  }
});

addEventListener('markSeen', (resolve, reject, args) => {
  try {
    const data = args || {};
    if (data.lastSeen) {
      kvSet(KEYS.lastSeen, newerTimestamp(kvGet(KEYS.lastSeen), data.lastSeen));
    }
    resolve({ ok: true });
  } catch (err) {
    reject(err);
  }
});

addEventListener('clearSession', (resolve, reject) => {
  try {
    clearSessionKeys();
    resolve({ ok: true });
  } catch (err) {
    reject(err);
  }
});

addEventListener('checkNotifications', async (resolve, reject) => {
  try {
    if (kvGet(KEYS.enabled) !== 'true') {
      resolve({ skipped: 'disabled' });
      return;
    }

    const baseUrl = kvGet(KEYS.url);
    const anonKey = kvGet(KEYS.anon);
    const userId = kvGet(KEYS.userId);
    const accessToken = kvGet(KEYS.access);

    if (!baseUrl || !anonKey || !userId || !accessToken) {
      resolve({ skipped: 'missing-session' });
      return;
    }

    const headers = {
      apikey: anonKey,
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    };

    let lastSeen = kvGet(KEYS.lastSeen);

    // First run: remember the newest notification without spamming the user
    // with everything they missed before enabling notifications.
    if (!lastSeen) {
      const baselineResponse = await fetch(
        `${baseUrl}/rest/v1/notifications?select=created_at&user_id=eq.${encodeURIComponent(userId)}&order=created_at.desc&limit=1`,
        { method: 'GET', headers }
      );

      if (!baselineResponse.ok) {
        resolve({ skipped: `http-${baselineResponse.status}` });
        return;
      }

      const baselineRows = await baselineResponse.json();
      if (Array.isArray(baselineRows) && baselineRows.length > 0) {
        kvSet(KEYS.lastSeen, baselineRows[0].created_at);
      }
      resolve({ baselined: true });
      return;
    }

    const response = await fetch(
      `${baseUrl}/rest/v1/notifications?select=id,actor_name,message,created_at&user_id=eq.${encodeURIComponent(userId)}&created_at=gt.${encodeURIComponent(lastSeen)}&order=created_at.asc&limit=10`,
      { method: 'GET', headers }
    );

    if (!response.ok) {
      resolve({ skipped: `http-${response.status}` });
      return;
    }

    const rows = await response.json();
    if (!Array.isArray(rows) || rows.length === 0) {
      resolve({ skipped: 'none' });
      return;
    }

    for (let index = 0; index < rows.length; index += 1) {
      const notification = rows[index];
      try {
        CapacitorNotifications.schedule([
          {
            id: (Date.now() + index) % 2147483647,
            title: 'BioSight',
            body: `${notification.actor_name ? `${notification.actor_name} ` : ''}${notification.message || 'New activity on BioSight'}`,
            autoCancel: true,
          },
        ]);
      } catch (notifyError) {
        // Keep going so one bad notification does not block the rest.
      }
      kvSet(KEYS.lastSeen, notification.created_at);
    }

    resolve({ notified: rows.length });
  } catch (err) {
    reject(err);
  }
});
