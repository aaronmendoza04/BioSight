// src/components/MapLoader.js
'use client';

import dynamic from 'next/dynamic';

// Dynamically import the Map component with SSR disabled
const Map = dynamic(() => import('./Map'), { 
  ssr: false,
  loading: () => (
    <div className="h-full w-full flex items-center justify-center bg-stone-50 text-emerald-600 font-bold uppercase tracking-widest text-sm">
      Loading Map...
    </div>
  )
});

export default function MapLoader({ sightings }) {
  return <Map sightings={sightings} />;
}