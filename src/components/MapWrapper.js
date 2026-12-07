// src/components/MapWrapper.js
'use client';

import dynamic from 'next/dynamic';
import React from 'react';

// Dynamically import the actual map component with SSR disabled
const InteractiveMap = dynamic(
  () => import('./MonitoringMap'),
  { 
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100 dark:bg-slate-900">
        <div className="w-12 h-12 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin mb-4"></div>
        <p className="text-slate-500 font-bold text-sm tracking-widest uppercase animate-pulse">Initializing GIS Data...</p>
      </div>
    )
  }
);

export default function MapWrapper({ sightings }) {
  return <InteractiveMap sightings={sightings} />;
}