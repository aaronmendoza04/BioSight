'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { createAppSupabaseClient } from '../../utils/supabaseClient';
import useRealtimeRefresh from '../../hooks/useRealtimeRefresh';
import { ArrowLeft, Heart, MessageCircle, Bell, Info, CheckCircle2, Activity as ActivityIcon, Map as MapIcon, MessageSquare as MessageSquareIcon, User as UserIcon } from 'lucide-react';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const [supabase] = useState(() => createAppSupabaseClient());

  const fetchNotifications = async (showLoader = true) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      if (showLoader) setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Failed to fetch notifications:', error);
      if (showLoader) setLoading(false);
      return;
    }

    const rows = data || [];
    setNotifications(rows);

    const unreadIds = rows.filter((notif) => !notif.is_read).map((notif) => notif.id);
    if (unreadIds.length > 0) {
      const { error: updateError } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .in('id', unreadIds);
      if (updateError) console.error('Failed to mark notifications read:', updateError);
    }

    if (showLoader) setLoading(false);
  };

  useEffect(() => {
    fetchNotifications();
  }, [supabase]);

  useRealtimeRefresh({
    supabase,
    channelName: 'notifications-page-live',
    tables: ['notifications'],
    onChange: () => fetchNotifications(false),
  });

  const unreadNotifications = notifications.filter((notif) => !notif.is_read).length;

  const getIconInfo = (type) => {
    switch (type) {
      case 'like':
        return { icon: <Heart size={20} className="text-rose-500" />, bg: 'bg-rose-50 dark:bg-rose-500/10' };
      case 'comment':
        return { icon: <MessageCircle size={20} className="text-blue-500" />, bg: 'bg-blue-50 dark:bg-blue-500/10' };
      case 'post_approved':
        return { icon: <CheckCircle2 size={20} className="text-emerald-500" />, bg: 'bg-emerald-50 dark:bg-emerald-500/10' };
      case 'system':
        return { icon: <Info size={20} className="text-amber-500" />, bg: 'bg-amber-50 dark:bg-amber-500/10' };
      default:
        return { icon: <Bell size={20} className="text-emerald-500" />, bg: 'bg-emerald-50 dark:bg-emerald-500/10' };
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-stone-50 pb-32 font-sans text-slate-800 selection:bg-emerald-500/30 transition-colors duration-500 dark:bg-slate-950 dark:text-white">
      <div className="pointer-events-none fixed left-[-10%] top-[18%] h-[45%] w-[45%] rounded-full bg-emerald-400/10 blur-[120px] dark:bg-emerald-500/5" />
      <div className="pointer-events-none fixed bottom-[12%] right-[-5%] h-[38%] w-[38%] rounded-full bg-green-500/10 blur-[120px] dark:bg-lime-500/5" />

      <header className="relative overflow-hidden rounded-b-[2.5rem] bg-gradient-to-br from-emerald-900 via-emerald-700 to-green-600 px-4 pb-20 pt-6 text-white shadow-xl shadow-emerald-900/20 sm:px-6">
        <div className="pointer-events-none absolute -right-10 -top-12 h-48 w-48 rounded-full bg-lime-300/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-8 h-40 w-40 rounded-full bg-white/10 blur-2xl" />

        <div className="relative z-10 mx-auto max-w-3xl">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Link href="/dashboard">
                <button
                  aria-label="Back to dashboard"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-md transition-all duration-300 hover:scale-105 hover:bg-white/20"
                >
                  <ArrowLeft size={20} strokeWidth={2.5} />
                </button>
              </Link>
              <h1 className="text-2xl font-black tracking-tight">Notifications</h1>
            </div>
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.12em] text-emerald-50 backdrop-blur-md">
              {unreadNotifications} unread
            </span>
          </div>
        </div>
      </header>

      <main className="relative z-20 mx-auto -mt-10 max-w-3xl space-y-5 px-4 pb-28 sm:px-6">
        <section className="animate-in fade-in slide-in-from-bottom-4 rounded-[2rem] border border-white/70 bg-white/90 p-5 shadow-xl shadow-slate-200/50 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/85 dark:shadow-black/20">
          <p className="text-[10px] font-black uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
            BioSight Alerts
          </p>
          <h2 className="mt-1 text-xl font-black tracking-tight text-slate-800 dark:text-white">
            {loading
              ? 'Loading your alerts…'
              : unreadNotifications > 0
                ? `${unreadNotifications} unread notification${unreadNotifications === 1 ? '' : 's'}`
                : 'All caught up!'}
          </h2>
          <p className="mt-1 text-sm font-medium text-slate-500 dark:text-slate-400">
            {unreadNotifications > 0
              ? 'You have fresh field updates and community activity waiting for you.'
              : 'When explorers interact with your posts, you’ll see it here.'}
          </p>
        </section>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 opacity-70">
            <div className="mb-4 h-10 w-10 animate-spin rounded-full border-4 border-emerald-500/30 border-t-emerald-500" />
          </div>
        ) : notifications.length > 0 ? (
          <div className="space-y-3">
            {notifications.map((notif, index) => {
              const { icon, bg } = getIconInfo(notif.type);

              return (
                <Link
                  key={notif.id}
                  href={notif.post_id ? `/community#post-${notif.post_id}` : '/community'}
                  className={`group block animate-in fade-in slide-in-from-bottom-4 rounded-[2rem] border p-4 shadow-sm backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${
                    notif.is_read
                      ? 'border-white bg-white/90 dark:border-slate-800 dark:bg-slate-900/85'
                      : 'border-emerald-100 bg-white dark:border-emerald-500/30 dark:bg-slate-900'
                  }`}
                  style={{ animationDelay: `${Math.min(index * 50, 350)}ms` }}
                >
                  <div className="flex items-start gap-4">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110 ${bg}`}
                    >
                      {icon}
                    </div>

                    <div className="min-w-0 flex-1 pt-0.5">
                      <p className="text-sm font-medium leading-snug text-slate-700 dark:text-slate-200">
                        <span className="mr-1 font-bold text-slate-900 dark:text-white">{notif.actor_name}</span>
                        {notif.message}
                      </p>
                      <span className="mt-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        {new Date(notif.created_at).toLocaleDateString()} ·{' '}
                        {new Date(notif.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    {!notif.is_read && (
                      <div className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-[2rem] border border-dashed border-emerald-200 bg-white/70 px-6 py-16 text-center backdrop-blur-md dark:border-emerald-500/20 dark:bg-slate-900/70">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-500 dark:bg-emerald-500/10 dark:text-emerald-400">
              <Bell size={28} />
            </div>
            <p className="text-lg font-black text-slate-800 dark:text-white">You&apos;re all caught up!</p>
            <p className="mt-1 max-w-[220px] text-sm font-medium text-slate-500 dark:text-slate-400">
              When explorers interact with your posts, you&apos;ll see it here.
            </p>
          </div>
        )}
      </main>

      <div className="pointer-events-none fixed bottom-0 left-0 z-50 w-full px-4 pb-5 sm:px-6">
        <nav className="pointer-events-auto mx-auto flex max-w-md items-center justify-between rounded-full border border-white/40 bg-white/90 p-2 shadow-2xl shadow-slate-900/10 backdrop-blur-xl transition-all duration-300 dark:border-slate-800/80 dark:bg-slate-900/90">
          <NavPill href="/dashboard" icon={ActivityIcon} label="Home" active />
          <NavPill href="/map" icon={MapIcon} label="Map" />
          <NavPill href="/chat" icon={MessageSquareIcon} label="Chat" />
          <NavPill href="/profile" icon={UserIcon} label="Profile" />
        </nav>
      </div>
    </div>
  );
}

function NavPill({ href, icon: Icon, label, active }) {
  return (
    <Link
      href={href}
      className={`flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-3 outline-none transition-all duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] ${
        active
          ? 'bg-gradient-to-r from-emerald-600 to-green-600 text-white shadow-md shadow-emerald-500/25'
          : 'text-slate-400 hover:bg-slate-50 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300'
      }`}
    >
      <Icon
        size={20}
        strokeWidth={active ? 2.5 : 2}
        className={active ? 'animate-in zoom-in duration-300' : ''}
      />
      {active && (
        <span className="animate-in fade-in slide-in-from-left-2 text-sm font-bold tracking-wide duration-300">
          {label}
        </span>
      )}
    </Link>
  );
}
