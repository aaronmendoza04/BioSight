'use client';

import React, { useEffect, useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import Link from 'next/link';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area,
} from 'recharts';
import {
  Users, Camera, AlertTriangle, TrendingUp, ArrowUpRight, Activity,
  ShieldCheck, Fish, ArrowRight, Sparkles, Clock, CalendarDays, CalendarPlus,
  CalendarClock, ClipboardList, MapPin, X, Leaf, Loader2,
} from 'lucide-react';
import { AdminPageHeader, AdminCard, StatCard, LoadingState, Badge } from '../../components/admin/AdminUI';
import ExportMenu, { ExportStatus } from '../../components/admin/ExportMenu';
import useAdminExport from '../../hooks/useAdminExport';
import { COMMUNITY_POST_MARKER } from '../../utils/community';
import useRealtimeRefresh from '../../hooks/useRealtimeRefresh';

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalScans: 0,
    endangeredFinds: 0,
    pendingReviews: 0,
  });
  const [activityData, setActivityData] = useState([]);
  const [recentScans, setRecentScans] = useState([]);
  const [loading, setLoading] = useState(true);

  const [timeFilter, setTimeFilter] = useState(7);
  const { status: exportStatus, run: runExport } = useAdminExport();

  const [events, setEvents] = useState([]);
  const [expandedEventId, setExpandedEventId] = useState(null);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [isSavingEvent, setIsSavingEvent] = useState(false);
  const [eventError, setEventError] = useState('');
  const [eventTitle, setEventTitle] = useState('');
  const [eventCategory, setEventCategory] = useState('Cleanup');
  const [eventLocation, setEventLocation] = useState('');
  const [eventStart, setEventStart] = useState('');
  const [eventEnd, setEventEnd] = useState('');
  const [eventCapacity, setEventCapacity] = useState('');
  const [eventDescription, setEventDescription] = useState('');

  const [supabase] = useState(() =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    )
  );

  const fetchDashboardData = async (showLoader = true) => {
    if (showLoader) setLoading(true);

    const thresholdDate = new Date();
      thresholdDate.setDate(thresholdDate.getDate() - timeFilter);
      const isoThreshold = thresholdDate.toISOString();

      const [
        { count: totalScans },
        { count: pendingReviews },
        { count: endangeredFinds },
        { data: recent },
        { data: allSightings },
      ] = await Promise.all([
        supabase.from('sightings').select('*', { count: 'exact', head: true }).gte('created_at', isoThreshold).neq('species_name', COMMUNITY_POST_MARKER),
        supabase.from('sightings').select('*', { count: 'exact', head: true }).eq('status', 'Pending'),
        supabase.from('sightings').select('*', { count: 'exact', head: true }).ilike('conservation_status', '%Endangered%').gte('created_at', isoThreshold),
        supabase.from('sightings').select('*').neq('species_name', COMMUNITY_POST_MARKER).order('created_at', { ascending: false }).limit(5),
        supabase.from('sightings').select('created_at, user_id').neq('species_name', COMMUNITY_POST_MARKER).gte('created_at', isoThreshold),
      ]);

      const uniqueUsers = new Set((allSightings || []).map((s) => s.user_id)).size;

      setStats({
        totalUsers: uniqueUsers || 0,
        totalScans: totalScans || 0,
        endangeredFinds: endangeredFinds || 0,
        pendingReviews: pendingReviews || 0,
      });

      setRecentScans(recent || []);

      const timeSeriesData = [];
      for (let i = timeFilter - 1; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];

        let label = d.toLocaleDateString('en-US', { weekday: 'short' });
        if (timeFilter > 7) {
          label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        }

        const dailySightings = (allSightings || []).filter((s) => s.created_at.startsWith(dateStr));
        const uniqueDailyUsers = new Set(dailySightings.map((s) => s.user_id)).size;

        timeSeriesData.push({
          name: label,
          scans: dailySightings.length,
          users: uniqueDailyUsers,
        });
      }

    setActivityData(timeSeriesData);
    if (showLoader) setLoading(false);
  };

  const loadEvents = async () => {
    const { data, error } = await supabase
      .from('community_events')
      .select(
        `
        *,
        event_volunteers (
          id,
          user_id,
          volunteer_name,
          created_at
        )
      `
      )
      .order('event_start', { ascending: true });

    if (error) {
      console.error('Events load error:', error);
      setEvents([]);
      return;
    }

    setEvents(
      (data || []).map((event) => ({
        ...event,
        volunteers: event.event_volunteers || [],
        volunteerCount: (event.event_volunteers || []).length,
        isPast: new Date(event.event_start).getTime() < Date.now(),
      }))
    );
  };

  const createCommunityEvent = async (event) => {
    event.preventDefault();
    setEventError('');
    setIsSavingEvent(true);

    const title = eventTitle.trim();
    const description = eventDescription.trim();
    const location = eventLocation.trim();
    const startTime = eventStart ? new Date(eventStart) : null;
    const endTime = eventEnd ? new Date(eventEnd) : null;
    const capacity = eventCapacity ? Number(eventCapacity) : null;

    if (title.length < 3) {
      setEventError('Give your event a clear title (at least 3 characters).');
      setIsSavingEvent(false);
      return;
    }
    if (description.length > 2000) {
      setEventError('Keep the description under 2,000 characters.');
      setIsSavingEvent(false);
      return;
    }
    if (!startTime || Number.isNaN(startTime.getTime())) {
      setEventError('Choose a valid start date and time.');
      setIsSavingEvent(false);
      return;
    }
    if (endTime && (Number.isNaN(endTime.getTime()) || endTime < startTime)) {
      setEventError('The end time must be after the start time.');
      setIsSavingEvent(false);
      return;
    }
    if (capacity !== null && (!Number.isInteger(capacity) || capacity < 1)) {
      setEventError('Volunteer capacity must be a whole number of at least 1.');
      setIsSavingEvent(false);
      return;
    }

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        throw new Error('You must be signed in as an admin to create an event.');
      }

      const { error: createError } = await supabase
        .from('community_events')
        .insert([
          {
            organizer_id: user.id,
            organizer_name: user.user_metadata?.full_name || 'BioSight Admin',
            title,
            description: description || null,
            category: eventCategory,
            location: location || null,
            event_start: startTime.toISOString(),
            event_end: endTime ? endTime.toISOString() : null,
            capacity,
          },
        ]);

      if (createError) throw createError;

      setIsEventModalOpen(false);
      setEventTitle('');
      setEventCategory('Cleanup');
      setEventLocation('');
      setEventStart('');
      setEventEnd('');
      setEventCapacity('');
      setEventDescription('');
      await loadEvents();
    } catch (error) {
      console.error('Event creation failed:', error);
      setEventError(error.message || 'Could not create this event.');
    } finally {
      setIsSavingEvent(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    loadEvents();
  }, [timeFilter, supabase]);

  useRealtimeRefresh({
    supabase,
    channelName: 'admin-dashboard-live',
    tables: ['sightings', 'community_events', 'event_volunteers'],
    onChange: () => {
      fetchDashboardData(false);
      loadEvents();
    },
  });

  const timeAgo = (dateString) => {
    const diffInSeconds = Math.floor((new Date() - new Date(dateString)) / 1000);
    if (diffInSeconds < 60) return `${diffInSeconds} secs ago`;
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} mins ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
    return `${Math.floor(diffInSeconds / 86400)} days ago`;
  };

  // Export the current period (timeline) plus the recent scans table.
  const buildExportPayload = () => {
    const timelineRows = activityData.map((row) => ({
      day: row.name,
      scans: row.scans,
      explorers: row.users,
    }));

    const recentRows = recentScans.map((scan) => ({
      explorer: scan.user_name || 'Explorer',
      species: scan.common_name || 'Unknown Species',
      status: scan.status || 'Pending',
      scanned: scan.created_at
        ? new Date(scan.created_at).toLocaleString('en-PH', {
            dateStyle: 'medium',
            timeStyle: 'short',
          })
        : '-',
    }));

    return {
      filename: `BioSight_Dashboard_${timeFilter}days`,
      title: 'Dashboard Overview',
      subtitle: `Ecosystem activity for the last ${timeFilter} days, exported from the BioSight Admin Console.`,
      summary: [
        { label: 'Period', value: `${timeFilter} days` },
        { label: 'Active explorers', value: stats.totalUsers },
        { label: 'Total scans', value: stats.totalScans },
        { label: 'Endangered finds', value: stats.endangeredFinds },
        { label: 'Pending review', value: stats.pendingReviews },
      ],
      sections: [
        {
          title: 'Daily activity',
          columns: [
            { key: 'day', header: 'Day' },
            { key: 'scans', header: 'Scans' },
            { key: 'explorers', header: 'Active explorers' },
          ],
          rows: timelineRows,
        },
        {
          title: 'Recent scans',
          columns: [
            { key: 'explorer', header: 'Explorer' },
            { key: 'species', header: 'Species' },
            { key: 'status', header: 'Status' },
            { key: 'scanned', header: 'Scanned' },
          ],
          rows: recentRows,
        },
      ],
    };
  };

  const handleExport = (format) => runExport(format, buildExportPayload());

  if (loading) {
    return <LoadingState label="Syncing ecosystem data..." />;
  }

  const statusTone = (status) =>
    status === 'Verified' ? 'emerald' : status === 'Pending' ? 'amber' : 'rose';

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={Sparkles}
        eyebrow="Mission control"
        title="Dashboard Overview"
        description="A live pulse of the BioSight ecosystem — scans, explorers, and conservation signals."
        actions={
          <>
            <div className="hidden items-center gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/70 px-4 py-2.5 sm:flex">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
              <span className="text-[10px] font-black uppercase tracking-[0.16em] text-emerald-700">
                Live system
              </span>
            </div>
            <ExportMenu
              onExport={handleExport}
              count={activityData.length + recentScans.length}
            />
          </>
        }
      />

      <ExportStatus status={exportStatus} />

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active explorers"
          value={stats.totalUsers.toLocaleString()}
          hint={`Within the last ${timeFilter} days`}
          icon={Users}
          toneName="blue"
          trend="Live"
        />
        <StatCard
          label="Total scans"
          value={stats.totalScans.toLocaleString()}
          hint={`Recorded in ${timeFilter} days`}
          icon={Camera}
          toneName="emerald"
        />
        <StatCard
          label="Endangered finds"
          value={stats.endangeredFinds.toLocaleString()}
          hint="Species needing attention"
          icon={AlertTriangle}
          toneName="amber"
        />
        <StatCard
          label="Verification queue"
          value={stats.pendingReviews.toLocaleString()}
          hint="Awaiting human review"
          icon={TrendingUp}
          toneName="violet"
          trend="Pending"
        />
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        {[
          { href: '/admin/verification', icon: ShieldCheck, title: 'Review sightings', text: 'Approve or reject field submissions', tone: 'from-emerald-500 to-green-600' },
          { href: '/admin/species', icon: Fish, title: 'Scan database', text: 'Browse every wildlife discovery', tone: 'from-sky-500 to-blue-600' },
          { href: '/admin/intelligence', icon: Sparkles, title: 'AI intelligence', text: 'Generate spatial conservation reports', tone: 'from-violet-500 to-purple-600' },
          { href: '/admin/events', icon: CalendarPlus, title: 'Create event', text: 'Post a shore cleanup, bat count, or planting day', tone: 'from-lime-500 to-emerald-600' },
        ].map(({ href, action, icon: Icon, title, text, tone }) => (
          <button
            key={action || href}
            type="button"
            onClick={action === 'create-event' ? () => { setEventError(''); setIsEventModalOpen(true); } : undefined}
            className="group text-left"
          >
            <AdminCard hover className="flex items-center gap-4 p-4">
              {href ? (
                <Link href={href} className="flex w-full items-center gap-4">
                  <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${tone} text-white shadow-lg`}>
                    <Icon size={20} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-black text-slate-800 group-hover:text-emerald-700">{title}</p>
                    <p className="truncate text-xs text-slate-400">{text}</p>
                  </div>
                  <ArrowRight size={16} className="text-slate-300 transition-transform group-hover:translate-x-1 group-hover:text-emerald-500" />
                </Link>
              ) : (
                <>
                  <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${tone} text-white shadow-lg`}>
                    <Icon size={20} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-black text-slate-800 group-hover:text-emerald-700">{title}</p>
                    <p className="truncate text-xs text-slate-400">{text}</p>
                  </div>
                  <ArrowRight size={16} className="text-slate-300 transition-transform group-hover:translate-x-1 group-hover:text-emerald-500" />
                </>
              )}
            </AdminCard>
          </button>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <AdminCard className="p-5 sm:p-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-black uppercase tracking-[0.14em] text-slate-400">Scan activity</h3>
              <p className="mt-1 text-lg font-black text-slate-800">Daily field submissions</p>
            </div>
            <select
              value={timeFilter}
              onChange={(e) => setTimeFilter(Number(e.target.value))}
              className="cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 outline-none transition hover:bg-slate-100 focus:border-emerald-300 focus:ring-2 focus:ring-emerald-500/10"
            >
              <option value={7}>Last 7 Days</option>
              <option value={14}>Last 14 Days</option>
              <option value={30}>Last 30 Days</option>
            </select>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activityData}>
                <defs>
                  <linearGradient id="colorScans" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f2e24', border: 'none', borderRadius: '12px', color: '#fff', fontSize: 12 }}
                  itemStyle={{ color: '#fff' }}
                />
                <Area type="monotone" dataKey="scans" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorScans)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </AdminCard>

        <AdminCard className="p-5 sm:p-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-black uppercase tracking-[0.14em] text-slate-400">Explorer reach</h3>
              <p className="mt-1 text-lg font-black text-slate-800">Active users over time</p>
            </div>
            <Badge toneName="emerald" dot>Live</Badge>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activityData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} dy={10} />
                <Tooltip
                  cursor={{ fill: '#f1f5f9' }}
                  contentStyle={{ backgroundColor: '#0f2e24', border: 'none', borderRadius: '12px', color: '#fff', fontSize: 12 }}
                />
                <Bar dataKey="users" fill="#3b82f6" radius={[6, 6, 0, 0]} barSize={timeFilter > 14 ? 10 : 28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </AdminCard>
      </div>

      {/* Community Events */}
      <AdminCard className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CalendarDays size={17} />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-800">Community Events</h3>
              <p className="text-xs text-slate-400">Manage shore cleanups, bat counts, and volunteer activities</p>
            </div>
          </div>
          <Link
            href="/admin/events"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
          >
            <CalendarPlus size={13} /> Create event
          </Link>
        </div>

        <div className="p-4 sm:p-5">
          {events.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 px-5 py-10 text-center dark:border-slate-700">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-400 dark:bg-emerald-500/10 dark:text-emerald-400">
                <Leaf size={24} />
              </div>
              <p className="text-base font-black text-slate-800 dark:text-white">
                No events yet
              </p>
              <p className="mt-1 max-w-sm text-xs font-medium text-slate-500 dark:text-slate-400">
                Shore cleanups, bat counting, and other field events will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {events.map((event) => (
                <div
                  key={event.id}
                  className="rounded-[1.5rem] border border-slate-100 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/70"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                          <Leaf size={10} /> {event.category}
                        </span>
                        {event.isPast && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                            <CalendarClock size={10} /> Past
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 text-base font-black tracking-tight text-slate-900 dark:text-white">
                        {event.title}
                      </h3>
                      <div className="mt-2 flex flex-wrap gap-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays size={13} className="text-emerald-500" />
                          {new Date(event.event_start).toLocaleString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                            hour: 'numeric',
                            minute: '2-digit',
                          })}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin size={13} className="text-emerald-500" />
                          {event.location || 'Mindoro, Philippines'}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Users size={13} className="text-emerald-500" />
                          {event.volunteerCount}
                          {event.capacity ? ` / ${event.capacity} volunteers` : ' volunteers'}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => setExpandedEventId(expandedEventId === event.id ? null : event.id)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-200 px-4 py-2 text-[11px] font-black uppercase tracking-wider text-slate-500 transition hover:border-emerald-200 hover:text-emerald-700 dark:border-slate-700 dark:text-slate-400 dark:hover:border-emerald-500/30 dark:hover:text-emerald-300"
                    >
                      <ClipboardList size={13} />
                      {expandedEventId === event.id ? 'Hide roster' : 'View roster'}
                    </button>
                  </div>

                  {expandedEventId === event.id && (
                    <div className="mt-3 animate-in fade-in slide-in-from-top-2 duration-300 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/40">
                      <p className="mb-3 text-[10px] font-black uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                        Volunteer roster — {event.volunteerCount}{event.capacity ? ` / ${event.capacity}` : ''}
                      </p>
                      {event.volunteers.length === 0 ? (
                        <p className="py-2 text-center text-xs font-medium italic text-slate-400">
                          No volunteers yet.
                        </p>
                      ) : (
                        <div className="grid gap-2">
                          {event.volunteers.map((volunteer) => (
                            <div
                              key={volunteer.id}
                              className="flex items-center gap-2.5 rounded-xl border border-white bg-white px-3 py-2.5 shadow-sm dark:border-slate-800 dark:bg-slate-800/70"
                            >
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-black text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                                {(volunteer.volunteer_name || 'B').charAt(0).toUpperCase()}
                              </span>
                              <span className="min-w-0 flex-1 truncate text-sm font-bold text-slate-700 dark:text-slate-200">
                                {volunteer.volunteer_name || 'Bio Explorer'}
                              </span>
                              <span className="text-[10px] font-semibold text-slate-400">
                                {new Date(volunteer.created_at).toLocaleDateString(undefined, {
                                  month: 'short',
                                  day: 'numeric',
                                })}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </AdminCard>

      {/* Recent scans */}
      <AdminCard className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Activity size={17} />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-800">Recent scans</h3>
              <p className="text-xs text-slate-400">Newest wildlife submissions across the platform</p>
            </div>
          </div>
          <Link
            href="/admin/verification"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
          >
            Verification queue <ArrowUpRight size={13} />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm text-slate-600">
            <thead className="bg-slate-50/70 text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
              <tr>
                <th className="px-6 py-3.5">Explorer</th>
                <th className="px-6 py-3.5">Species</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentScans.length > 0 ? (
                recentScans.map((sighting) => (
                  <tr key={sighting.sighting_id || sighting.id} className="transition-colors hover:bg-emerald-50/40">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-xs font-black uppercase text-slate-500">
                          {(sighting.user_name || 'E').charAt(0)}
                        </div>
                        <span className="font-bold text-slate-800">{sighting.user_name || 'Explorer'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-semibold italic text-emerald-800">
                      {sighting.common_name || 'Unknown Species'}
                    </td>
                    <td className="px-6 py-4">
                      <Badge toneName={statusTone(sighting.status)} dot>
                        {sighting.status || 'Pending'}
                      </Badge>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400">
                        <Clock size={12} /> {timeAgo(sighting.created_at)}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4" className="px-6 py-12 text-center text-sm italic text-slate-400">
                    No recent scans found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </AdminCard>
      {isEventModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/50 backdrop-blur-sm sm:items-center sm:p-4 animate-in fade-in duration-300">
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-[2rem] border border-white/20 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-[2rem] animate-in slide-in-from-bottom-8 sm:zoom-in-95 duration-300">
            <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-100 bg-white/90 px-5 py-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
              <div>
                <h3 className="text-lg font-black text-slate-800 dark:text-white">
                  Create an event
                </h3>
                <p className="mt-0.5 text-[11px] font-medium text-slate-400">
                  Events are published to the whole community immediately.
                </p>
              </div>
              <button
                onClick={() => setIsEventModalOpen(false)}
                disabled={isSavingEvent}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 disabled:opacity-50 dark:bg-slate-800 dark:hover:bg-slate-700"
                aria-label="Close event composer"
              >
                <X size={18} strokeWidth={2.5} />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div>
                <label className="mb-1.5 block text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
                  Event title
                </label>
                <input
                  type="text"
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  maxLength={120}
                  placeholder="e.g. Shore Cleanup at Sabang Beach"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
                    Category
                  </label>
                  <select
                    value={eventCategory}
                    onChange={(e) => setEventCategory(e.target.value)}
                    className="w-full appearance-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-800 outline-none transition-all focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="Cleanup">Shore Cleanup</option>
                    <option value="Monitoring">Monitoring / Bat Counting</option>
                    <option value="Planting">Planting</option>
                    <option value="Education">Education</option>
                    <option value="Rescue">Rescue / Aid</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
                    Volunteer capacity (optional)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="1000"
                    value={eventCapacity}
                    onChange={(e) => setEventCapacity(e.target.value)}
                    placeholder="e.g. 25"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
                  Location (optional)
                </label>
                <div className="relative">
                  <MapPin
                    size={15}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-500"
                  />
                  <input
                    type="text"
                    value={eventLocation}
                    onChange={(e) => setEventLocation(e.target.value)}
                    placeholder="e.g. Sabang Beach, Puerto Galera"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm font-medium text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
                    Starts
                  </label>
                  <input
                    type="datetime-local"
                    value={eventStart}
                    onChange={(e) => setEventStart(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-800 outline-none transition-all focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
                    Ends (optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={eventEnd}
                    onChange={(e) => setEventEnd(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-800 outline-none transition-all focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
                  Description (optional)
                </label>
                <textarea
                  value={eventDescription}
                  onChange={(e) => setEventDescription(e.target.value)}
                  maxLength={2000}
                  rows={5}
                  placeholder="What should volunteers bring? What will we do there?"
                  className="w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm font-medium leading-relaxed text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              {eventError && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-bold text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400">
                  {eventError}
                </p>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => setIsEventModalOpen(false)}
                  disabled={isSavingEvent}
                  className="flex-1 rounded-full border border-slate-200 bg-white py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  onClick={createCommunityEvent}
                  disabled={isSavingEvent || !eventTitle.trim() || !eventStart}
                  className="flex flex-[1.4] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 py-3 text-sm font-bold text-white shadow-md shadow-emerald-500/20 transition-all hover:scale-[1.01] disabled:opacity-50 disabled:hover:scale-100"
                >
                  {isSavingEvent ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <CalendarPlus size={16} />
                  )}
                  {isSavingEvent ? 'Publishing...' : 'Publish Event'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
