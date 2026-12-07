'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createAppSupabaseClient } from '../utils/supabaseClient';
import {
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  Download,
  GraduationCap,
  Leaf,
  LogIn,
  MapPin,
  MessageCircle,
  ScanLine,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';

export default function WelcomeScreen() {
  const router = useRouter();
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  // Keep one stable client so the connection is never destroyed on re-render.
  // Native uses localStorage and web uses cookies; the shared helper picks the
  // right one and keeps the same instance for login, OAuth, and this page.
  const [supabase] = useState(() => createAppSupabaseClient());

  useEffect(() => {
    const checkUserSession = async () => {
      // Offline-safe session check: cached sessions can still open locally.
      // We intentionally do not read a fresh user record from Supabase here;
      // network/database calls are only needed for live auth actions (login,
      // signup, resend email), not for opening BioSight offline.
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session) {
        const role = session.user.user_metadata?.role;
        if (role === 'admin') {
          router.replace('/admin');
        } else if (role === 'educator') {
          router.replace('/educator');
        } else {
          router.replace('/dashboard');
        }
      } else {
        setIsCheckingAuth(false);
      }
    };

    checkUserSession();
  }, [router, supabase]);

  if (isCheckingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-b from-emerald-950 via-emerald-900 to-lime-500 text-white">
        <div className="flex flex-col items-center">
          <div className="relative flex h-28 w-28 items-center justify-center">
            <span className="absolute inset-0 animate-ping rounded-full bg-lime-300/20 [animation-duration:1.8s]" />
            <span className="absolute inset-3 rounded-[2rem] border border-white/15 bg-white/10 backdrop-blur-xl" />
            <Leaf size={44} strokeWidth={1.8} className="animate-pulse" />
          </div>
          <p className="mt-7 text-[10px] font-black uppercase tracking-[0.3em] text-lime-100/80">
            BioSight
          </p>
          <p className="mt-2 text-[9px] font-bold uppercase tracking-[0.2em] text-white/55">
            Preparing your field station
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-hidden bg-gradient-to-b from-emerald-950 via-emerald-900 to-lime-500 font-sans text-white selection:bg-lime-300/30">
      {/* Splash-matching ambient field layer */}
      <div className="pointer-events-none absolute inset-0 opacity-30">
        <div className="absolute -left-24 top-[-8rem] h-80 w-80 rounded-full bg-lime-300/25 blur-[110px]" />
        <div className="absolute bottom-[-10rem] right-[-7rem] h-[26rem] w-[26rem] rounded-full bg-emerald-300/20 blur-[120px]" />
        <div className="absolute top-24 left-[8%] h-2 w-2 rounded-full bg-white/25 blur-[1px]" />
        <div className="absolute top-[34%] right-[12%] h-3 w-3 rounded-full bg-lime-200/25 blur-[1px]" />
        <div className="absolute bottom-[24%] left-[16%] h-1.5 w-1.5 rounded-full bg-emerald-100/30 blur-[1px]" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-lime-200/70 to-transparent" />
      </div>

      <div className="biosight-splash-scan pointer-events-none absolute inset-x-0 h-32 bg-gradient-to-b from-transparent via-lime-100/10 to-transparent" />

      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-5 py-8 sm:px-8 lg:px-10">
        <section className="mx-auto w-full max-w-md animate-in fade-in slide-in-from-bottom-8 duration-1000 ease-out">
          <div className="flex flex-col items-center text-center">
            <div className="relative mb-6 flex h-32 w-32 items-center justify-center sm:h-36 sm:w-36">
              <span className="absolute inset-0 animate-ping rounded-full bg-lime-300/20 [animation-duration:1.8s]" />
              <span className="absolute inset-3 rounded-[2.2rem] border border-white/15 bg-white/10 shadow-[0_28px_80px_rgba(0,0,0,0.28)] backdrop-blur-xl" />
              <img
                src="/icon-512x512_512x512.png"
                alt="BioSight icon"
                width={160}
                height={160}
                className="relative h-20 w-20 rounded-[1.7rem] object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.38)] sm:h-24 sm:w-24"
                draggable="false"
              />
              <Sparkles size={16} className="absolute right-2 top-2 text-lime-200" />
            </div>

            <p className="mb-2 text-[10px] font-black uppercase tracking-[0.34em] text-lime-200/90">
              Biodiversity Explorer
            </p>

            <h1 className="bg-gradient-to-r from-white via-lime-100 to-emerald-100 bg-clip-text text-6xl font-black tracking-tight text-transparent drop-shadow-[0_8px_28px_rgba(0,0,0,0.25)] sm:text-7xl">
              BioSight
            </h1>

            <p className="mt-3 max-w-sm text-sm font-medium leading-relaxed text-emerald-50/85">
              Wildlife identification, conservation sightings, and classroom
              learning for Mindoro.
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              {[
                { icon: Camera, label: 'Live scan' },
                { icon: MapPin, label: 'Offline-ready' },
                { icon: ShieldCheck, label: 'BioSight' },
              ].map((item) => (
                <span
                  key={item.label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[9px] font-black uppercase tracking-[0.16em] text-emerald-50/85 backdrop-blur-md"
                >
                  <item.icon size={11} strokeWidth={2.5} />
                  {item.label}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-8 space-y-3">
            <Link href="/login" className="group block w-full">
              <span className="relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-full bg-gradient-to-r from-emerald-500 via-green-500 to-lime-500 py-4 text-sm font-black text-white shadow-2xl shadow-emerald-950/30 transition-all duration-300 group-hover:scale-[1.02] group-hover:shadow-lime-400/25">
                <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/25 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]" />
                <LogIn size={18} strokeWidth={2.5} />
                Student Log In
                <ArrowRight size={18} strokeWidth={2.5} className="transition-transform group-hover:translate-x-1" />
              </span>
            </Link>

            <Link href="/signup" className="group block w-full">
              <span className="flex w-full items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 py-4 text-sm font-black text-white shadow-xl shadow-emerald-950/20 backdrop-blur-xl transition-all duration-300 group-hover:scale-[1.02] group-hover:bg-white/15">
                <UserPlus size={18} strokeWidth={2.5} className="text-lime-200" />
                Create Account
              </span>
            </Link>

            <Link href="/download" className="group block w-full">
              <span className="flex w-full items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 py-4 text-sm font-black text-white shadow-xl shadow-emerald-950/20 backdrop-blur-xl transition-all duration-300 group-hover:scale-[1.02] group-hover:bg-white/15">
                <Download size={18} strokeWidth={2.5} className="text-lime-200" />
                Download the App
              </span>
            </Link>
          </div>

          <Link
            href="/educator/login"
            className="group mt-4 flex w-full items-center justify-between overflow-hidden rounded-[1.6rem] border border-white/15 bg-white/10 p-3 shadow-xl shadow-emerald-950/20 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:bg-white/15"
          >
            <span className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 text-lime-100 transition-transform duration-300 group-hover:scale-110">
                <GraduationCap size={21} strokeWidth={2} />
              </span>
              <span className="text-left">
                <span className="block text-[15px] font-black leading-tight">
                  Educator Portal
                </span>
                <span className="mt-0.5 block text-[9px] font-bold uppercase tracking-[0.18em] text-emerald-100/75">
                  For teachers
                </span>
              </span>
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white transition-colors duration-300 group-hover:bg-lime-300 group-hover:text-emerald-950">
              <ArrowRight size={16} strokeWidth={2.5} className="transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>

          <div className="mt-8 grid grid-cols-3 gap-2 text-center">
            {[
              { icon: ScanLine, label: 'AI Scan' },
              { icon: BookOpen, label: 'Lessons' },
              { icon: MessageCircle, label: 'Class Chat' },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-white/10 bg-white/[0.07] px-2 py-3 backdrop-blur-md"
              >
                <item.icon size={17} strokeWidth={2.2} className="mx-auto text-lime-200" />
                <p className="mt-1.5 text-[8px] font-black uppercase tracking-[0.14em] text-emerald-50/70">
                  {item.label}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-7 flex items-center justify-center gap-2 text-[9px] font-bold uppercase tracking-[0.2em] text-white/50">
            <CheckCircle2 size={12} className="text-lime-200" />
            Works offline for cached screens
          </div>
        </section>
      </main>

      <style dangerouslySetInnerHTML={{__html: `
        @keyframes shimmer {
          100% { transform: translateX(100%); }
        }
      `}} />
    </div>
  );
}
