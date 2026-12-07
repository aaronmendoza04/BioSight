'use client';

import React, { useState, useEffect } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import {
  BrainCircuit, MapPin, AlertTriangle, ShieldCheck, Activity, Loader2, Sparkles,
  Radar, Leaf, ArrowRight, TrendingUp,
} from 'lucide-react';
import { AdminPageHeader, AdminCard, EmptyState, Badge, primaryButtonClass } from '../../../components/admin/AdminUI';
import { COMMUNITY_POST_MARKER } from '../../../utils/community';

export default function EcosystemIntelligence() {
  const [loading, setLoading] = useState(false);
  const [dataReady, setDataReady] = useState(false);
  const [report, setReport] = useState(null);
  const [sightingCount, setSightingCount] = useState(0);

  const [supabase] = useState(() =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    )
  );

  useEffect(() => {
    // Grab the count of verified sightings to show before generating
    const checkData = async () => {
      const { count } = await supabase
        .from('sightings')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'Verified')
        .neq('species_name', COMMUNITY_POST_MARKER);
      setSightingCount(count || 0);
      setDataReady(true);
    };
    checkData();
  }, [supabase]);

  const generateReport = async () => {
    setLoading(true);
    setReport(null);

    try {
      // 1. Fetch the actual data (limit to relevant columns to save token space)
      const { data: sightings } = await supabase
        .from('sightings')
        .select('common_name, danger_level, location, created_at')
        .eq('status', 'Verified')
        .neq('species_name', COMMUNITY_POST_MARKER)
        .order('created_at', { ascending: false })
        .limit(100);

      // The static web export and native bundle have no API routes, so always
      // call the deployed backend. Its route allows cross-origin requests.
      const configuredApiBase = process.env.NEXT_PUBLIC_API_BASE_URL;
      const deployedApiBase = (
        configuredApiBase && /^https?:\/\//i.test(configuredApiBase)
          ? configuredApiBase
          : 'https://biosight-psi-beryl.vercel.app'
      ).replace(/\/+$/, '');
      const endpoint = `${deployedApiBase}/api/intelligence`;

      // 2. Send to our API
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sightings }),
      });

      if (!response.ok) {
        throw new Error(`Intelligence service returned HTTP ${response.status}`);
      }

      const aiData = await response.json();
      if (aiData.executive_summary) {
        setReport(aiData);
      } else {
        alert('Failed to parse AI response.');
      }
    } catch (error) {
      console.error(error);
      alert('An error occurred while generating the report.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <AdminPageHeader
        icon={BrainCircuit}
        eyebrow="AI analysis"
        title="Ecosystem Intelligence"
        description="Turn verified field logs into spatial movement and human–wildlife conflict reports."
        toneName="violet"
        actions={
          <button
            onClick={generateReport}
            disabled={loading || !dataReady || sightingCount === 0}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-slate-900/15 transition hover:bg-emerald-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Analyzing data...
              </>
            ) : (
              <>
                <Sparkles size={16} /> Generate report
              </>
            )}
          </button>
        }
      />

      {/* Data readiness strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { icon: ShieldCheck, label: 'Verified logs', value: sightingCount, tone: 'text-emerald-600 bg-emerald-50' },
          { icon: Radar, label: 'Spatial model', value: 'Gemini 2.5', tone: 'text-violet-600 bg-violet-50' },
          { icon: TrendingUp, label: 'Report scope', value: 'Last 100', tone: 'text-sky-600 bg-sky-50' },
        ].map(({ icon: Icon, label, value, tone }) => (
          <AdminCard key={label} className="flex items-center gap-3 p-4">
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}>
              <Icon size={18} />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">{label}</p>
              <p className="text-lg font-black text-slate-800">{value}</p>
            </div>
          </AdminCard>
        ))}
      </div>

      {/* Empty state */}
      {!report && !loading && (
        <EmptyState
          icon={Leaf}
          title={sightingCount > 0 ? 'Ready when you are' : 'Waiting for verified data'}
          description={
            sightingCount > 0
              ? `The model will analyze ${sightingCount} verified field logs to surface hotspots, risks, and recommendations.`
              : 'Verify sightings first, then generate a spatial intelligence report from real field data.'
          }
          action={
            <button
              onClick={generateReport}
              disabled={!dataReady || sightingCount === 0}
              className={primaryButtonClass}
            >
              <BrainCircuit size={16} /> Run spatial analysis
            </button>
          }
        />
      )}

      {/* Loading */}
      {loading && (
        <AdminCard className="flex flex-col items-center justify-center py-16">
          <div className="relative mb-5 flex h-16 w-16 items-center justify-center">
            <span className="absolute inset-0 animate-ping rounded-full bg-violet-400/20" />
            <span className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-lg shadow-violet-500/30">
              <Loader2 size={24} className="animate-spin" />
            </span>
          </div>
          <p className="text-sm font-black uppercase tracking-[0.2em] text-slate-500">
            Running spatial algorithms
          </p>
          <p className="mt-1 text-xs text-slate-400">Mapping hotspots, conflicts, and conservation signals…</p>
        </AdminCard>
      )}

      {/* Report */}
      {report && !loading && (
        <div className="space-y-5 animate-in fade-in slide-in-from-bottom-6 duration-500">
          {/* Executive summary */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-700 via-emerald-800 to-green-950 p-6 text-white shadow-xl shadow-emerald-900/20 sm:p-8">
            <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-lime-300/10 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 left-1/3 h-52 w-52 rounded-full bg-emerald-400/10 blur-3xl" />
            <div className="relative">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1">
                <Sparkles size={12} className="text-lime-300" />
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-100">
                  Executive summary
                </span>
              </div>
              <p className="max-w-4xl text-base font-medium leading-relaxed text-emerald-50 sm:text-lg">
                {report.executive_summary}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Hotspots */}
            <AdminCard className="p-5 sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                  <MapPin size={17} />
                </div>
                <h3 className="text-sm font-black uppercase tracking-[0.14em] text-slate-400">Active hotspots</h3>
              </div>
              <div className="space-y-3">
                {report.hotspots.map((spot, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 transition hover:border-sky-200 hover:bg-sky-50/40"
                  >
                    <div className="mb-2 flex items-start justify-between gap-3">
                      <span className="font-bold text-slate-800">{spot.location}</span>
                      <Badge toneName="blue">{spot.activity_level}</Badge>
                    </div>
                    <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Dominant: <span className="text-slate-600">{spot.predominant_species}</span>
                    </p>
                    <p className="text-sm leading-relaxed text-slate-600">{spot.analysis}</p>
                  </div>
                ))}
              </div>
            </AdminCard>

            {/* Conflicts */}
            <AdminCard className="p-5 sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-500">
                  <AlertTriangle size={17} />
                </div>
                <h3 className="text-sm font-black uppercase tracking-[0.14em] text-slate-400">Conflict alerts</h3>
              </div>
              <div className="space-y-3">
                {report.conflict_alerts.map((alert, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-rose-100 bg-rose-50/50 p-4 transition hover:border-rose-200"
                  >
                    <div className="mb-2 flex items-start justify-between gap-3">
                      <span className="text-sm font-bold text-slate-800">{alert.risk}</span>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider ${
                          alert.severity === 'Critical'
                            ? 'bg-rose-500 text-white'
                            : 'bg-rose-200 text-rose-800'
                        }`}
                      >
                        {alert.severity}
                      </span>
                    </div>
                    <div className="mt-3 border-t border-rose-200/60 pt-3">
                      <span className="mb-1 block text-[10px] font-black uppercase tracking-wider text-rose-500">
                        Mitigation
                      </span>
                      <p className="text-sm leading-relaxed text-slate-600">{alert.mitigation}</p>
                    </div>
                  </div>
                ))}
              </div>
            </AdminCard>
          </div>

          {/* Recommendations */}
          <AdminCard className="p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <ShieldCheck size={17} />
              </div>
              <h3 className="text-sm font-black uppercase tracking-[0.14em] text-slate-400">
                Strategic recommendations
              </h3>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {report.strategic_recommendations.map((rec, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 transition hover:border-emerald-200 hover:bg-emerald-50/40"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-green-600 text-sm font-black text-white shadow-sm">
                    {idx + 1}
                  </div>
                  <p className="pt-1 text-sm font-medium text-slate-700">{rec}</p>
                  <ArrowRight size={14} className="ml-auto mt-2 shrink-0 text-slate-300" />
                </div>
              ))}
            </div>
          </AdminCard>
        </div>
      )}
    </div>
  );
}
