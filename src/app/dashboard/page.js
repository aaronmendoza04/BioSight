'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Camera, Map, MessageSquare, User, Activity, Search, ChevronRight,
  ScanLine, Compass, Sparkles, Upload, BookOpen, Target, MapPin, Bell,
  Settings, Heart, Users, ArrowUpRight, Award, X, Clock, Check, ShieldCheck,
  BookMarked,
} from 'lucide-react';
import { isCommunityPost } from '../../utils/community';
import useRealtimeRefresh from '../../hooks/useRealtimeRefresh';
import { createAppSupabaseClient } from '../../utils/supabaseClient';

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [sightings, setSightings] = useState([]);
  const [pendingCommunityPosts, setPendingCommunityPosts] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [learningCompletedToday, setLearningCompletedToday] = useState(0);

  // Use the same client as the login page and NativeOAuthBridge so the session
  // created by an OAuth exchange is visible here immediately.
  const [supabase] = useState(() => createAppSupabaseClient());

  const fetchDashboardData = async (showLoader = true) => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const currentUser = session?.user;

      if (currentUser) {
        setUser(currentUser);

        const [
          { data },
          { count: unreadCount },
          { data: userProgress },
          { data: speciesProgressRows },
        ] = await Promise.all([
          supabase
            .from('sightings')
            .select('*')
            .eq('user_id', currentUser.id)
            .order('created_at', { ascending: false }),
          supabase
            .from('notifications')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', currentUser.id)
            .eq('is_read', false),
          supabase
            .from('user_progress')
            .select('*')
            .eq('user_id', currentUser.id),
          supabase
            .from('species_lesson_progress')
            .select('is_completed, completed_at')
            .eq('user_id', currentUser.id),
        ]);

        const rows = data || [];
        const scanRows = rows.filter((sighting) => !isCommunityPost(sighting));
        const communityRows = rows.filter((sighting) => isCommunityPost(sighting));

        setSightings(scanRows);
        setPendingCommunityPosts(
          communityRows.filter((post) => post.status === 'Pending').length
        );
        setUnreadNotifications(unreadCount || 0);
        setLearningCompletedToday(
          [...(userProgress || []), ...(speciesProgressRows || [])].filter(
            (item) =>
              item.is_completed &&
              item.completed_at &&
              new Date(item.completed_at).toDateString() ===
                new Date().toDateString()
          ).length
        );
      }
    } catch (error) {
      console.error('Could not load the dashboard:', error);
    } finally {
      if (showLoader) setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    // The WebView can pause network work while it resumes from Chrome. Never
    // leave the skeleton on screen forever if the first fetch stalls.
    const watchdog = window.setTimeout(() => {
      if (active) setLoading(false);
    }, 8000);

    fetchDashboardData().finally(() => {
      if (!active) return;
      window.clearTimeout(watchdog);
      setLoading(false);
    });

    return () => {
      active = false;
      window.clearTimeout(watchdog);
    };
    // The first load should run once per client, not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supabase]);

  useRealtimeRefresh({
    supabase,
    channelName: 'student-dashboard-live',
    enabled: Boolean(user?.id),
    tables: [
      { table: 'sightings', filter: `user_id=eq.${user?.id}` },
      { table: 'notifications', filter: `user_id=eq.${user?.id}` },
      { table: 'user_progress', filter: `user_id=eq.${user?.id}` },
      { table: 'species_lesson_progress', filter: `user_id=eq.${user?.id}` },
    ],
    onChange: () => fetchDashboardData(false),
  });

  const userName = user?.user_metadata?.full_name || 'Bio Explorer';
  const firstName = userName.split(' ')[0] || 'Explorer';
  const totalScans = sightings.length;
  const currentLevel = Math.floor(totalScans / 5) + 1;
  const scansIntoLevel = totalScans % 5;
  const progressPercent = (scansIntoLevel / 5) * 100;

  const todayScans = sightings.filter(
    (sighting) =>
      sighting.created_at &&
      new Date(sighting.created_at).toDateString() === new Date().toDateString()
  ).length;
  const dailyScanProgress = Math.min(100, (todayScans / 2) * 100);
  const dailyScanDone = todayScans >= 2;
  const learningDailyProgress = Math.min(100, learningCompletedToday * 100);
  const learningDailyDone = learningCompletedToday >= 1;

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredSightings = normalizedQuery
    ? sightings.filter((sighting) =>
        [
          sighting.common_name,
          sighting.scientific_name,
          sighting.location,
          sighting.status,
          sighting.danger_level,
        ].some((value) =>
          String(value || '')
            .toLowerCase()
            .includes(normalizedQuery)
        )
      )
    : sightings;
  const recentSightings = filteredSightings.slice(0, 5);

  if (loading) {
    return (
      <div className="min-h-screen w-full overflow-x-hidden bg-stone-50 dark:bg-slate-950">
        <div className="h-72 rounded-b-[2.5rem] bg-gradient-to-br from-emerald-900 via-emerald-700 to-green-600" />
        <div className="mx-auto -mt-20 max-w-3xl space-y-4 px-4 sm:px-6">
          <div className="h-44 animate-pulse rounded-[2rem] bg-white/80 dark:bg-slate-900/80" />
          <div className="h-14 animate-pulse rounded-full bg-white/80 dark:bg-slate-900/80" />
          <div className="grid grid-cols-2 gap-3">
            {[0, 1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-28 animate-pulse rounded-[1.75rem] bg-white/80 dark:bg-slate-900/80"
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-stone-50 pb-32 font-sans text-slate-800 selection:bg-emerald-500/30 transition-colors duration-500 dark:bg-slate-950 dark:text-white">
      <div className="pointer-events-none fixed left-[-10%] top-[15%] h-[50%] w-[50%] rounded-full bg-emerald-400/10 blur-[120px] dark:bg-emerald-500/5" />
      <div className="pointer-events-none fixed bottom-[10%] right-[-5%] h-[40%] w-[40%] rounded-full bg-green-500/10 blur-[120px] dark:bg-lime-500/5" />

      {/* HERO */}
      <header className="relative overflow-hidden rounded-b-[2.5rem] bg-gradient-to-br from-emerald-900 via-emerald-700 to-green-600 px-4 pb-28 pt-6 text-white shadow-xl shadow-emerald-900/20 sm:px-6">
        <div className="pointer-events-none absolute -right-10 -top-12 h-48 w-48 rounded-full bg-lime-300/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-8 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute right-24 top-24 h-24 w-24 rounded-full bg-emerald-300/10 blur-xl" />

        <div className="relative z-10 mx-auto max-w-3xl">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-emerald-50 backdrop-blur-md">
                <MapPin size={12} /> Mindoro Ecosystems
              </span>
              <h1 className="mt-2 truncate text-3xl font-black tracking-tight sm:text-4xl">
                Hi, {firstName}
              </h1>
              <p className="mt-1 text-sm font-medium text-emerald-100/85">
                Your field journal, discoveries, and next adventure.
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Link
                href="/notifications"
                aria-label="Notifications"
                className="relative flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-md transition-all duration-300 hover:scale-105 hover:bg-white/20"
              >
                <Bell size={18} strokeWidth={2.5} />
                {unreadNotifications > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full border-2 border-emerald-700 bg-rose-500 px-1 text-[9px] font-black leading-none text-white">
                    {unreadNotifications > 9 ? '9+' : unreadNotifications}
                  </span>
                )}
              </Link>

              <Link
                href="/settings"
                aria-label="Settings"
                className="group flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-md transition-all duration-300 hover:scale-105 hover:bg-white/20"
              >
                <Settings
                  size={18}
                  strokeWidth={2.5}
                  className="transition-transform duration-500 group-hover:rotate-90"
                />
              </Link>

              <Link
                href="/profile"
                aria-label="View profile"
                className="group flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-md transition-all duration-300 hover:scale-105 hover:bg-white/20"
              >
                {user?.user_metadata?.avatar_url ? (
                  <img
                    src={user.user_metadata.avatar_url}
                    alt={`${userName} profile`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User size={18} strokeWidth={2.5} />
                )}
              </Link>
            </div>
          </div>

          <div className="mt-3 rounded-3xl border border-white/20 bg-white/10 p-3.5 backdrop-blur-md">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-lime-200">
                <Award size={20} strokeWidth={2.5} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-3 text-[10px] font-black uppercase tracking-[0.14em]">
                  <span>Level {currentLevel}</span>
                  <span className="text-emerald-100">
                    {scansIntoLevel}/5 to next level
                  </span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-black/15 shadow-inner">
                  <div
                    className="relative h-full rounded-full bg-gradient-to-r from-lime-300 to-white transition-all duration-1000 ease-out"
                    style={{ width: `${progressPercent}%` }}
                  >
                    <div className="absolute inset-0 animate-pulse rounded-full bg-white/30" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="relative z-20 mx-auto -mt-20 max-w-3xl space-y-6 px-4 pb-10 sm:px-6">
        {/* SCAN CTA */}
        <section className="animate-in zoom-in-95 duration-500">
          <div className="rounded-[2rem] border border-white/70 bg-white/90 p-3 shadow-xl shadow-slate-200/50 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/85 dark:shadow-black/20">
            <Link
              href="/scanner"
              className="group relative block overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-emerald-600 via-emerald-600 to-green-500 p-5 text-white shadow-lg shadow-emerald-500/20"
            >
              <div className="pointer-events-none absolute -right-6 -top-8 h-32 w-32 rounded-full bg-lime-300/20 blur-2xl transition-transform duration-700 group-hover:scale-125" />
              <div className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-1000 group-hover:translate-x-full" />

              <div className="relative z-10 flex items-center justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[9px] font-black uppercase tracking-[0.14em] text-emerald-50">
                    <Sparkles size={11} /> AI-powered ID
                  </span>
                  <h2 className="mt-2 text-2xl font-black tracking-tight">
                    Scan a species
                  </h2>
                  <p className="mt-1 text-sm font-medium text-emerald-50/85">
                    Point, capture, and identify wildlife instantly.
                  </p>
                </div>
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[1.3rem] border border-white/20 bg-white/15 text-white shadow-inner backdrop-blur-md transition-transform duration-500 group-hover:rotate-6 group-hover:scale-110">
                  <ScanLine size={30} strokeWidth={2.5} />
                </div>
              </div>
            </Link>

            <div className="mt-2.5 grid grid-cols-2 gap-2.5">
              <Link
                href="/scanner"
                className="flex items-center justify-center gap-2 rounded-2xl bg-slate-100/80 py-3 text-sm font-bold text-slate-600 transition-all hover:bg-emerald-50 hover:text-emerald-700 active:scale-[0.98] dark:bg-slate-800/70 dark:text-slate-300 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-400"
              >
                <Camera size={17} strokeWidth={2.5} /> Live Cam
              </Link>
              <Link
                href="/scanner"
                className="flex items-center justify-center gap-2 rounded-2xl bg-slate-100/80 py-3 text-sm font-bold text-slate-600 transition-all hover:bg-emerald-50 hover:text-emerald-700 active:scale-[0.98] dark:bg-slate-800/70 dark:text-slate-300 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-400"
              >
                <Upload size={17} strokeWidth={2.5} /> Upload photo
              </Link>
            </div>
          </div>
        </section>

        {/* SEARCH */}
        <div className="group relative animate-in fade-in slide-in-from-bottom-4 duration-500 delay-100">
          <Search
            size={18}
            strokeWidth={2.5}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-emerald-500"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search your sightings, species, or places..."
            className="w-full rounded-full border border-white/70 bg-white/90 py-3.5 pl-11 pr-11 text-sm font-semibold text-slate-800 shadow-sm outline-none transition-all placeholder:text-slate-400 hover:shadow-md focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/15 dark:border-slate-800 dark:bg-slate-900/80 dark:text-white dark:placeholder:text-slate-500"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-slate-100 text-slate-400 transition hover:bg-slate-200 hover:text-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700 dark:hover:text-slate-200"
            >
              <X size={14} strokeWidth={2.5} />
            </button>
          )}
        </div>

        {/* QUICK TOOLS */}
        <section className="animate-in fade-in slide-in-from-bottom-4 duration-500 delay-200">
          <div className="mb-3 flex items-end justify-between px-1">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
                Explore
              </p>
              <h2 className="text-lg font-black tracking-tight">Quick tools</h2>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Your toolkit
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <ToolCard
              href="/map"
              icon={Map}
              label="Wildlife Map"
              desc="View sightings"
              styleClasses="bg-gradient-to-br from-emerald-500 to-teal-600 text-white border-transparent shadow-emerald-500/20"
              iconClasses="bg-white/20 text-white backdrop-blur-sm"
            />
            <ToolCard
              href="/education"
              icon={BookOpen}
              label="Academy"
              desc="Master ecology"
              styleClasses="border-white/70 bg-white/90 text-slate-800 shadow-slate-200/40 dark:border-slate-800 dark:bg-slate-900/80 dark:text-white dark:shadow-black/20"
              iconClasses="bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400"
            />
            <ToolCard
              href="/community"
              icon={Users}
              label="Community"
              desc="Connect & share"
              styleClasses="bg-gradient-to-br from-teal-500 to-emerald-600 text-white border-transparent shadow-teal-500/20"
              iconClasses="bg-white/20 text-white backdrop-blur-sm"
            />
            <ToolCard
              href="/downloads"
              icon={BookMarked}
              label="Offline"
              desc="Saved field courses"
              styleClasses="bg-gradient-to-br from-emerald-800 to-slate-900 text-white border-transparent shadow-emerald-900/20"
              iconClasses="bg-white/20 text-white backdrop-blur-sm"
            />
            <ToolCard
              href="/donate"
              icon={Heart}
              label="Support Us"
              desc="Fund operations"
              styleClasses="bg-gradient-to-br from-amber-500 to-orange-500 text-white border-transparent shadow-orange-500/20"
              iconClasses="bg-white/20 text-white backdrop-blur-sm"
            />
          </div>
        </section>

        {/* COMMUNITY PULSE */}
        <Link
          href="/community"
          className="group relative block overflow-hidden rounded-[2rem] border border-emerald-100 bg-white/90 p-4 shadow-lg shadow-slate-200/40 backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-xl hover:shadow-emerald-500/10 dark:border-emerald-500/20 dark:bg-slate-900/80 dark:shadow-black/20 dark:hover:border-emerald-500/30"
        >
          <div className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-emerald-400/15 blur-2xl transition-transform duration-700 group-hover:scale-125" />
          <div className="relative z-10 flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/20">
              <Users size={24} strokeWidth={2.5} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[10px] font-black uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
                  BioSight Community
                </p>
                {pendingCommunityPosts > 0 && (
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-amber-600 dark:bg-amber-500/10 dark:text-amber-300">
                    {pendingCommunityPosts} pending
                  </span>
                )}
              </div>
              <h3 className="mt-0.5 text-lg font-black tracking-tight text-slate-800 dark:text-white">
                Stories from the field
              </h3>
              <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                {pendingCommunityPosts > 0
                  ? 'Your community post is waiting for admin review.'
                  : 'Share a field note or see what explorers are posting.'}
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 transition-colors group-hover:bg-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:group-hover:bg-emerald-500/20">
              <ArrowUpRight size={18} strokeWidth={2.5} />
            </div>
          </div>
        </Link>

        {/* DAILY EXPEDITIONS */}
        <section className="animate-in fade-in slide-in-from-bottom-4 duration-500 delay-300">
          <div className="mb-3 flex items-end justify-between px-1">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
                Today
              </p>
              <h2 className="flex items-center gap-2 text-lg font-black tracking-tight">
                <Target size={19} className="text-emerald-500" strokeWidth={2.5} />
                Daily expeditions
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-slate-400 shadow-sm dark:bg-slate-900">
              <Clock size={11} /> Resets daily
            </span>
          </div>

          <div className="space-y-5 rounded-[2rem] border border-white bg-white/90 p-5 shadow-lg shadow-slate-200/40 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-black/20">
            <ExpeditionRow
              href="/scanner"
              icon={ScanLine}
              label="Scan 2 new species today"
              value={`${Math.min(todayScans, 2)}/2`}
              progress={dailyScanProgress}
              done={dailyScanDone}
            />
            <ExpeditionRow
              href="/education"
              icon={BookOpen}
              label="Complete a learning module today"
              value={`${Math.min(learningCompletedToday, 1)}/1`}
              progress={learningDailyProgress}
              tone="green"
              done={learningDailyDone}
            />
          </div>
        </section>

        {/* RECENT DISCOVERIES */}
        <section className="animate-in fade-in slide-in-from-bottom-4 duration-500 delay-400">
          <div className="mb-3 flex items-end justify-between px-1">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
                Journal
              </p>
              <h2 className="flex items-center gap-2 text-lg font-black tracking-tight">
                {normalizedQuery ? (
                  <>
                    <Search size={19} className="text-emerald-500" strokeWidth={2.5} />
                    Search results
                  </>
                ) : (
                  <>
                    <Compass size={19} className="text-emerald-500" strokeWidth={2.5} />
                    Recent discoveries
                  </>
                )}
              </h2>
            </div>
            <Link
              href="/profile"
              className="group inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-emerald-600 transition-colors hover:text-emerald-700 dark:text-emerald-400"
            >
              Archive
              <ChevronRight
                size={14}
                strokeWidth={2.5}
                className="transition-transform group-hover:translate-x-0.5"
              />
            </Link>
          </div>

          {recentSightings.length > 0 ? (
            <div className="space-y-3">
              {recentSightings.map((animal) => (
                <Link
                  href={`/sighting?id=${animal.sighting_id || animal.id}`}
                  key={animal.sighting_id || animal.id}
                  className="group flex items-center gap-3.5 rounded-[1.75rem] border border-white bg-white/90 p-3 shadow-sm backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-500/10 active:scale-[0.99] dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-black/20 dark:hover:border-emerald-500/30"
                >
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-slate-200/60 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
                    {animal.image_url ? (
                      <img
                        src={animal.image_url}
                        alt={animal.common_name || 'Wildlife sighting'}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-slate-300 dark:text-slate-600">
                        <Camera size={20} />
                      </div>
                    )}
                    {animal.status === 'Verified' && (
                      <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm">
                        <ShieldCheck size={11} strokeWidth={2.5} />
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-black text-slate-800 transition-colors group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-400">
                      {animal.common_name || 'Unknown species'}
                    </h3>
                    <p className="truncate text-[11px] font-medium italic text-slate-400">
                      {animal.scientific_name || 'Unidentified'}
                    </p>
                    <div className="mt-1 flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                      <MapPin size={9} className="shrink-0 text-emerald-500" />
                      <span className="max-w-[110px] truncate">
                        {animal.location || 'Local habitat'}
                      </span>
                      <span className="text-slate-300 dark:text-slate-600">·</span>
                      <span>
                        {animal.created_at
                          ? new Date(animal.created_at).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                            })
                          : 'Just now'}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1.5 pr-1">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[8px] font-black uppercase tracking-wider ${
                        animal.danger_level === 'Safe'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'
                          : 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300'
                      }`}
                    >
                      {animal.danger_level || 'UNK'}
                    </span>
                    <span className="text-[10px] font-black text-emerald-500">
                      +10 XP
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-[2rem] border border-dashed border-emerald-200 bg-white/70 px-6 py-10 text-center shadow-sm backdrop-blur-md dark:border-emerald-500/20 dark:bg-slate-900/60">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-500 dark:bg-emerald-500/10 dark:text-emerald-400">
                <Camera size={24} strokeWidth={2.5} />
              </div>
              <h3 className="text-base font-black text-slate-800 dark:text-white">
                {searchQuery ? 'No sightings match your search' : 'Your field journal is waiting'}
              </h3>
              <p className="mx-auto mt-1 max-w-xs text-sm font-medium text-slate-500 dark:text-slate-400">
                {searchQuery
                  ? 'Try a different species, place, or status.'
                  : 'Scan your first species to start building your discovery log.'}
              </p>
              {!searchQuery && (
                <Link
                  href="/scanner"
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald-500/20 transition-all hover:scale-105"
                >
                  <ScanLine size={16} strokeWidth={2.5} /> Scan now
                </Link>
              )}
            </div>
          )}
        </section>
      </main>

      {/* BOTTOM NAVIGATION */}
      <div className="pointer-events-none fixed bottom-0 left-0 z-50 w-full px-4 pb-5 sm:px-6">
        <nav className="pointer-events-auto mx-auto flex max-w-md items-center justify-between rounded-full border border-white/40 bg-white/90 p-2 shadow-2xl shadow-slate-900/10 backdrop-blur-xl transition-all duration-300 dark:border-slate-800/80 dark:bg-slate-900/90">
          <NavPill href="/dashboard" icon={Activity} label="Home" active />
          <NavPill href="/map" icon={Map} label="Map" />
          <NavPill href="/chat" icon={MessageSquare} label="Chat" />
          <NavPill href="/profile" icon={User} label="Profile" />
        </nav>
      </div>
    </div>
  );
}

function ToolCard({ href, icon: Icon, label, desc, styleClasses, iconClasses }) {
  return (
    <Link href={href} className="group block h-full outline-none">
      <div
        className={`relative h-full overflow-hidden rounded-[1.75rem] border p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg active:scale-[0.98] ${styleClasses}`}
      >
        <div className="absolute -right-6 -top-8 h-24 w-24 rounded-full bg-white/10 blur-2xl transition-transform duration-700 group-hover:scale-150" />
        <div
          className={`relative z-10 mb-4 flex h-11 w-11 items-center justify-center rounded-2xl shadow-sm transition-transform duration-300 group-hover:scale-110 ${iconClasses}`}
        >
          <Icon size={21} strokeWidth={2.5} />
        </div>
        <h3 className="relative z-10 text-[15px] font-black tracking-tight">
          {label}
        </h3>
        <p className="relative z-10 mt-0.5 text-[10px] font-bold uppercase tracking-widest opacity-70">
          {desc}
        </p>
      </div>
    </Link>
  );
}

function ExpeditionRow({
  href,
  icon: Icon,
  label,
  value,
  progress,
  tone = 'emerald',
  done = false,
}) {
  const isGreen = tone === 'green';
  const content = (
    <div className="flex items-center gap-3">
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
          isGreen
            ? 'bg-green-50 text-green-600 dark:bg-green-500/10 dark:text-green-400'
            : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400'
        }`}
      >
        {done ? (
          <Check size={17} strokeWidth={2.5} />
        ) : (
          <Icon size={17} strokeWidth={2.5} />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-sm font-bold text-slate-700 dark:text-slate-200">
            {label}
          </span>
          <span className="text-[11px] font-black text-emerald-500">{value}</span>
        </div>
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100 shadow-inner dark:bg-slate-800">
          <div
            className={`h-full rounded-full bg-gradient-to-r transition-all duration-1000 ease-out ${
              isGreen
                ? 'from-green-400 to-emerald-500'
                : 'from-emerald-400 to-teal-500'
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );

  const className = `group flex items-center gap-3 rounded-[1.75rem] border border-slate-100 bg-white/80 p-3 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-500/10 dark:border-slate-800 dark:bg-slate-900/80 dark:hover:border-emerald-500/30 ${
    href ? 'block' : ''
  }`;

  if (href) {
    return (
      <Link href={href} className={className}>
        {content}
      </Link>
    );
  }

  return <div className={className}>{content}</div>;
}

function NavPill({ href, icon: Icon, label, active }) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-2 rounded-full px-4 py-3 outline-none transition-all duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] ${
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
