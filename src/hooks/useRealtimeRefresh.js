'use client';

import { useEffect, useRef } from 'react';

/**
 * Subscribes a screen to Supabase Realtime and calls onChange whenever one of
 * the listed tables changes. onChange is usually an existing fetch/load
 * function on the page.
 *
 * Usage:
 * useRealtimeRefresh({
 *   supabase,
 *   channelName: 'admin-verification',
 *   tables: ['sightings'],
 *   onChange: fetchPendingSightings,
 * });
 *
 * Optional filters:
 * tables={[
 *   { table: 'class_enrollments', filter: `class_id=eq.${classId}` },
 *   { table: 'class_materials' },
 * ]}
 *
 * The hook also refreshes when the tab becomes visible again or the device
 * reconnects, which covers changes missed while the app was offline.
 */
export default function useRealtimeRefresh({
  supabase,
  channelName,
  tables = [],
  onChange,
  enabled = true,
  debounceMs = 350,
}) {
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const tableKey = tables
    .map((entry) =>
      typeof entry === 'string'
        ? entry
        : `${entry.table}:${entry.filter || '*'}`
    )
    .join('|');

  useEffect(() => {
    if (!enabled || !supabase || !channelName || !tableKey) {
      return undefined;
    }

    let disposed = false;
    let refreshTimer = null;

    const refresh = () => {
      if (disposed) return;
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        onChangeRef.current?.();
      }, debounceMs);
    };

    const channel = supabase.channel(channelName);

    tables.forEach((entry) => {
      const table = typeof entry === 'string' ? entry : entry.table;
      const filter = typeof entry === 'string' ? undefined : entry.filter;

      channel.on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table,
          ...(filter ? { filter } : {}),
        },
        refresh
      );
    });

    channel.subscribe();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    const handleOnline = () => refresh();

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('online', handleOnline);

    return () => {
      disposed = true;
      if (refreshTimer) clearTimeout(refreshTimer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', handleOnline);
      supabase.removeChannel(channel);
    };
  }, [supabase, channelName, tableKey, enabled, debounceMs]);
}
