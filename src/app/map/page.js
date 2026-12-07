'use client';

import React, { useState, useEffect } from 'react';
import { createAppSupabaseClient } from '../../utils/supabaseClient';
import Link from 'next/link';
import { ArrowLeft, Map as MapIcon, Activity, MessageSquare, User, RefreshCw } from 'lucide-react';
import MapWrapper from '../../components/MapWrapper';
import useRealtimeRefresh from '../../hooks/useRealtimeRefresh';

export default function MapPage() {
  const [sightings, setSightings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);

  const [supabase] = useState(() => createAppSupabaseClient());

  const refreshMap = async (showLoader = true) => {
    if (showLoader) setLoading(true);
    const { data } = await supabase
      .from('sightings')
      .select('*')
      .not('gps_latitude', 'is', null)
      .order('created_at', { ascending: false });

    setSightings(data || []);
    setLastUpdated(new Date().toISOString());
    if (showLoader) setLoading(false);
  };

  useEffect(() => {
    refreshMap();
  }, []);

  useRealtimeRefresh({
    supabase,
    channelName: 'conservation-map-live',
    tables: ['sightings'],
    onChange: () => refreshMap(false),
  });

  const totalMapped = sightings.length;
  const safeCount = sightings.filter((s) => s.danger_level === 'Safe').length;
  const alertCount = totalMapped - safeCount;

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-50 dark:bg-emerald-950 flex flex-col items-center justify-center transition-colors duration-500">
        <div className="w-12 h-12 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin mb-4" />
      </div>
    );
  }

  return (
    <div className="h-screen w-full bg-stone-50 dark:bg-emerald-950 flex flex-col relative overflow-hidden font-sans selection:bg-emerald-500/30 transition-colors duration-500">
      <div className="pointer-events-none fixed left-[-10%] top-[15%] h-[50%] w-[50%] rounded-full bg-emerald-400/10 blur-[120px] dark:bg-emerald-500/5" />

      {/* HEADER OVERLAY */}
      <header className="absolute top-0 left-0 w-full z-40 px-6 pt-4 pb-4 flex items-start justify-between bg-gradient-to-b from-emerald-950/90 via-emerald-900/70 to-transparent pointer-events-none">
        <div className="flex items-center gap-4 pointer-events-auto">
          <Link href="/dashboard">
            <button className="w-10 h-10 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center border border-white/30 shadow-sm hover:scale-105 transition-all text-white">
              <ArrowLeft size={20} strokeWidth={2.5} />
            </button>
          </Link>
          <div className="flex flex-col text-white drop-shadow-md">
            <h1 className="text-xl font-black tracking-tight">Conservation Map</h1>
            <p className="text-[10px] font-bold uppercase tracking-widest leading-none mt-0.5 text-emerald-300">
              Live Spatial Monitoring
            </p>
          </div>
        </div>
        <button
          onClick={refreshMap}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 backdrop-blur-md border border-white/30 shadow-sm text-white transition-all hover:scale-105"
          aria-label="Refresh map"
          disabled={loading}
        >
          <RefreshCw size={18} strokeWidth={2.5} className={loading ? 'animate-spin' : ''} />
        </button>
      </header>

      {/* STATS OVERLAY (Proof of Monitoring!) */}
      <div className="absolute top-24 left-6 z-40 pointer-events-auto animate-in slide-in-from-left-8 duration-700">
        <div className="bg-emerald-50/85 dark:bg-emerald-950/60 backdrop-blur-xl p-4 rounded-3xl border border-emerald-200/60 dark:border-emerald-800/60 shadow-xl shadow-emerald-900/20 flex flex-col gap-3 min-w-[160px]">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="text-[10px] font-black uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400">Live</span>
          </div>
          <div>
            <p className="text-[10px] font-bold text-emerald-700/80 dark:text-emerald-300 uppercase tracking-widest">Total Plotted</p>
            <p className="text-2xl font-black text-emerald-900 dark:text-emerald-50 leading-none mt-1">{totalMapped}</p>
          </div>
          <div className="w-full h-px bg-emerald-200/60 dark:bg-emerald-800/60"></div>
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-emerald-500"></div> Safe: {safeCount}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-rose-500"></div> Alerts: {alertCount}
            </span>
          </div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700/70 dark:text-emerald-300/70">
            Updated {lastUpdated ? new Date(lastUpdated).toLocaleTimeString() : '—'}
          </div>
        </div>
      </div>

      {/* THE ACTUAL MAP */}
      <div className="flex-1 w-full h-full z-0 bg-emerald-100 dark:bg-emerald-950/70">
        <MapWrapper sightings={sightings} />
      </div>

      {/* BOTTOM NAVIGATION */}
      <div className="pointer-events-none fixed bottom-0 left-0 z-50 w-full px-4 pb-5 sm:px-6">
        <nav className="pointer-events-auto mx-auto flex max-w-md items-center justify-between rounded-full border border-white/40 bg-white/90 p-2 shadow-2xl shadow-slate-900/10 backdrop-blur-xl transition-all duration-300 dark:border-slate-800/80 dark:bg-slate-900/90">
          <NavPill href="/dashboard" icon={Activity} label="Home" />
          <NavPill href="/map" icon={MapIcon} label="Map" active />
          <NavPill href="/chat" icon={MessageSquare} label="Chat" />
          <NavPill href="/profile" icon={User} label="Profile" />
        </nav>
      </div>
    </div>
  );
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
