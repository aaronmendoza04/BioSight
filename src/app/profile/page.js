'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, Camera, Leaf, LogOut, Lock, MapPin, Activity, Map,
  MessageSquare, User, Sparkles, Trophy, Search, X, LayoutGrid, List,
  Settings, Share2, Users, ShieldCheck, Clock, Target, CheckCircle2,
  ChevronRight, Award,
} from 'lucide-react';
import { createAppSupabaseClient } from '../../utils/supabaseClient';
import { isCommunityPost } from '../../utils/community';

const STAT_TONES = {
  emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400',
  green: 'bg-green-50 text-green-600 dark:bg-green-500/10 dark:text-green-400',
  sky: 'bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400',
  violet: 'bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400',
};

const LOG_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'verified', label: 'Verified' },
  { id: 'pending', label: 'Pending' },
  { id: 'safe', label: 'Safe' },
  { id: 'danger', label: 'Danger' },
];

const ACHIEVEMENT_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'unlocked', label: 'Unlocked' },
  { id: 'locked', label: 'Locked' },
];

function formatDate(value) {
  if (!value) return 'Just now';
  return new Date(value).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatMonthYear(value) {
  if (!value) return 'New explorer';
  return new Date(value).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });
}

function statusTone(status) {
  if (status === 'Verified') {
    return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300';
  }
  if (status === 'Rejected') {
    return 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300';
  }
  return 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300';
}

export default function ProfilePage() {
  const router = useRouter();
  const [supabase] = useState(() => createAppSupabaseClient());
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [collections, setCollections] = useState([]);
  const [communityPosts, setCommunityPosts] = useState([]);
  const [progress, setProgress] = useState([]);
  const [speciesProgress, setSpeciesProgress] = useState([]);
  const [speciesBadges, setSpeciesBadges] = useState([]);
  const [classCount, setClassCount] = useState(0);
  const [shareNotice, setShareNotice] = useState('');
  const [logSearch, setLogSearch] = useState('');
  const [logFilter, setLogFilter] = useState('all');
  const [logSort, setLogSort] = useState('newest');
  const [logView, setLogView] = useState('grid');
  const [visibleCount, setVisibleCount] = useState(8);
  const [achievementFilter, setAchievementFilter] = useState('all');
  const [selectedAchievement, setSelectedAchievement] = useState(null);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState(null);

  useEffect(() => {
    const fetchUserData = async () => {
      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser();

      if (currentUser) {
        setUser(currentUser);

        const classCountQuery =
          currentUser.user_metadata?.role === 'educator'
            ? supabase
                .from('classes')
                .select('id', { count: 'exact', head: true })
                .eq('educator_id', currentUser.id)
            : supabase
                .from('class_enrollments')
                .select('id', { count: 'exact', head: true })
                .eq('user_id', currentUser.id);

        const [
          { data: sightings },
          { data: progressRows },
          { count: enrolledOrTaughtClasses },
          { data: speciesProgressRows },
          { data: speciesBadgeRows },
        ] = await Promise.all([
          supabase
            .from('sightings')
            .select('*')
            .eq('user_id', currentUser.id)
            .order('created_at', { ascending: false }),
          supabase.from('user_progress').select('*').eq('user_id', currentUser.id),
          classCountQuery,
          supabase
            .from('species_lesson_progress')
            .select('species_lesson_id, is_completed, passed, best_score')
            .eq('user_id', currentUser.id),
          supabase
            .from('species_expert_badges')
            .select('id, species_name, badge_name, score, awarded_at')
            .eq('user_id', currentUser.id)
            .order('awarded_at', { ascending: false }),
        ]);

        const rows = sightings || [];
        setCollections(rows.filter((row) => !isCommunityPost(row)));
        setCommunityPosts(rows.filter((row) => isCommunityPost(row)));
        setProgress(progressRows || []);
        setClassCount(enrolledOrTaughtClasses || 0);
        setSpeciesProgress(speciesProgressRows || []);
        setSpeciesBadges(speciesBadgeRows || []);
      }

      setLoading(false);
    };

    fetchUserData();
  }, [supabase]);

  useEffect(() => {
    setVisibleCount(8);
  }, [logSearch, logFilter, logSort]);

  useEffect(() => {
    if (!shareNotice) return undefined;
    const timeout = setTimeout(() => setShareNotice(''), 2600);
    return () => clearTimeout(timeout);
  }, [shareNotice]);

  const handleLogout = async () => {
    if (confirm('Are you sure you want to log out?')) {
      await supabase.auth.signOut();
      router.push('/login');
    }
  };

  const scanCount = collections.length;
  const verifiedScans = collections.filter((item) => item.status === 'Verified').length;
  const uniqueSpecies = new Set(
    collections.map((item) => item.common_name).filter(Boolean)
  ).size;
  const communityPostCount = communityPosts.length;
  const pendingCommunityPosts = communityPosts.filter(
    (post) => post.status === 'Pending'
  ).length;
  const approvedCommunityPosts = communityPosts.filter(
    (post) => post.status === 'Verified'
  ).length;
  const completedMaterials = progress.filter((item) => item.is_completed).length;
  const speciesPassedCount = Math.max(
    speciesProgress.filter((item) => item.passed).length,
    speciesBadges.length
  );
  const perfectScores = progress.filter(
    (item) => Number(item.score) >= 100 || Number(item.high_score) >= 100
  ).length;
  const activeDays = new Set(
    collections
      .map((item) => (item.created_at ? new Date(item.created_at).toDateString() : ''))
      .filter(Boolean)
  ).size;
  const level = Math.floor(scanCount / 5) + 1;
  const scansIntoLevel = scanCount % 5;
  const levelProgress = (scansIntoLevel / 5) * 100;
  const totalXp = scanCount * 10;
  const displayName = user?.user_metadata?.full_name || 'Bio Explorer';
  const avatarUrl = user?.user_metadata?.avatar_url;
  const displayAvatar =
    user?.user_metadata?.avatar_emoji ||
    (displayName || 'B')[0].toUpperCase();
  const role =
    user?.user_metadata?.role === 'educator' ? 'Educator' : 'Explorer';
  const memberSince = formatMonthYear(user?.created_at);

  const achievements = [
    {
      id: 'first',
      title: 'First Discovery',
      icon: '🏆',
      category: 'Discovery',
      description: 'Log your first wildlife sighting.',
      current: scanCount,
      target: 1,
      actionHref: '/scanner',
      actionLabel: 'Scan a species',
    },
    {
      id: 'explorer5',
      title: 'Curious Explorer',
      icon: '🔎',
      category: 'Discovery',
      description: 'Log 5 wildlife sightings.',
      current: scanCount,
      target: 5,
      actionHref: '/scanner',
      actionLabel: 'Keep exploring',
    },
    {
      id: 'explorer10',
      title: 'Field Veteran',
      icon: '🧭',
      category: 'Discovery',
      description: 'Log 10 wildlife sightings.',
      current: scanCount,
      target: 10,
      actionHref: '/scanner',
      actionLabel: 'Keep exploring',
    },
    {
      id: 'species5',
      title: 'Species Collector',
      icon: '🦋',
      category: 'Discovery',
      description: 'Discover 5 unique species.',
      current: uniqueSpecies,
      target: 5,
      actionHref: '/profile',
      actionLabel: 'View collection',
    },
    {
      id: 'species10',
      title: 'Biodiversity Champion',
      icon: '🌿',
      category: 'Discovery',
      description: 'Discover 10 unique species.',
      current: uniqueSpecies,
      target: 10,
      actionHref: '/profile',
      actionLabel: 'View collection',
    },
    {
      id: 'verified3',
      title: 'Trusted Observer',
      icon: '🛡️',
      category: 'Verification',
      description: 'Get 3 sightings verified by BioSight.',
      current: verifiedScans,
      target: 3,
      actionHref: '/profile',
      actionLabel: 'View verified finds',
    },
    {
      id: 'community1',
      title: 'Community Voice',
      icon: '💬',
      category: 'Community',
      description: 'Publish your first approved community post.',
      current: approvedCommunityPosts,
      target: 1,
      actionHref: '/community',
      actionLabel: 'Open community',
    },
    {
      id: 'community5',
      title: 'Storyteller',
      icon: '📖',
      category: 'Community',
      description: 'Publish 5 approved community posts.',
      current: approvedCommunityPosts,
      target: 5,
      actionHref: '/community',
      actionLabel: 'Share a story',
    },
    {
      id: 'learner1',
      title: 'Academy Starter',
      icon: '🎓',
      category: 'Learning',
      description: 'Complete 1 lesson or quiz.',
      current: completedMaterials,
      target: 1,
      actionHref: '/education',
      actionLabel: 'Open Academy',
    },
    {
      id: 'learner5',
      title: 'Knowledge Seeker',
      icon: '📚',
      category: 'Learning',
      description: 'Complete 5 lessons or quizzes.',
      current: completedMaterials,
      target: 5,
      actionHref: '/education',
      actionLabel: 'Open Academy',
    },
    {
      id: 'species_expert',
      title: 'Species Expert',
      icon: '🦎',
      category: 'Learning',
      description: 'Pass a Species Academy quiz with 2 out of 3 correct.',
      current: speciesPassedCount,
      target: 1,
      actionHref: '/education',
      actionLabel: 'Study a species',
    },
    {
      id: 'perfect',
      title: 'Perfect Score',
      icon: '💯',
      category: 'Learning',
      description: 'Earn a perfect quiz score.',
      current: perfectScores,
      target: 1,
      actionHref: '/education',
      actionLabel: 'Take a quiz',
    },
    {
      id: 'streak3',
      title: 'Field Streak',
      icon: '🔥',
      category: 'Milestone',
      description: 'Log sightings on 3 different days.',
      current: activeDays,
      target: 3,
      actionHref: '/scanner',
      actionLabel: 'Scan today',
    },
    {
      id: 'class1',
      title: 'Classroom Explorer',
      icon: '🏫',
      category: 'Learning',
      description: 'Join a BioSight class.',
      current: classCount,
      target: 1,
      actionHref: '/education',
      actionLabel: 'View classes',
    },
    {
      id: 'level5',
      title: 'Level 5 Explorer',
      icon: '⭐',
      category: 'Milestone',
      description: 'Reach explorer level 5.',
      current: level,
      target: 5,
      actionHref: '/scanner',
      actionLabel: 'Earn XP',
    },
  ].map((achievement) => ({
    ...achievement,
    unlocked: achievement.current >= achievement.target,
    progress: Math.min(
      100,
      Math.max(0, (achievement.current / achievement.target) * 100)
    ),
  }));

  const unlockedAchievements = achievements.filter(
    (achievement) => achievement.unlocked
  );
  const nextAchievement = achievements.find((achievement) => !achievement.unlocked);
  const achievementOverall = Math.round(
    (unlockedAchievements.length / achievements.length) * 100
  );
  const sortedAchievements = [...achievements].sort(
    (a, b) =>
      Number(b.unlocked) - Number(a.unlocked) ||
      a.target - b.target ||
      a.title.localeCompare(b.title)
  );
  const filteredAchievements = sortedAchievements.filter((achievement) => {
    if (achievementFilter === 'unlocked') return achievement.unlocked;
    if (achievementFilter === 'locked') return !achievement.unlocked;
    return true;
  });
  const achievementFilterCounts = {
    all: achievements.length,
    unlocked: unlockedAchievements.length,
    locked: achievements.length - unlockedAchievements.length,
  };

  const normalizedLogSearch = logSearch.trim().toLowerCase();
  const filteredCollections = collections.filter((item) => {
    const matchesSearch =
      !normalizedLogSearch ||
      [
        item.common_name,
        item.scientific_name,
        item.location,
        item.status,
        item.danger_level,
      ].some((value) =>
        String(value || '')
          .toLowerCase()
          .includes(normalizedLogSearch)
      );

    const status = item.status || 'Pending';
    const matchesFilter =
      logFilter === 'all' ||
      (logFilter === 'verified' && status === 'Verified') ||
      (logFilter === 'pending' && status === 'Pending') ||
      (logFilter === 'safe' && item.danger_level === 'Safe') ||
      (logFilter === 'danger' && item.danger_level !== 'Safe');

    return matchesSearch && matchesFilter;
  });

  const sortedCollections = [...filteredCollections].sort((a, b) => {
    if (logSort === 'oldest') {
      return new Date(a.created_at || 0) - new Date(b.created_at || 0);
    }
    if (logSort === 'name') {
      return String(a.common_name || '').localeCompare(
        String(b.common_name || '')
      );
    }
    return new Date(b.created_at || 0) - new Date(a.created_at || 0);
  });
  const visibleCollections = sortedCollections.slice(0, visibleCount);

  const scrollToLog = () => {
    if (typeof document !== 'undefined') {
      document
        .getElementById('discovery-log')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const clearLogFilters = () => {
    setLogSearch('');
    setLogFilter('all');
  };

  const openVerifiedLog = () => {
    setLogFilter('verified');
    scrollToLog();
  };

  const handleShareProfile = async () => {
    const summary = `${displayName} on BioSight · Level ${level} · ${scanCount} scans · ${uniqueSpecies} species · ${unlockedAchievements.length} achievements`;

    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title: 'My BioSight profile', text: summary });
        setShareNotice('Profile shared!');
        return;
      }

      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(summary);
        setShareNotice('Profile summary copied!');
        return;
      }

      alert(summary);
    } catch (error) {
      if (error?.name !== 'AbortError') alert(summary);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-50 pb-24 dark:bg-slate-950">
        <div className="h-72 rounded-b-[2.5rem] bg-gradient-to-br from-emerald-900 via-emerald-700 to-green-600" />
        <div className="mx-auto -mt-20 max-w-3xl space-y-4 px-4 sm:px-6">
          <div className="h-56 animate-pulse rounded-[2rem] bg-white/80 dark:bg-slate-900/80" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[0, 1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-28 animate-pulse rounded-[1.5rem] bg-white/80 dark:bg-slate-900/80"
              />
            ))}
          </div>
          <div className="h-48 animate-pulse rounded-[2rem] bg-white/80 dark:bg-slate-900/80" />
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-stone-50 pb-32 font-sans text-slate-800 selection:bg-emerald-500/30 transition-colors duration-500 dark:bg-slate-950 dark:text-white">
      <div className="pointer-events-none fixed left-[-10%] top-[18%] h-[45%] w-[45%] rounded-full bg-emerald-400/10 blur-[120px] dark:bg-emerald-500/5" />
      <div className="pointer-events-none fixed bottom-[12%] right-[-5%] h-[38%] w-[38%] rounded-full bg-green-500/10 blur-[120px] dark:bg-lime-500/5" />

      {shareNotice && (
        <div className="fixed left-1/2 top-4 z-[120] -translate-x-1/2 animate-in fade-in slide-in-from-top-2 rounded-full bg-emerald-600 px-4 py-2 text-xs font-black text-white shadow-lg shadow-emerald-600/30">
          {shareNotice}
        </div>
      )}

      <header className="relative overflow-hidden rounded-b-[2.5rem] bg-gradient-to-br from-emerald-900 via-emerald-700 to-green-600 px-4 pb-24 pt-6 text-white shadow-xl shadow-emerald-900/20 sm:px-6">
        <div className="pointer-events-none absolute -right-10 -top-12 h-48 w-48 rounded-full bg-lime-300/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-8 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute right-24 top-24 h-24 w-24 rounded-full bg-emerald-300/10 blur-xl" />

        <div className="relative z-10 mx-auto max-w-3xl">
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/dashboard"
              aria-label="Back to dashboard"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-md transition-all duration-300 hover:scale-105 hover:bg-white/20"
            >
              <ArrowLeft size={20} strokeWidth={2.5} />
            </Link>

            <span className="hidden text-[10px] font-black uppercase tracking-[0.16em] text-emerald-100/80 sm:inline">
              Explorer profile
            </span>

            <div className="flex items-center gap-2">
              <button
                onClick={handleShareProfile}
                aria-label="Share profile"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-md transition-all duration-300 hover:scale-105 hover:bg-white/20"
              >
                <Share2 size={17} strokeWidth={2.5} />
              </button>
              <Link
                href="/settings"
                aria-label="Edit profile"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-md transition-all duration-300 hover:scale-105 hover:bg-white/20"
              >
                <Settings size={17} strokeWidth={2.5} />
              </Link>
              <button
                onClick={handleLogout}
                aria-label="Log out"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-rose-200/30 bg-rose-500/75 text-white backdrop-blur-md transition-all duration-300 hover:scale-105 hover:bg-rose-500"
              >
                <LogOut size={17} strokeWidth={2.5} />
              </button>
            </div>
          </div>

          <div className="mt-6 flex flex-col items-center text-center animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="relative mb-4">
              <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border border-white/40 bg-white/20 text-5xl font-black text-white shadow-xl backdrop-blur-xl">
                {avatarUrl && failedAvatarUrl !== avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={`${displayName} profile`}
                    className="h-full w-full object-cover"
                    referrerPolicy="no-referrer"
                    onError={() => setFailedAvatarUrl(avatarUrl)}
                  />
                ) : (
                  displayAvatar
                )}
              </div>
              <Link
                href="/settings"
                aria-label="Change profile picture"
                className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border border-emerald-100 bg-white text-emerald-600 shadow-lg transition-all hover:scale-110 hover:bg-emerald-50"
              >
                <Camera size={17} strokeWidth={2.5} />
              </Link>
            </div>

            <h1 className="text-3xl font-black tracking-tight drop-shadow-sm">
              {displayName}
            </h1>
            <p className="mt-1 max-w-full truncate rounded-full bg-black/10 px-4 py-1.5 text-sm font-medium tracking-wide text-emerald-100 backdrop-blur-sm">
              {user?.email}
            </p>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.12em] text-emerald-50 backdrop-blur-md">
                <Leaf size={12} strokeWidth={2.5} /> {role}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.12em] text-emerald-50 backdrop-blur-md">
                <Clock size={12} strokeWidth={2.5} /> Member since {memberSince}
              </span>
            </div>

            <Link
              href="/settings"
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-black text-emerald-700 shadow-md shadow-emerald-900/15 transition-all hover:scale-105 hover:bg-emerald-50"
            >
              <Settings size={14} strokeWidth={2.5} /> Edit profile
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-20 mx-auto -mt-16 max-w-3xl space-y-6 px-4 pb-10 sm:px-6">
        <section className="rounded-[2rem] border border-white/70 bg-white/90 p-4 shadow-xl shadow-slate-200/50 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/85 dark:shadow-black/20">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
              <Sparkles size={20} strokeWidth={2.5} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-3 text-[10px] font-black uppercase tracking-[0.14em]">
                <span>Level {level}</span>
                <span className="text-emerald-600 dark:text-emerald-400">
                  {scansIntoLevel}/5 to next
                </span>
              </div>
              <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100 shadow-inner dark:bg-slate-800">
                <div
                  className="relative h-full rounded-full bg-gradient-to-r from-emerald-500 to-green-500 transition-all duration-1000 ease-out"
                  style={{ width: `${levelProgress}%` }}
                >
                  <div className="absolute inset-0 animate-pulse rounded-full bg-white/25" />
                </div>
              </div>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-lg font-black leading-none text-slate-800 dark:text-white">
                {totalXp}
              </p>
              <p className="mt-0.5 text-[9px] font-black uppercase tracking-wider text-slate-400">
                Total XP
              </p>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-2 gap-3 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-100 sm:grid-cols-4">
          <ProfileStat
            icon={Camera}
            value={scanCount}
            label="Scans"
            subtext="field logs"
            tone="emerald"
            onClick={() => {
              setLogFilter('all');
              scrollToLog();
            }}
          />
          <ProfileStat
            icon={Leaf}
            value={uniqueSpecies}
            label="Species"
            subtext="unique finds"
            tone="green"
            onClick={() => {
              setLogFilter('all');
              scrollToLog();
            }}
          />
          <ProfileStat
            icon={ShieldCheck}
            value={verifiedScans}
            label="Verified"
            subtext="approved"
            tone="sky"
            onClick={openVerifiedLog}
          />
          <ProfileStat
            icon={Users}
            value={communityPostCount}
            label="Posts"
            subtext={
              pendingCommunityPosts > 0
                ? `${pendingCommunityPosts} pending`
                : 'community'
            }
            tone="violet"
            onClick={() => router.push('/community')}
          />
        </div>

        <section
          id="achievements"
          className="scroll-mt-24 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-200"
        >
          <div className="mb-3 flex items-end justify-between gap-3 px-1">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
                Milestones
              </p>
              <h2 className="flex items-center gap-2 text-lg font-black tracking-tight">
                <Trophy size={19} className="text-amber-500" strokeWidth={2.5} />
                Achievements
              </h2>
            </div>
            <span className="shrink-0 rounded-full bg-white px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-emerald-600 shadow-sm dark:bg-slate-900 dark:text-emerald-400">
              {unlockedAchievements.length}/{achievements.length} unlocked
            </span>
          </div>

          <div className="rounded-[2rem] border border-white bg-white/90 p-4 shadow-lg shadow-slate-200/40 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-black/20">
            <div className="flex items-center justify-between gap-3 text-[10px] font-black uppercase tracking-[0.12em]">
              <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <Target size={12} className="text-emerald-500" strokeWidth={2.5} />
                {achievementOverall}% complete
              </span>
              <span className="max-w-[58%] truncate text-right text-emerald-600 dark:text-emerald-400">
                {nextAchievement ? `Next: ${nextAchievement.title}` : 'All unlocked!'}
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 shadow-inner dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 via-emerald-400 to-emerald-500 transition-all duration-1000 ease-out"
                style={{ width: `${achievementOverall}%` }}
              />
            </div>

            <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
              {ACHIEVEMENT_FILTERS.map((filter) => {
                const active = achievementFilter === filter.id;
                return (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() => setAchievementFilter(filter.id)}
                    className={`shrink-0 rounded-full px-3.5 py-2 text-[10px] font-black uppercase tracking-wider transition-all ${
                      active
                        ? 'bg-gradient-to-r from-emerald-600 to-green-600 text-white shadow-md shadow-emerald-500/20'
                        : 'bg-slate-100 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300'
                    }`}
                  >
                    {filter.label} · {achievementFilterCounts[filter.id]}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {filteredAchievements.map((achievement) => (
                <AchievementCard
                  key={achievement.id}
                  achievement={achievement}
                  onClick={() => setSelectedAchievement(achievement)}
                />
              ))}
            </div>

            {filteredAchievements.length === 0 && (
              <div className="mt-3 rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/60 px-4 py-6 text-center dark:border-emerald-500/20 dark:bg-emerald-500/5">
                <p className="text-sm font-black text-slate-700 dark:text-slate-200">
                  {achievementFilter === 'unlocked'
                    ? 'Your first badge is waiting'
                    : 'Nothing locked here'}
                </p>
                <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {achievementFilter === 'unlocked'
                    ? 'Scan a species or complete a lesson to unlock one.'
                    : 'You have unlocked every achievement in this view.'}
                </p>
              </div>
            )}
          </div>
        </section>

        {speciesBadges.length > 0 && (
          <section className="animate-in fade-in slide-in-from-bottom-4 duration-500 delay-250">
            <div className="mb-3 flex items-end justify-between gap-3 px-1">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
                  Verified learning
                </p>
                <h2 className="flex items-center gap-2 text-lg font-black tracking-tight">
                  <Award size={19} className="text-amber-500" strokeWidth={2.5} />
                  Species Expert badges
                </h2>
              </div>
              <span className="shrink-0 rounded-full bg-amber-50 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-amber-700 shadow-sm dark:bg-amber-500/10 dark:text-amber-300">
                {speciesBadges.length} earned
              </span>
            </div>

            <div className="rounded-[2rem] border border-white bg-white/90 p-4 shadow-lg shadow-slate-200/40 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-black/20">
              <div className="flex gap-3 overflow-x-auto pb-1">
                {speciesBadges.map((badge) => (
                  <div
                    key={badge.id}
                    className="min-w-[9.5rem] rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-white p-3 shadow-sm dark:border-amber-500/20 dark:from-amber-500/10 dark:to-slate-900"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300 to-amber-500 text-amber-950 shadow-sm">
                      <Award size={19} strokeWidth={2.5} />
                    </div>
                    <p className="mt-2 truncate text-xs font-black text-slate-800 dark:text-white">
                      {badge.species_name}
                    </p>
                    <p className="mt-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                      {badge.score || 2}/3 quiz · {formatDate(badge.awarded_at)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        <section
          id="discovery-log"
          className="scroll-mt-24 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-300"
        >
          <div className="mb-3 flex items-end justify-between gap-3 px-1">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
                Collection
              </p>
              <h2 className="flex items-center gap-2 text-lg font-black tracking-tight">
                <Camera size={19} className="text-emerald-500" strokeWidth={2.5} />
                Discovery log
              </h2>
            </div>
            <span className="shrink-0 rounded-full bg-white px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-500 shadow-sm dark:bg-slate-900 dark:text-slate-400">
              {collections.length} finds
            </span>
          </div>

          <div className="rounded-[2rem] border border-white bg-white/90 p-4 shadow-lg shadow-slate-200/40 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-black/20">
            <div className="flex items-center gap-2">
              <div className="group relative flex-1">
                <Search
                  size={16}
                  strokeWidth={2.5}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-emerald-500"
                />
                <input
                  type="text"
                  value={logSearch}
                  onChange={(event) => setLogSearch(event.target.value)}
                  placeholder="Search species, place, status..."
                  className="w-full rounded-2xl border border-slate-200/80 bg-slate-50 py-3 pl-10 pr-9 text-xs font-semibold text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-500/15 dark:border-slate-700 dark:bg-slate-800/70 dark:text-white dark:placeholder:text-slate-500"
                />
                {logSearch && (
                  <button
                    type="button"
                    onClick={() => setLogSearch('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-slate-200 text-slate-500 transition hover:bg-slate-300 hover:text-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600 dark:hover:text-slate-200"
                  >
                    <X size={12} strokeWidth={2.5} />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setLogView(logView === 'grid' ? 'list' : 'grid')}
                aria-label={logView === 'grid' ? 'Switch to list view' : 'Switch to grid view'}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 transition-all hover:bg-emerald-50 hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300"
              >
                {logView === 'grid' ? (
                  <List size={17} strokeWidth={2.5} />
                ) : (
                  <LayoutGrid size={17} strokeWidth={2.5} />
                )}
              </button>
            </div>

            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {LOG_FILTERS.map((filter) => {
                const active = logFilter === filter.id;
                return (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() => setLogFilter(filter.id)}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-[9px] font-black uppercase tracking-wider transition-all ${
                      active
                        ? 'bg-gradient-to-r from-emerald-600 to-green-600 text-white shadow-md shadow-emerald-500/20'
                        : 'bg-slate-100 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300'
                    }`}
                  >
                    {filter.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                {filteredCollections.length}{' '}
                {filteredCollections.length === 1 ? 'result' : 'results'}
              </span>
              <select
                value={logSort}
                onChange={(event) => setLogSort(event.target.value)}
                aria-label="Sort discovery log"
                className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[10px] font-bold text-slate-600 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="name">Name A–Z</option>
              </select>
            </div>

            <div className="mt-3">
              {visibleCollections.length > 0 ? (
                logView === 'grid' ? (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {visibleCollections.map((item, index) => (
                      <SightingGridCard
                        key={item.sighting_id || item.id || index}
                        item={item}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {visibleCollections.map((item, index) => (
                      <SightingListCard
                        key={item.sighting_id || item.id || index}
                        item={item}
                      />
                    ))}
                  </div>
                )
              ) : (
                <div className="rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/50 px-5 py-8 text-center dark:border-emerald-500/20 dark:bg-emerald-500/5">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white text-emerald-500 shadow-sm dark:bg-slate-800 dark:text-emerald-400">
                    <Camera size={22} strokeWidth={2.5} />
                  </div>
                  <p className="text-sm font-black text-slate-800 dark:text-white">
                    {collections.length === 0
                      ? 'Your log is empty'
                      : 'No finds match your filters'}
                  </p>
                  <p className="mx-auto mt-1 max-w-xs text-xs font-medium text-slate-500 dark:text-slate-400">
                    {collections.length === 0
                      ? 'Start exploring to fill your collection with discoveries.'
                      : 'Try a different search, status, or danger level.'}
                  </p>
                  {collections.length === 0 ? (
                    <Link
                      href="/scanner"
                      className="mt-4 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 px-5 py-2.5 text-xs font-black text-white shadow-md shadow-emerald-500/20 transition-all hover:scale-105"
                    >
                      <Camera size={14} strokeWidth={2.5} /> Open scanner
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={clearLogFilters}
                      className="mt-4 inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-2.5 text-xs font-black text-white transition-all hover:scale-105 dark:bg-emerald-600 dark:text-slate-950"
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              )}
            </div>

            {filteredCollections.length > visibleCount && (
              <button
                type="button"
                onClick={() => setVisibleCount((count) => count + 8)}
                className="mt-4 w-full rounded-2xl bg-slate-100 py-3 text-xs font-black uppercase tracking-wider text-slate-600 transition-all hover:bg-emerald-50 hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300"
              >
                Load more finds
              </button>
            )}
          </div>
        </section>
      </main>

      <AchievementModal
        achievement={selectedAchievement}
        onClose={() => setSelectedAchievement(null)}
      />

      <div className="pointer-events-none fixed bottom-0 left-0 z-50 w-full px-4 pb-5 sm:px-6">
        <nav className="pointer-events-auto mx-auto flex max-w-md items-center justify-between rounded-full border border-white/40 bg-white/90 p-2 shadow-2xl shadow-slate-900/10 backdrop-blur-xl transition-all duration-300 dark:border-slate-800/80 dark:bg-slate-900/90">
          <NavPill href="/dashboard" icon={Activity} label="Home" />
          <NavPill href="/map" icon={Map} label="Map" />
          <NavPill href="/chat" icon={MessageSquare} label="Chat" />
          <NavPill href="/profile" icon={User} label="Profile" active />
        </nav>
      </div>
    </div>
  );
}

function ProfileStat({
  icon: Icon,
  value,
  label,
  subtext,
  tone,
  onClick,
}) {
  const toneClasses =
    STAT_TONES[tone] || STAT_TONES.emerald;

  return (
    <button
      type="button"
      onClick={onClick}
      className="group rounded-[1.5rem] border border-slate-100 bg-white p-4 text-left shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-500/10 dark:border-slate-700/60 dark:bg-slate-800/80 dark:hover:border-emerald-500/30"
    >
      <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${toneClasses}`}>
        <Icon size={20} strokeWidth={2.5} />
      </div>
      <div className="mt-3 text-center">
        <span className="block font-black leading-none text-slate-800 dark:text-white">
          {value}
        </span>
        <span className="mt-0.5 block text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
          {label}
        </span>
        {subtext && (
          <span className="mt-0.5 block text-[9px] font-bold uppercase tracking-wider text-slate-400">
            {subtext}
          </span>
        )}
      </div>
    </button>
  );
}

function AchievementCard({ achievement, onClick }) {
  const unlocked = Boolean(achievement.unlocked);

  return (
    <button
      type="button"
      onClick={onClick}
      className="group rounded-2xl border border-slate-100 bg-white/80 p-3 text-left transition-all duration-300 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-500/10 dark:border-slate-700/60 dark:bg-slate-900/70 dark:hover:border-emerald-500/30"
    >
      <div className="flex items-start gap-3">
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border text-2xl ${
            unlocked
              ? 'border-amber-100 bg-amber-50 dark:border-amber-500/20 dark:bg-amber-500/10'
              : 'border-slate-200 bg-slate-100 opacity-70 dark:border-slate-600 dark:bg-slate-700/60'
          }`}
        >
          {achievement.icon}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h4 className="truncate text-sm font-black text-slate-800 dark:text-white">
              {achievement.title}
            </h4>
            {unlocked ? (
              <CheckCircle2
                size={15}
                strokeWidth={2.5}
                className="mt-0.5 shrink-0 text-emerald-500"
              />
            ) : (
              <Lock size={14} strokeWidth={2.5} className="mt-0.5 shrink-0 text-slate-400" />
            )}
          </div>
          <p className="mt-0.5 line-clamp-2 text-[10px] font-medium text-slate-500 dark:text-slate-400">
            {achievement.description}
          </p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100 shadow-inner dark:bg-slate-700/60">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-1000 ease-out"
              style={{ width: `${achievement.progress}%` }}
            />
          </div>
          <p className="mt-1 text-[9px] font-black uppercase tracking-wider text-slate-400">
            {Math.min(achievement.current, achievement.target)}/{achievement.target}
          </p>
        </div>
      </div>
    </button>
  );
}

function AchievementModal({ achievement, onClose }) {
  if (!achievement) return null;

  const unlocked = Boolean(achievement.unlocked);

  return (
    <div
      className="fixed inset-0 z-[130] flex items-end justify-center bg-slate-950/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-md rounded-t-[2rem] border border-white/60 bg-white p-6 shadow-2xl shadow-slate-900/20 sm:rounded-[2rem] dark:border-slate-800 dark:bg-slate-900"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close achievement"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 hover:text-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-slate-200"
        >
          <X size={16} strokeWidth={2.5} />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="mt-2 flex h-20 w-20 items-center justify-center rounded-3xl border border-amber-100 bg-amber-50 text-4xl dark:border-amber-500/20 dark:bg-amber-500/10">
            {achievement.icon}
          </div>
          <p className="mt-3 text-[10px] font-black uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
            {achievement.category}
          </p>
          <h3 className="mt-1 text-xl font-black tracking-tight text-slate-800 dark:text-white">
            {achievement.title}
          </h3>
          <p className="mt-2 text-sm font-medium text-slate-500 dark:text-slate-400">
            {achievement.description}
          </p>

          <div className="mt-5 w-full">
            <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 shadow-inner dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 via-emerald-400 to-emerald-500 transition-all duration-1000 ease-out"
                style={{ width: `${achievement.progress}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-[10px] font-black uppercase tracking-wider">
              <span className="text-slate-500 dark:text-slate-400">
                Progress
              </span>
              <span className="text-emerald-600 dark:text-emerald-400">
                {Math.min(achievement.current, achievement.target)}/
                {achievement.target}
              </span>
            </div>
          </div>

          <p className="mt-4 rounded-2xl bg-slate-50 px-4 py-2.5 text-[10px] font-black uppercase tracking-wider text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {unlocked ? 'Unlocked' : 'Locked'} achievement
          </p>

          {achievement.actionHref && (
            <Link
              href={achievement.actionHref}
              onClick={onClose}
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 px-5 py-2.5 text-xs font-black text-white shadow-md shadow-emerald-500/20 transition-all hover:scale-105"
            >
              {achievement.actionLabel}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

function SightingGridCard({ item }) {
  const status = item.status || 'Pending';
  const safe = item.danger_level === 'Safe';

  return (
    <Link
      href={`/sighting?id=${item.sighting_id || item.id}`}
      className="group block rounded-[1.75rem] border border-slate-100 bg-white/90 p-3 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-500/10 dark:border-slate-700/60 dark:bg-slate-900/80 dark:hover:border-emerald-500/30"
    >
      <div className="relative mb-3 h-32 overflow-hidden rounded-[1.5rem] bg-slate-100 dark:bg-slate-800">
        {item.image_url ? (
          <img
            src={item.image_url}
            alt={item.common_name || 'Wildlife sighting'}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-300 dark:text-slate-600">
            <Camera size={24} />
          </div>
        )}

        <span
          className={`absolute right-2 top-2 rounded-full px-2 py-1 text-[8px] font-black uppercase tracking-widest backdrop-blur-md ${
            safe
              ? 'bg-emerald-500/20 text-emerald-100 border border-emerald-500/30'
              : 'bg-rose-500/20 text-rose-100 border border-rose-500/30'
          }`}
        >
          {safe ? 'Safe' : 'Danger'}
        </span>
        <span className="absolute left-2 top-2 rounded-full bg-black/35 px-2 py-1 text-[8px] font-black uppercase tracking-widest text-white backdrop-blur-md">
          {status}
        </span>
      </div>

      <div>
        <h4 className="truncate text-sm font-black text-slate-800 transition-colors group-hover:text-emerald-600 dark:text-white">
          {item.common_name || 'Unknown species'}
        </h4>
        <p className="mt-0.5 truncate text-[10px] font-medium italic text-slate-500 dark:text-slate-400">
          {item.scientific_name || 'Unidentified'}
        </p>
        <span className={`mt-2 inline-block rounded-md px-2 py-0.5 text-[8px] font-black uppercase tracking-wider ${statusTone(status)}`}>
          {status}
        </span>
      </div>
    </Link>
  );
}

function SightingListCard({ item }) {
  const status = item.status || 'Pending';
  const safe = item.danger_level === 'Safe';

  return (
    <Link
      href={`/sighting?id=${item.sighting_id || item.id}`}
      className="group flex items-center gap-3 rounded-2xl border border-slate-100 bg-white/90 p-3 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-500/10 dark:border-slate-700/60 dark:bg-slate-900/80 dark:hover:border-emerald-500/30"
    >
      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-slate-200/60 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
        {item.image_url ? (
          <img
            src={item.image_url}
            alt={item.common_name || 'Wildlife sighting'}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-300 dark:text-slate-600">
            <Camera size={18} />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <h4 className="truncate text-sm font-black text-slate-800 transition-colors group-hover:text-emerald-600 dark:text-white">
          {item.common_name || 'Unknown species'}
        </h4>
        <p className="truncate text-[10px] font-medium italic text-slate-500 dark:text-slate-400">
          {item.scientific_name || 'Unidentified'}
        </p>
        <div className="mt-1 flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-wider text-slate-400">
          <MapPin size={9} className="shrink-0 text-emerald-500" />
          <span className="max-w-[120px] truncate">
            {item.location || 'Local habitat'}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 flex-col items-end gap-1.5">
        <span
          className={`rounded-full px-2 py-0.5 text-[8px] font-black uppercase tracking-wider ${
            safe
              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'
              : 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300'
          }`}
        >
          {safe ? 'Safe' : 'Danger'}
        </span>
        <span className={`rounded-full px-2 py-0.5 text-[8px] font-black uppercase tracking-wider ${statusTone(status)}`}>
          {status}
        </span>
      </div>
    </Link>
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






