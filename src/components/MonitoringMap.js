// src/components/MonitoringMap.js
'use client';

import React from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { AlertTriangle, ShieldCheck, Calendar } from 'lucide-react';

const createCustomIcon = (dangerLevel) => {
  const isSafe = dangerLevel === 'Safe';
  const color = isSafe ? '#10b981' : '#f43f5e'; 
  const shadow = isSafe ? 'rgba(16, 185, 129, 0.4)' : 'rgba(244, 63, 94, 0.4)';

  const markerHtml = `
    <div style="
      background-color: ${color}; 
      width: 24px; 
      height: 24px; 
      border-radius: 50%; 
      border: 3px solid white; 
      box-shadow: 0 0 0 4px ${shadow}, 0 4px 6px -1px rgba(0,0,0,0.2);
      transition: transform 0.2s;
    "></div>
  `;

  return L.divIcon({
    html: markerHtml,
    className: 'bg-transparent',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -16]
  });
};

export default function MonitoringMap({ sightings }) {
  const mindoroCenter = [13.0, 121.1];

  return (
    <MapContainer 
      center={mindoroCenter} 
      zoom={9} 
      className="w-full h-full z-0"
      zoomControl={false}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {/* FIX: Added 'index' to the map function arguments */}
      {sightings.map((sighting, index) => {
        if (!sighting.gps_latitude || !sighting.gps_longitude) return null;

        // FIX: Create a guaranteed unique key checking all possible ID names
        const uniqueKey = sighting.sighting_id || sighting.id || `marker-${index}`;

        return (
          <Marker 
            key={uniqueKey} 
            position={[sighting.gps_latitude, sighting.gps_longitude]}
            icon={createCustomIcon(sighting.danger_level)}
          >
            <Popup className="rounded-3xl overflow-hidden">
              <div className="p-1 min-w-[200px]">
                {sighting.image_url && (
                  <div className="w-full h-32 rounded-xl overflow-hidden mb-3">
                    <img src={sighting.image_url} alt={sighting.common_name} className="w-full h-full object-cover" />
                  </div>
                )}
                
                <h3 className="font-black text-slate-800 text-lg leading-tight mb-1">{sighting.common_name}</h3>
                <p className="text-xs font-medium text-slate-500 italic mb-3">{sighting.scientific_name}</p>
                
                <div className="flex items-center gap-2 mb-2">
                  {sighting.danger_level === 'Safe' 
                    ? <span className="bg-emerald-100 text-emerald-700 px-2 py-1 rounded-md text-[10px] font-bold uppercase flex items-center gap-1"><ShieldCheck size={12}/> Safe</span>
                    : <span className="bg-rose-100 text-rose-700 px-2 py-1 rounded-md text-[10px] font-bold uppercase flex items-center gap-1"><AlertTriangle size={12}/> {sighting.danger_level}</span>
                  }
                  <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded-md text-[10px] font-bold uppercase">
                    {sighting.status}
                  </span>
                </div>

                <div className="flex justify-between items-center text-[10px] text-slate-400 mt-4 border-t border-slate-100 pt-2">
                  <span className="flex items-center gap-1"><Calendar size={10} /> {new Date(sighting.created_at).toLocaleDateString()}</span>
                  <span>By: {sighting.user_name}</span>
                </div>
              </div>
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}