'use client';

import React, { useEffect, useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CalendarDays,
  CalendarPlus,
  CalendarClock,
  ClipboardList,
  Clock,
  Leaf,
  Loader2,
  MapPin,
  Plus,
  Users,
} from 'lucide-react';
import { AdminPageHeader, AdminCard, LoadingState, EmptyState, Modal, Field, inputClass, primaryButtonClass, subtleButtonClass } from '../../../components/admin/AdminUI';
import useRealtimeRefresh from '../../../hooks/useRealtimeRefresh';

export default function AdminEventsPage() {
  const router = useRouter();

  const [supabase] = useState(() =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    )
  );

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState([]);
  const [eventsError, setEventsError] = useState('');
  const [expandedEventId, setExpandedEventId] = useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [eventError, setEventError] = useState('');
  const [eventTitle, setEventTitle] = useState('');
  const [eventCategory, setEventCategory] = useState('Cleanup');
  const [eventLocation, setEventLocation] = useState('');
  const [eventStart, setEventStart] = useState('');
  const [eventEnd, setEventEnd] = useState('');
  const [eventCapacity, setEventCapacity] = useState('');
  const [eventDescription, setEventDescription] = useState('');

  const isAdmin = !!user?.user_metadata?.role;

  useEffect(() => {
    let cancelled = false;
    const loadAdmin = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (cancelled) return;
      setUser(user);
    };
    loadAdmin();
    return () => {
      cancelled = true;
    };
  }, [supabase]);

  const loadEvents = async () => {
    setLoading(true);
    setEventsError('');
    try {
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
        setEventsError('Events are not ready yet. Ask an admin to run supabase/community_events.sql.');
        setEvents([]);
        setLoading(false);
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
      setEventsError('');
      setLoading(false);
    } catch (err) {
      console.error('Load events error:', err);
      setEventsError('Could not load community events yet.');
      setEvents([]);
      setLoading(false);
    }
  };

  useRealtimeRefresh({
    supabase,
    channelName: 'admin-events-live',
    tables: ['community_events', 'event_volunteers'],
    onChange: () => loadEvents(),
  });

  useEffect(() => {
    loadEvents();
  }, [supabase, user]);

  const createCommunityEvent = async (event) => {
    event.preventDefault();
    setEventError('');
    setIsSaving(true);

    const title = eventTitle.trim();
    const description = eventDescription.trim();
    const location = eventLocation.trim();
    const startTime = eventStart ? new Date(eventStart) : null;
    const endTime = eventEnd ? new Date(eventEnd) : null;
    const capacity = eventCapacity ? Number(eventCapacity) : null;

    if (title.length < 3) {
      setEventError('Give your event a clear title (at least 3 characters).');
      setIsSaving(false);
      return;
    }
    if (description.length > 2000) {
      setEventError('Keep the description under 2,000 characters.');
      setIsSaving(false);
      return;
    }
    if (!startTime || Number.isNaN(startTime.getTime())) {
      setEventError('Choose a valid start date and time.');
      setIsSaving(false);
      return;
    }
    if (endTime && (Number.isNaN(endTime.getTime()) || endTime < startTime)) {
      setEventError('The end time must be after the start time.');
      setIsSaving(false);
      return;
    }
    if (capacity !== null && (!Number.isInteger(capacity) || capacity < 1)) {
      setEventError('Volunteer capacity must be a whole number of at least 1.');
      setIsSaving(false);
      return;
    }

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        throw new Error('You must be signed in as an admin to create an event.');
      }

      const { error: createError } = await supabase.from('community_events').insert([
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

      setIsModalOpen(false);
      setEventError('');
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
      setIsSaving(false);
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEventError('');
  };

  const upcomingCount = events.filter((event) => !event.isPast).length;
  const totalVolunteers = events.reduce((sum, event) => sum + (event.volunteerCount || 0), 0);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={CalendarDays}
        eyebrow="Events"
        title="Community Events"
        description="Create field events and watch community volunteers sign up in real time."
        actions={
          <button
            type="button"
            onClick={() => {
              setEventError('');
              setIsModalOpen(true);
            }}
            className={`${primaryButtonClass} text-xs px-4 py-2.5`}
          >
            <Plus size={16} />
            Create event
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-3xl border border-slate-200/70 bg-white p-5 shadow-[0_18px_44px_-32px_rgba(15,23,42,0.35)]">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Upcoming events</p>
          <p className="mt-1 text-3xl font-black tracking-tight text-slate-900">{upcomingCount}</p>
        </div>
        <div className="rounded-3xl border border-slate-200/70 bg-white p-5 shadow-[0_18px_44px_-32px_rgba(15,23,42,0.35)]">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Total volunteer signups</p>
          <p className="mt-1 text-3xl font-black tracking-tight text-slate-900">{totalVolunteers}</p>
        </div>
        <div className="rounded-3xl border border-slate-200/70 bg-white p-5 shadow-[0_18px_44px_-32px_rgba(15,23,42,0.35)]">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">All time events</p>
          <p className="mt-1 text-3xl font-black tracking-tight text-slate-900">{events.length}</p>
        </div>
      </div>

      {loading ? (
        <AdminCard>
          <LoadingState label="Loading community events…" />
        </AdminCard>
      ) : eventsError ? (
        <AdminCard>
          <EmptyState icon={CalendarDays} title="Events unavailable" description={eventsError} />
        </AdminCard>
      ) : events.length === 0 ? (
        <AdminCard>
          <EmptyState
            icon={CalendarDays}
            title="No events yet"
            description="Post a shore cleanup, bat count, or planting day to get the community moving."
            action={
              <button
                type="button"
                onClick={() => {
                  setEventError('');
                  setIsModalOpen(true);
                }}
                className={`${primaryButtonClass} text-xs px-4 py-2.5`}
              >
                <CalendarPlus size={16} />
                Create event
              </button>
            }
          />
        </AdminCard>
      ) : (
        <div className="space-y-4">
          {events.map((event) => (
            <AdminCard key={event.id} className="p-5">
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
                  <h3 className="mt-2 text-base font-black tracking-tight text-slate-900 dark:text-white">{event.title}</h3>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock size={13} className="text-emerald-500" />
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
                  {event.description ? <p className="mt-2 text-sm text-slate-600">{event.description}</p> : null}
                </div>
                <button
                  type="button"
                  onClick={() => setExpandedEventId((current) => (current === event.id ? null : event.id))}
                  className={`${subtleButtonClass} text-xs px-4 py-2`}
                >
                  <ClipboardList size={14} />
                  {expandedEventId === event.id ? 'Hide roster' : 'View roster'}
                </button>
              </div>

              {expandedEventId === event.id && (
                <div className="mt-4 animate-in fade-in slide-in-from-top-2 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/40">
                  <p className="mb-3 text-[10px] font-black uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                    Volunteer roster — {event.volunteerCount}
                    {event.capacity ? ` / ${event.capacity}` : ''}
                  </p>
                  {event.volunteers.length === 0 ? (
                    <p className="py-2 text-center text-xs font-medium italic text-slate-400">No volunteers yet.</p>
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
            </AdminCard>
          ))}
        </div>
      )}

      <Modal
        open={isModalOpen}
        onClose={closeModal}
        icon={CalendarPlus}
        title="Create community event"
        subtitle="Events are published to the whole community immediately."
        footer={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button type="button" onClick={closeModal} className={`${subtleButtonClass} text-xs px-4 py-2.5`}>
              Cancel
            </button>
            <button
              type="submit"
              form="admin-event-form"
              disabled={isSaving}
              className={`${primaryButtonClass} text-xs px-5 py-2.5 disabled:cursor-not-allowed disabled:opacity-60`}
            >
              {isSaving ? <Loader2 size={16} className="animate-spin" /> : <CalendarPlus size={16} />}
              Publish event
            </button>
          </div>
        }
      >
        <form id="admin-event-form" className="space-y-4" onSubmit={createCommunityEvent}>
          <Field label="Event title">
            <input value={eventTitle} onChange={(e) => setEventTitle(e.target.value)} maxLength={120} placeholder="e.g. Shore Cleanup at Sabang Beach" className={inputClass} />
          </Field>
          <Field label="Description">
            <textarea value={eventDescription} onChange={(e) => setEventDescription(e.target.value)} rows={4} placeholder="What should volunteers bring or expect?" className={`${inputClass} resize-none`} />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Category">
              <select value={eventCategory} onChange={(e) => setEventCategory(e.target.value)} className={inputClass}>
                <option value="Cleanup">Cleanup</option>
                <option value="Monitoring">Monitoring</option>
                <option value="Planting">Planting</option>
                <option value="Education">Education</option>
                <option value="Rescue">Rescue</option>
                <option value="Other">Other</option>
              </select>
            </Field>
            <Field label="Location">
              <input value={eventLocation} onChange={(e) => setEventLocation(e.target.value)} placeholder="Where" className={inputClass} />
            </Field>
            <Field label="Start">
              <input type="datetime-local" value={eventStart} onChange={(e) => setEventStart(e.target.value)} className={inputClass} />
            </Field>
            <Field label="End">
              <input type="datetime-local" value={eventEnd} onChange={(e) => setEventEnd(e.target.value)} className={inputClass} />
            </Field>
          </div>
          <Field label="Volunteer capacity" hint="Leave empty for unlimited volunteers.">
            <input type="number" min={1} value={eventCapacity} onChange={(e) => setEventCapacity(e.target.value)} placeholder="e.g. 25" className={inputClass} />
          </Field>
          {eventError ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700">{eventError}</div>
          ) : null}
        </form>
      </Modal>

      <div className="flex justify-start">
        <button
          type="button"
          onClick={() => router.push('/admin')}
          className={`${subtleButtonClass} text-xs px-4 py-2.5`}
        >
          <ArrowLeft size={16} />
          Back to dashboard
        </button>
      </div>
    </div>
  );
}
