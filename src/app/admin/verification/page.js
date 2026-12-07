'use client';

import React, { useEffect, useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import {
  Check, X, AlertTriangle, MapPin, Loader2, Calendar, ShieldCheck, Sparkles,
  ScanEye, Clock, MessageSquare, PenLine,
} from 'lucide-react';
import {
  AdminPageHeader, AdminCard, LoadingState, EmptyState, Badge, primaryButtonClass,
} from '../../../components/admin/AdminUI';
import { isCommunityPost } from '../../../utils/community';
import useRealtimeRefresh from '../../../hooks/useRealtimeRefresh';

const QUEUE_FILTERS = [
  { id: 'all', label: 'All pending' },
  { id: 'sightings', label: 'Sightings' },
  { id: 'community', label: 'Community posts' },
];

export default function DataVerification() {
  const [pendingItems, setPendingItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [queueFilter, setQueueFilter] = useState('all');

  const [supabase] = useState(() =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    )
  );

  useEffect(() => {
    fetchPendingSightings();
  }, []);

  const fetchPendingSightings = async (showLoader = true) => {
    if (showLoader) setLoading(true);

    // AI scans and manual community posts both wait here before going public.
    const { data, error } = await supabase
      .from('sightings')
      .select('*')
      .eq('status', 'Pending')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching pending items:', error);
    } else {
      setPendingItems(data || []);
    }
    if (showLoader) setLoading(false);
  };

  useRealtimeRefresh({
    supabase,
    channelName: 'admin-verification-queue',
    tables: ['sightings'],
    onChange: () => fetchPendingSightings(false),
  });

  const handleReview = async (item, decision) => {
    const itemId = item.sighting_id || item.id;

    if (!itemId) {
      alert('Error: this item has no sighting_id. Check your database structure.');
      return;
    }

    setProcessingId(itemId);
    setPendingItems((items) =>
      items.filter((pending) => (pending.sighting_id || pending.id) !== itemId)
    );

    const newStatus = decision === 'approve' ? 'Verified' : 'Rejected';
    const idColumn = item.sighting_id ? 'sighting_id' : 'id';

    const { error } = await supabase
      .from('sightings')
      .update({ status: newStatus })
      .eq(idColumn, itemId)
      .select();

    if (error) {
      console.error('UPDATE FAILED:', error);
      alert(`Update failed: ${error.message}`);
      fetchPendingSightings();
      setProcessingId(null);
      return;
    }

    // Best-effort author notification for approved community posts.
    if (decision === 'approve' && item.user_id && isCommunityPost(item)) {
      await supabase.from('notifications').insert({
        user_id: item.user_id,
        actor_name: 'BioSight Review Team',
        type: 'post_approved',
        message: 'approved your community post. It is now live in the community feed!',
        post_id: itemId,
      });
    }

    setProcessingId(null);
  };

  const communityCount = pendingItems.filter(isCommunityPost).length;
  const sightingCount = pendingItems.length - communityCount;

  const filteredItems = pendingItems.filter((item) => {
    if (queueFilter === 'community') return isCommunityPost(item);
    if (queueFilter === 'sightings') return !isCommunityPost(item);
    return true;
  });

  const filterCount = (filterId) => {
    if (filterId === 'community') return communityCount;
    if (filterId === 'sightings') return sightingCount;
    return pendingItems.length;
  };

  return (
    <div className="space-y-6 pb-10">
      <AdminPageHeader
        icon={ScanEye}
        eyebrow="Citizen science"
        title="Data Verification"
        description="Review AI sightings and manual community posts before they become visible to explorers. Community posts stay private until approved."
        toneName="amber"
        actions={
          <div className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5">
            <AlertTriangle size={16} className="text-amber-500" />
            <span className="text-[11px] font-black uppercase tracking-wider text-amber-700">
              {pendingItems.length} awaiting review
            </span>
          </div>
        }
      />

      {loading ? (
        <LoadingState label="Syncing with field database..." />
      ) : pendingItems.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="All caught up!"
          description="Every sighting and community post has been reviewed. The ecosystem data is fully verified."
          action={
            <button onClick={fetchPendingSightings} className={primaryButtonClass}>
              <Sparkles size={16} /> Refresh queue
            </button>
          }
        />
      ) : (
        <>
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/70 bg-white/80 p-2 shadow-[0_12px_30px_-24px_rgba(15,23,42,0.35)] backdrop-blur sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-1.5 overflow-x-auto">
              {QUEUE_FILTERS.map((filter) => (
                <button
                  key={filter.id}
                  onClick={() => setQueueFilter(filter.id)}
                  className={`shrink-0 rounded-xl px-3.5 py-2 text-[11px] font-black uppercase tracking-wider transition ${
                    queueFilter === filter.id
                      ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-500/20'
                      : 'text-slate-500 hover:bg-emerald-50 hover:text-emerald-700'
                  }`}
                >
                  {filter.label}
                  <span
                    className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[9px] ${
                      queueFilter === filter.id
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {filterCount(filter.id)}
                  </span>
                </button>
              ))}
            </div>
            <span className="px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
              {filteredItems.length} shown
            </span>
          </div>

          {filteredItems.length === 0 ? (
            <EmptyState
              icon={queueFilter === 'community' ? MessageSquare : ShieldCheck}
              title={
                queueFilter === 'community'
                  ? 'No community posts pending'
                  : 'No sightings pending'
              }
              description={
                queueFilter === 'community'
                  ? 'Manual posts will appear here for review before they are published to the community.'
                  : 'New AI scan submissions will appear here for verification.'
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {filteredItems.map((item, index) => {
                const community = isCommunityPost(item);
                const itemId = item.sighting_id || item.id;
                const isProcessing = processingId === itemId;

                return (
                  <AdminCard
                    key={itemId || index}
                    hover
                    className="group flex flex-col overflow-hidden"
                  >
                    {/* Preview */}
                    <div className="relative h-52 overflow-hidden bg-slate-100">
                      {!item.image_url ? (
                        <div
                          className={`flex h-full w-full flex-col items-center justify-center px-5 text-center ${
                            community
                              ? 'bg-gradient-to-br from-violet-50 via-white to-emerald-50'
                              : 'bg-gradient-to-br from-slate-50 via-white to-emerald-50'
                          }`}
                        >
                          <div
                            className={`flex h-14 w-14 items-center justify-center rounded-2xl shadow-sm ${
                              community
                                ? 'bg-violet-100 text-violet-600'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {community ? <MessageSquare size={25} /> : <ScanEye size={25} />}
                          </div>
                          <p
                            className={`mt-3 text-[10px] font-black uppercase tracking-[0.16em] ${
                              community ? 'text-violet-500' : 'text-slate-400'
                            }`}
                          >
                            {community ? 'Text-only community post' : 'No scan image'}
                          </p>
                        </div>
                      ) : (
                        <>
                          <img
                            src={item.image_url}
                            alt={community ? 'Community post' : item.species_name || 'Sighting'}
                            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/50 via-transparent to-transparent" />
                        </>
                      )}

                      {community ? (
                        <div className="absolute right-3 top-3">
                          <Badge toneName="violet">
                            <PenLine size={11} /> Community post
                          </Badge>
                        </div>
                      ) : (
                        item.confidence > 0 && (
                          <div className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full border border-white/20 bg-black/50 px-3 py-1 text-[10px] font-bold text-white backdrop-blur-md">
                            <Sparkles size={11} className="text-lime-300" />{' '}
                            {item.confidence}% match
                          </div>
                        )
                      )}

                      <div className="absolute bottom-3 left-3">
                        {community ? (
                          <Badge toneName="amber" dot>
                            Needs review
                          </Badge>
                        ) : (
                          <Badge
                            toneName={item.danger_status === 'Safe' ? 'emerald' : 'rose'}
                            dot
                          >
                            {item.danger_status || 'Unknown'}
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Details */}
                    <div className="flex flex-1 flex-col p-5">
                      {community ? (
                        <>
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-600">
                              <PenLine size={17} />
                            </div>
                            <div>
                              <h3 className="text-lg font-black leading-tight text-slate-900">
                                Community post
                              </h3>
                              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                Hidden until approved
                              </p>
                            </div>
                          </div>

                          <p className="mt-3 line-clamp-4 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
                            {item.description || 'Photo-only post'}
                          </p>
                        </>
                      ) : (
                        <>
                          <h3 className="text-lg font-black leading-tight text-slate-900">
                            {item.species_name || 'Unknown Species'}
                          </h3>
                          {item.scientific_name && (
                            <p className="mt-0.5 text-xs font-medium italic text-slate-400">
                              {item.scientific_name}
                            </p>
                          )}
                          {item.description && (
                            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-500">
                              {item.description}
                            </p>
                          )}
                        </>
                      )}

                      <div className="mt-4 flex-1 space-y-2.5">
                        <div className="flex items-start gap-2 text-xs text-slate-500">
                          <MapPin size={14} className="mt-0.5 shrink-0 text-emerald-500" />
                          <span className="line-clamp-2">
                            {item.location || 'Unknown Location'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <Calendar size={14} className="text-sky-500" />
                          {item.created_at
                            ? new Date(item.created_at).toLocaleDateString()
                            : 'Just now'}
                        </div>
                        {item.user_name && (
                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <Clock size={14} className="text-violet-500" />
                            Submitted by{' '}
                            <span className="font-bold text-slate-700">{item.user_name}</span>
                          </div>
                        )}
                      </div>

                      <div className="mt-5 flex gap-2.5 border-t border-slate-100 pt-4">
                        <button
                          onClick={() => handleReview(item, 'reject')}
                          disabled={isProcessing}
                          className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-rose-100 bg-rose-50/60 py-2.5 text-sm font-bold text-rose-600 transition hover:bg-rose-100 active:scale-[0.98] disabled:opacity-50"
                        >
                          <X size={16} /> Reject
                        </button>
                        <button
                          onClick={() => handleReview(item, 'approve')}
                          disabled={isProcessing}
                          className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-green-600 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald-500/20 transition hover:from-emerald-500 hover:to-green-500 active:scale-[0.98] disabled:opacity-50"
                        >
                          {isProcessing ? (
                            <Loader2 size={16} className="animate-spin" />
                          ) : (
                            <Check size={16} />
                          )}
                          {community ? 'Approve' : 'Verify'}
                        </button>
                      </div>
                    </div>
                  </AdminCard>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
