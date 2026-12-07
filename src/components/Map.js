// src/components/Map.js
'use client';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// THE NEW PLAYFUL MAP PIN (Wildlife style)
const wildlifeIcon = new L.DivIcon({
  className: 'custom-icon',
  html: `
    <div style="
      background-color: #10b981; /* Emerald 500 */
      width: 44px; 
      height: 44px; 
      border-radius: 50%; 
      border: 4px solid white; 
      box-shadow: 0 6px 0 #059669; /* Playful bottom shadow (Emerald 600) */
      display: flex; 
      align-items: center; 
      justify-content: center; 
      font-size: 24px;
      transform: translateY(-5px);
      transition: transform 0.2s;
    ">🐾</div>
  `,
  iconSize: [44, 44],
  iconAnchor: [22, 44],
  popupAnchor: [0, -44]
});

// FIX: Added default empty array here -> { sightings = [] }
export default function Map({ sightings = [] }) {
  // Center coordinates pointing near Mindoro
  const defaultCenter = [12.8797, 121.7740];

  return (
    <MapContainer 
      center={defaultCenter} 
      zoom={7} 
      style={{ height: "100%", width: "100%", zIndex: 0 }}
      zoomControl={false} 
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {/* FIX: Added optional chaining (?) to safely map over the array */}
      {sightings?.map((sighting, index) => (
        sighting.gps_latitude && sighting.gps_longitude ? (
          <Marker 
            key={sighting.id || sighting.sighting_id || index} 
            position={[sighting.gps_latitude, sighting.gps_longitude]} 
            icon={wildlifeIcon}
          >
            <Popup className="playful-popup">
              {/* PLAYFUL POPUP CARD */}
              <div className="text-center min-w-[160px] p-1 font-sans">
                
                {/* Image */}
                <div className="bg-emerald-50 rounded-xl overflow-hidden mb-3 border-4 border-emerald-100 flex items-center justify-center h-28 relative">
                  {sighting.image_url ? (
                    <img 
                      src={sighting.image_url} 
                      alt="Wildlife Sighting" 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-5xl">🐾</span>
                  )}
                  {/* Danger Badge overlay */}
                  <span className={`absolute bottom-2 right-2 text-[9px] font-black px-2 py-1 rounded-full border-2 border-white shadow-sm ${
                    sighting.danger_level === 'Safe' ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
                  }`}>
                    {sighting.danger_level === 'Safe' ? '🟢 SAFE' : '🔴 DANGER'}
                  </span>
                </div>

                {/* Text Data */}
                <h3 className="font-black text-emerald-700 text-lg leading-tight mb-1">
                  {sighting.common_name}
                </h3>
                <p className="text-xs font-bold text-slate-500 bg-slate-100 rounded-full px-2 py-1 inline-block">
                  Found by: <span className="text-slate-800">{sighting.user_name}</span>
                </p>
              </div>
            </Popup>
          </Marker>
        ) : null
      ))}
    </MapContainer>
  );
}