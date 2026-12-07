'use client';

import { useEffect, useState } from 'react';

const SPLASH_SEEN_KEY = 'biosight_splash_seen_in_session';

export default function AppSplash() {
  const [visible, setVisible] = useState(true);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let leaveTimer;
    let removeTimer;

    try {
      const alreadySeen = sessionStorage.getItem(SPLASH_SEEN_KEY) === 'true';
      if (alreadySeen) {
        setVisible(false);
        return undefined;
      }
      sessionStorage.setItem(SPLASH_SEEN_KEY, 'true');
    } catch {
      // Session storage can be unavailable in some WebViews. The splash still
      // works without it; it just shows again on the next cold start.
    }

    leaveTimer = window.setTimeout(() => {
      setLeaving(true);
      removeTimer = window.setTimeout(() => setVisible(false), 280);
    }, 1500);

    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(removeTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[10000] flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-emerald-950 via-emerald-900 to-lime-500 text-white transition-opacity duration-300 ${
        leaving ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="pointer-events-none absolute inset-0 opacity-25">
        <div className="absolute -left-24 top-[-8rem] h-80 w-80 rounded-full bg-lime-300/30 blur-[110px]" />
        <div className="absolute bottom-[-10rem] right-[-7rem] h-[26rem] w-[26rem] rounded-full bg-emerald-300/25 blur-[120px]" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-lime-200/70 to-transparent" />
      </div>

      <div className="biosight-splash-scan pointer-events-none absolute inset-x-0 h-32 bg-gradient-to-b from-transparent via-lime-100/10 to-transparent" />

      <div className="animate-in zoom-in-95 duration-700 ease-out relative flex flex-col items-center px-6 text-center">
        <div className="relative mb-9 flex h-36 w-36 items-center justify-center sm:h-44 sm:w-44">
          <span className="absolute inset-0 animate-ping rounded-full bg-lime-300/20 [animation-duration:1.8s]" />
          <span className="absolute inset-3 rounded-[2.4rem] border border-white/15 bg-white/10 shadow-[0_28px_80px_rgba(0,0,0,0.28)] backdrop-blur-xl" />
          <span className="absolute inset-0 rounded-full border border-lime-200/20" />
          <img
            src="/icon-512x512_512x512.png"
            alt=""
            width={160}
            height={160}
            className="relative h-24 w-24 rounded-[2rem] object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.35)] sm:h-28 sm:w-28"
            draggable="false"
          />
          <span className="absolute -bottom-2 left-1/2 h-2 w-24 -translate-x-1/2 rounded-full bg-black/25 blur-md" />
        </div>

        <p className="mb-2 text-[10px] font-black uppercase tracking-[0.34em] text-lime-200/90">
          Biodiversity Explorer
        </p>

        <h1 className="bg-gradient-to-r from-white via-lime-100 to-emerald-100 bg-clip-text text-6xl font-black tracking-tight text-transparent drop-shadow-[0_8px_28px_rgba(0,0,0,0.25)] sm:text-7xl">
          BioSight
        </h1>

        <p className="mt-3 max-w-xs text-xs font-bold leading-relaxed tracking-wide text-emerald-50/85 sm:text-sm">
          Wildlife identification, conservation sightings, and classroom learning.
        </p>

        <div className="mt-10 flex flex-col items-center gap-4">
          <div className="h-1.5 w-52 overflow-hidden rounded-full bg-white/15 sm:w-64">
            <div className="biosight-splash-bar h-full w-1/2 rounded-full bg-gradient-to-r from-lime-200 via-white to-emerald-300 shadow-[0_0_18px_rgba(190,242,100,0.8)]" />
          </div>
          <p className="text-[9px] font-black uppercase tracking-[0.28em] text-white/65">
            Preparing your field station
          </p>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between px-6 pb-6 text-[8px] font-black uppercase tracking-[0.24em] text-white/45 sm:px-8">
        <span>Live scan</span>
        <span>Offline-ready</span>
        <span>BioSight</span>
      </div>
    </div>
  );
}
