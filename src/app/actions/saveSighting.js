// src/app/actions/saveSighting.js
'use server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function saveSighting(sightingData, imageUrl, location) {
  const cookieStore = await cookies();
  
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll(cookiesToSet) {
           // Required function structure for Supabase SSR
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "You must be logged in to save." };

  // UPDATED: Changed fallback name to Bio Explorer
  const userName = user.user_metadata?.full_name || 'Bio Explorer';

  const { data, error } = await supabase
    .from('sightings')
    .insert([
      {
        user_id: user.id,
        user_name: userName,
        image_url: imageUrl,
        common_name: sightingData.common_name,
        scientific_name: sightingData.scientific_name,
        conservation_status: sightingData.conservation_status,
        danger_level: sightingData.danger_level,
        // Sighting records start as Pending; only an admin can verify them.
        status: 'Pending', 
        // UPDATED: Fallback coordinates set to Calapan City, Oriental Mindoro
        gps_latitude: location?.latitude || 13.41,
        gps_longitude: location?.longitude || 121.18
      }
    ]);

  if (error) {
    console.error("Database Error:", error);
    return { error: error.message };
  }

  return { success: true };
}