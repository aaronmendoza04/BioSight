'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { createBrowserClient } from '@supabase/ssr';
import {
  ArrowLeft, ShieldCheck, AlertTriangle, Database, Trash2, Camera, Activity, Search,
  MapPin, CheckCircle, BookOpen, Sparkles, Leaf, Clock,
} from 'lucide-react';
import { AdminCard, LoadingState, Badge } from '../../../../components/admin/AdminUI';

function AdminScannedDetailContent() {
  const searchParams = useSearchParams();
  const scanId = searchParams.get('id');
  const router = useRouter();

  const [scan, setScan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);

  const [supabase] = useState(() =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    )
  );

  useEffect(() => {
    const fetchScanDetail = async () => {
      if (!scanId) return;
      setLoading(true);

      // Try querying by 'id' first, fallback to 'sighting_id'
      let { data, error } = await supabase.from('sightings').select('*').eq('id', scanId).single();

      if (error) {
        const fallback = await supabase.from('sightings').select('*').eq('sighting_id', scanId).single();
        data = fallback.data;
      }

      if (data) {
        setScan(data);
      } else {
        alert('Scan record not found.');
        router.push('/admin/species');
      }
      setLoading(false);
    };

    fetchScanDetail();
  }, [scanId, router, supabase]);

  const handleDelete = async () => {
    if (window.confirm(`WARNING: Are you sure you want to delete this scan by ${scan.user_name}? This will remove it from their profile.`)) {
      setIsDeleting(true);

      // Safely delete using whichever ID format matched
      const idKey = scan.sighting_id ? 'sighting_id' : 'id';
      const { error } = await supabase.from('sightings').delete().eq(idKey, scan[idKey]);

      if (!error) {
        router.push('/admin/species');
      } else {
        alert('Failed to delete record: ' + error.message);
        setIsDeleting(false);
      }
    }
  };

  const handleVerify = async () => {
    if (window.confirm('Mark this scan as Verified?')) {
      const idKey = scan.sighting_id ? 'sighting_id' : 'id';
      await supabase.from('sightings').update({ status: 'Verified' }).eq(idKey, scan[idKey]);
      setScan({ ...scan, status: 'Verified' });
    }
  };

  if (loading) {
    return <LoadingState label="Loading scan record..." />;
  }

  const isSafe = scan.danger_level === 'Safe';

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-10">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/species">
          <button className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 shadow-sm transition hover:border-emerald-200 hover:text-emerald-700">
            <ArrowLeft size={16} /> Back to scans
          </button>
        </Link>
        <Badge toneName={scan.status === 'Verified' ? 'emerald' : 'amber'} dot>
          <Database size={11} /> {scan.status || 'Pending'} record
        </Badge>
      </div>

      <AdminCard className="overflow-hidden">
        {/* Hero image */}
        <div className="relative aspect-[21/9] w-full overflow-hidden bg-slate-100">
          {scan.image_url ? (
            <img src={scan.image_url} alt={scan.common_name} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-slate-300">
              <Camera size={54} />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
          <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl font-black leading-tight text-white drop-shadow-sm sm:text-4xl">
                {scan.common_name}
              </h1>
              <p className="text-sm font-medium italic text-white/70">{scan.scientific_name}</p>
            </div>
            <div className="flex items-center gap-2 rounded-full border border-white/20 bg-black/40 px-3.5 py-1.5 text-[11px] font-bold text-white backdrop-blur-md">
              <Sparkles size={12} className="text-lime-300" /> AI match: {scan.confidence || 0}%
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-7">
          {/* Status row */}
          <div className="mb-6 flex flex-wrap items-center gap-2.5">
            <div
              className={`flex items-center gap-2 rounded-2xl border px-3.5 py-2 text-xs font-black uppercase tracking-wider ${
                isSafe
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-rose-200 bg-rose-50 text-rose-700'
              }`}
            >
              {isSafe ? <ShieldCheck size={15} /> : <AlertTriangle size={15} />}
              {scan.danger_level || 'Unknown risk'}
            </div>
            {scan.local_name && scan.local_name !== 'N/A' && (
              <div className="flex items-center gap-2 rounded-2xl border border-lime-200 bg-lime-50 px-3.5 py-2 text-xs font-bold text-lime-700">
                <Leaf size={14} /> Local name: {scan.local_name}
              </div>
            )}
          </div>

          {/* Info grid */}
          <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
              <p className="mb-1 flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-slate-400">
                <Search size={11} /> Explorer details
              </p>
              <p className="text-sm font-bold text-slate-700">{scan.user_name || 'Explorer'}</p>
              <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                <Clock size={11} /> {new Date(scan.created_at).toLocaleDateString()}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
              <p className="mb-1 flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-slate-400">
                <MapPin size={11} /> GPS location
              </p>
              <p className="text-sm font-bold text-slate-700">{scan.location || 'Mindoro, Philippines'}</p>
              {scan.gps_latitude && (
                <p className="mt-1 text-xs text-slate-500">
                  Lat: {scan.gps_latitude.toFixed(4)}, Lng: {scan.gps_longitude.toFixed(4)}
                </p>
              )}
            </div>
          </div>

          {/* Field notes */}
          <div className="mb-7 space-y-4 rounded-2xl border border-emerald-100 bg-emerald-50/50 p-5">
            <div>
              <p className="mb-1 flex items-center gap-1.5 text-sm font-bold text-emerald-700">
                <BookOpen size={14} /> Conservation status
              </p>
              <p className="text-sm font-medium text-slate-700">{scan.conservation_status || 'Status Unknown'}</p>
            </div>

            <div className="h-px w-full bg-emerald-100/70" />

            <div>
              <p className="mb-1 text-sm font-bold text-emerald-700">Field notes (AI description)</p>
              <p className="text-sm leading-relaxed text-slate-700">
                {scan.description || 'No field notes available for this sighting.'}
              </p>
            </div>

            {scan.fun_fact_tagalog && (
              <>
                <div className="h-px w-full bg-emerald-100/70" />
                <div>
                  <p className="mb-1 text-sm font-bold text-emerald-700">Kaalaman (local fact)</p>
                  <p className="text-sm leading-relaxed text-slate-700">{scan.fun_fact_tagalog}</p>
                </div>
              </>
            )}
          </div>

          {/* Controls */}
          <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row">
            {scan.status === 'Pending' && (
              <button
                onClick={handleVerify}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-green-600 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-500/20 transition hover:from-emerald-500 hover:to-green-500 active:scale-[0.98]"
              >
                <CheckCircle size={18} /> Approve & verify
              </button>
            )}

            <button
              onClick={handleDelete}
              disabled={isDeleting}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-rose-100 bg-rose-50 py-3 text-sm font-bold text-rose-600 transition hover:bg-rose-100 active:scale-[0.98] disabled:opacity-50"
            >
              {isDeleting ? (
                <>
                  <Activity size={18} className="animate-spin" /> Deleting...
                </>
              ) : (
                <>
                  <Trash2 size={18} /> Delete record
                </>
              )}
            </button>
          </div>
        </div>
      </AdminCard>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<LoadingState label="Loading scan record..." />}>
      <AdminScannedDetailContent />
    </Suspense>
  );
}
