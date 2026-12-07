import type { NextConfig } from "next";
import withPWAInit from "@ducanh2912/next-pwa";

const withPWA = withPWAInit({
  dest: "public",
  cacheOnFrontEndNav: true,
  aggressiveFrontEndNavCaching: true,
  reloadOnOnline: true,
  disable: process.env.NODE_ENV === "development", 
  register: true,
  // The Android package is a large download, not an app shell asset. Keep it
  // out of the precache so the PWA (and the APK's own embedded SW) never
  // tries to install the 38 MB binary that may not exist in the current context.
  publicExcludes: ["!BioSight.apk"],
  workboxOptions: {
    // The offline library needs to open even on a cold start with no signal.
    // A manifest transform appends it without disabling next-pwa's default
    // public-folder precache (icons, manifest and the Android APK).
    manifestTransforms: [
      async (entries) => ({
        manifest: [
          ...entries,
          { url: "/downloads", revision: null, size: 0 },
        ],
        warnings: [],
      }),
    ],
  },
});

const nextConfig: NextConfig = {
  // nodemailer relies on dynamic requires; keep it out of the server bundle.
  serverExternalPackages: ['nodemailer'],
  // THE UPDATED MAGIC FIX: 
  // Keeps middleware alive on Vercel AND local development. 
  // Only exports to static HTML when building the final Android APK!
  output: process.env.NODE_ENV === "development" || process.env.VERCEL ? undefined : 'export',
  images: {
    unoptimized: true, 
  },
  async headers() {
    return [
      {
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Pragma', value: 'no-cache' },
          { key: 'Expires', value: '0' },
        ],
      },
      {
        source: '/:path*',
        headers: [
          { key: 'Cache-Control', value: 'no-cache' },
        ],
      },
    ];
  },
};

export default withPWA(nextConfig);