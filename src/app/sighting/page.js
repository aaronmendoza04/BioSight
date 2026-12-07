'use client';
import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { createAppSupabaseClient } from '../../utils/supabaseClient';
import Link from 'next/link';
import { ArrowLeft, BookOpen, ChevronRight, Sparkles, ShieldCheck, AlertTriangle, MapPin, Calendar, Camera } from 'lucide-react';
import { isCommunityPost } from '../../utils/community';
import { buildSpeciesLessonHref } from '../../utils/speciesLesson';

function SightingContent() {
  const searchParams = useSearchParams();
  const sightingId = searchParams.get('id');
  const router = useRouter();
  const [sighting, setSighting] = useState(null);
  const [loading, setLoading] = useState(true);

  const [supabase] = useState(() => createAppSupabaseClient());

  useEffect(() => {
    const fetchSighting = async () => {
      if (!sightingId) return;
      let { data, error } = await supabase.from('sightings').select('*').eq('id', sightingId).single();
      if (error) {
        const fallback = await supabase.from('sightings').select('*').eq('sighting_id', sightingId).single();
        data = fallback.data;
      }

      // Community posts are not field logs, and pending posts must never be
      // viewable from a guessed /sighting URL.
      if (data && isCommunityPost(data)) {
        setSighting(null);
        setLoading(false);
        return;
      }

      setSighting(data);
      setLoading(false);
    };
    fetchSighting();
  }, [sightingId]);

  const getConfidenceColor = (confidence) => {
    const score = parseInt(confidence || 0);
    if (score < 60) return 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30';
    if (score < 85) return 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/30';
    return 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30';
  };

  if (loading) return (
    <div className="min-h-screen bg-stone-50 dark:bg-slate-950 flex flex-col items-center justify-center text-slate-500">
      <div className="w-10 h-10 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin mb-4"></div>
    </div>
  );

  if (!sighting) return (
    <div className="min-h-screen bg-stone-50 dark:bg-slate-950 flex flex-col items-center justify-center text-slate-500">
      <AlertTriangle size={48} className="mb-4 text-emerald-500" />
      <h2 className="font-bold text-xl text-slate-800 dark:text-white mb-2">Record Not Found</h2>
      <p className="text-sm mb-6 text-center max-w-xs">We couldn&apos;t find this discovery in the database.</p>
      <button onClick={() => router.back()} className="text-emerald-600 font-bold hover:underline">Go Back</button>
    </div>
  );

  const isSafe = sighting.danger_level === 'Safe';

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-slate-950 pb-20 font-sans transition-colors duration-500 text-slate-800 dark:text-white relative selection:bg-emerald-500/30 overflow-x-hidden">
      <div className="fixed top-[10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-emerald-400/10 dark:bg-emerald-500/5 blur-[120px] pointer-events-none z-0"></div>

      <header className="sticky top-0 z-40 px-6 py-4 flex items-center justify-between bg-white/70 dark:bg-slate-950/70 backdrop-blur-xl border-b border-white/20 dark:border-slate-800/50 transition-colors duration-500">
        <button onClick={() => router.back()} className="w-10 h-10 bg-white/50 dark:bg-slate-800/50 rounded-full flex items-center justify-center border border-slate-200 dark:border-slate-700 shadow-sm hover:scale-105 transition-all text-slate-600 dark:text-slate-300">
          <ArrowLeft size={20} strokeWidth={2.5} />
        </button>
        <h1 className="text-lg font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-green-600">
          Field Log
        </h1>
        <div className="w-10"></div>
      </header>

      <main className="max-w-md mx-auto sm:max-w-lg p-6 relative z-10 space-y-6">
        <div className="w-full aspect-[4/3] bg-slate-100 dark:bg-slate-800 rounded-[2rem] border border-slate-200/50 dark:border-slate-700/50 overflow-hidden shadow-lg shadow-emerald-500/10 relative animate-in zoom-in-95 duration-500">
          {sighting.image_url ? (
            <img src={sighting.image_url} alt={sighting.common_name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
              <Camera size={48} className="mb-2 opacity-50" />
              <p className="font-bold text-sm">No Image Provided</p>
            </div>
          )}

          <div className="absolute bottom-4 left-4 right-4 flex justify-between items-end">
            <div className="bg-black/40 backdrop-blur-md text-white px-3 py-1.5 rounded-full flex items-center gap-1.5 text-xs font-bold border border-white/20">
              <MapPin size={12} className="text-emerald-400" />
              {sighting.location || "Mindoro, Philippines"}
            </div>
            <div className="bg-black/40 backdrop-blur-md text-white px-3 py-1.5 rounded-full flex items-center gap-1.5 text-xs font-bold border border-white/20">
              <Calendar size={12} className="text-emerald-400" />
              {new Date(sighting.created_at).toLocaleDateString()}
            </div>
          </div>
        </div>

        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl rounded-[2.5rem] p-6 border border-white dark:border-slate-800 shadow-xl shadow-slate-200/50 dark:shadow-black/20 relative overflow-hidden animate-in slide-in-from-bottom-8 duration-700">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-400/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2"></div>
          <div className="flex justify-between items-start mb-6 relative z-10">
            <div className="pr-4">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-2.5 py-1 rounded-full uppercase tracking-widest mb-2 border border-emerald-100 dark:border-emerald-500/20">
                <Sparkles size={12} /> Logged Species
              </span>
              <h2 className="text-2xl font-black text-slate-800 dark:text-white leading-tight">
                {sighting.common_name}
              </h2>
              {sighting.local_name && sighting.local_name !== 'N/A' && (
                <p className="text-emerald-600 dark:text-emerald-400 font-bold text-sm mt-0.5">
                  Local Name: {sighting.local_name}
                </p>
              )}
              <p className="text-slate-500 dark:text-slate-400 font-medium text-xs mt-1">
                {sighting.scientific_name}
              </p>
            </div>

            <div className={`flex flex-col items-center justify-center w-14 h-14 rounded-2xl shrink-0 border ${
              isSafe
                ? 'bg-emerald-50 border-emerald-100 text-emerald-600 dark:bg-emerald-500/10 dark:border-emerald-500/20 dark:text-emerald-400'
                : 'bg-rose-50 border-rose-100 text-rose-600 dark:bg-rose-500/10 dark:border-rose-500/20 dark:text-rose-400'
            }`}>
              {isSafe ? <ShieldCheck size={20} /> : <AlertTriangle size={20} />}
              <span className="text-[8px] font-bold uppercase mt-1 tracking-wider text-center px-1 break-words">{sighting.danger_level}</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 mb-6 relative z-10">
            <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50 p-3 rounded-2xl flex flex-col justify-center">
              <p className="text-slate-400 dark:text-slate-500 text-[9px] font-bold uppercase tracking-widest mb-0.5">Status</p>
              <p className="text-slate-700 dark:text-slate-200 font-bold text-xs truncate">{sighting.conservation_status || 'Unknown'}</p>
            </div>

            <div className={`border p-3 rounded-2xl flex flex-col justify-center ${getConfidenceColor(sighting.confidence)}`}>
              <p className="text-[9px] font-bold uppercase tracking-widest mb-0.5 opacity-80">AI Confidence</p>
              <p className="font-bold text-xs truncate">{sighting.confidence || 0}%</p>
            </div>
          </div>

          <div className="bg-green-50/50 dark:bg-green-500/5 border border-green-100 dark:border-green-500/10 rounded-2xl p-4 mb-6 relative z-10">
            <p className="text-slate-700 dark:text-slate-300 font-medium text-sm leading-relaxed">
              <span className="font-bold text-emerald-600 dark:text-emerald-400 mr-2">Field Notes:</span>
              {sighting.description || "No notes available for this sighting."}
            </p>

            {sighting.fun_fact_tagalog && (
              <>
                <div className="h-px bg-green-200/50 dark:bg-green-800/50 w-full my-3"></div>
                <p className="text-slate-700 dark:text-slate-300 font-medium text-sm leading-relaxed">
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 mr-2">Kaalaman:</span>
                  {sighting.fun_fact_tagalog}
                </p>
              </>
            )}
          </div>
          <div className="space-y-3">
            <Link
              href={buildSpeciesLessonHref({
                commonName: sighting.common_name,
                scientificName: sighting.scientific_name,
                localName: sighting.local_name,
                conservationStatus: sighting.conservation_status,
                dangerLevel: sighting.danger_level,
              })}
              className="group flex w-full items-center gap-3 rounded-[1.5rem] border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-left transition-all hover:bg-emerald-100 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/15"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm dark:bg-slate-900 dark:text-emerald-400">
                <BookOpen size={20} strokeWidth={2.5} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-black text-emerald-900 dark:text-emerald-100">
                  Learn more about this species
                </span>
                <span className="mt-0.5 block text-[10px] font-semibold leading-snug text-emerald-700/80 dark:text-emerald-300/80">
                  BioBot field course · 3-question quiz · Earn a Species Expert badge
                </span>
              </span>
              <ChevronRight
                size={18}
                className="shrink-0 text-emerald-600 transition-transform group-hover:translate-x-0.5 dark:text-emerald-400"
                strokeWidth={2.5}
              />
            </Link>

            <Link href="/community">
              <button className="w-full py-4 rounded-2xl font-bold text-sm bg-gradient-to-r from-emerald-600 to-green-600 text-white shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/40 hover:scale-[1.02] transition-all flex items-center justify-center gap-2">
                Share to Community Feed
              </button>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function SightingDetailsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-stone-50 flex items-center justify-center">Loading...</div>}>
      <SightingContent />
    </Suspense>
  );
}