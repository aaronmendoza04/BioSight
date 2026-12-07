'use client';

import React from 'react';
import Link from 'next/link';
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

const FEATURES = [
  { icon: ScanLine, label: 'Live AI Scan' },
  { icon: MapPin, label: 'Offline Map' },
  { icon: BookOpen, label: 'Classroom' },
  { icon: MessageCircle, label: 'Class Chat' },
];

export default function DownloadPage() {
  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-hidden bg-gradient-to-b from-emerald-950 via-emerald-900 to-lime-500 font-sans text-white selection:bg-lime-300/30">
      {/* Ambient field layer */}
      <div className="pointer-events-none absolute inset-0 opacity-30">
        <div className="absolute -left-24 top-[-8rem] h-80 w-80 rounded-full bg-lime-300/25 blur-[110px]" />
        <div className="absolute bottom-[-10rem] right-[-7rem] h-[26rem] w-[26rem] rounded-full bg-emerald-300/20 blur-[120px]" />
        <div className="absolute top-24 left-[8%] h-2 w-2 rounded-full bg-white/25 blur-[1px]" />
        <div className="absolute top-[34%] right-[12%] h-3 w-3 rounded-full bg-lime-200/25 blur-[1px]" />
        <div className="absolute bottom-[24%] left-[16%] h-1.5 w-1.5 rounded-full bg-emerald-100/30 blur-[1px]" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-lime-200/70 to-transparent" />
      </div>

      <div className="biosight-splash-scan pointer-events-none absolute inset-x-0 h-32 bg-gradient-to-b from-transparent via-lime-100/10 to-transparent" />

      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-5 py-12 sm:px-8 lg:px-10">
        <section className="mx-auto w-full max-w-2xl animate-in fade-in slide-in-from-bottom-8 duration-1000 ease-out">
          <div className="flex flex-col items-center text-center">
            <div className="relative mb-6 flex h-24 w-24 items-center justify-center sm:mb-8 sm:h-28 sm:w-28">
              <span className="absolute inset-0 animate-ping rounded-full bg-lime-300/20 [animation-duration:1.8s]" />
              <span className="absolute inset-3 rounded-[2rem] border border-white/15 bg-white/10 shadow-[0_28px_80px_rgba(0,0,0,0.28)] backdrop-blur-xl" />
              <img
                src="/icon-512x512_512x512.png"
                alt="BioSight icon"
                width={96}
                height={96}
                className="relative h-16 w-16 rounded-[1.7rem] object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.38)] sm:h-20 sm:w-20"
                draggable="false"
              />
              <Sparkles size={14} className="absolute right-0 top-0 text-lime-200" />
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
              {FEATURES.map((item) => (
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

          <div className="mt-9 rounded-[2rem] border border-white/20 bg-white/10 p-6 shadow-2xl shadow-emerald-950/30 backdrop-blur-xl sm:mt-10 sm:p-8">
            <p className="text-[10px] font-black uppercase tracking-[0.28em] text-lime-200/90">
              Get the app
            </p>

            <h2 className="mt-2 text-2xl font-black tracking-tight text-white sm:text-3xl">
              Download BioSight for Android
            </h2>

            <p className="mt-3 text-sm font-medium leading-relaxed text-emerald-50/85">
              Grab the native Android app to run live AI scans, map conservation
              sightings, and take classroom learning offline — no browser required.
            </p>

            <a
              href="/BioSight.apk"
              download="BioSight.apk"
              className="group relative mt-6 block w-full overflow-hidden rounded-full bg-gradient-to-r from-emerald-500 via-green-500 to-lime-500 py-4 text-center text-sm font-black text-white shadow-2xl shadow-emerald-950/30 transition-all duration-300 hover:scale-[1.02] hover:shadow-lime-400/25"
            >
              <span className="absolute inset-0 w-full bg-gradient-to-r from-transparent via-white/25 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]" />
              <span className="relative flex items-center justify-center gap-2">
                <Download size={18} strokeWidth={2.5} />
                Download BioSight APK
              </span>
            </a>

            <p className="mt-3 text-center text-[10px] font-bold uppercase tracking-[0.18em] text-white/55">
              Android package · ~38 MB
            </p>

            <div className="mt-6 space-y-3 rounded-2xl border border-white/15 bg-black/15 p-4 sm:p-5">
              <p className="flex items-start gap-2.5 text-xs font-medium leading-relaxed text-emerald-50/90">
                <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-lime-200" />
                <span>
                  <span className="font-black text-white">1.</span> Download the
                  APK above and open the downloaded file.
                </span>
              </p>
              <p className="flex items-start gap-2.5 text-xs font-medium leading-relaxed text-emerald-50/90">
                <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-lime-200" />
                <span>
                  <span className="font-black text-white">2.</span> If Android
                  asks, allow installing from your browser under
                  &quot;Install unknown apps&quot;.
                </span>
              </p>
              <p className="flex items-start gap-2.5 text-xs font-medium leading-relaxed text-emerald-50/90">
                <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-lime-200" />
                <span>
                  <span className="font-black text-white">3.</span> Install the
                  app, sign in, and start exploring Mindoro&apos;s wildlife.
                </span>
              </p>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-2 text-center sm:mt-10">
            {[
              { icon: Camera, label: 'AI Scan' },
              { icon: MapPin, label: 'Offline-ready' },
              { icon: ShieldCheck, label: 'Private' },
              { icon: Leaf, label: 'Conservation' },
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

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:mt-10">
            <Link href="/login" className="group flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-950/40 transition-all hover:scale-[1.02] hover:shadow-emerald-500/50 sm:w-auto">
              <LogIn size={16} strokeWidth={2.5} />
              Student Log In
              <ArrowRight size={16} strokeWidth={2.5} className="transition-transform group-hover:translate-x-0.5" />
            </Link>

            <Link
              href="/signup"
              className="group flex w-full items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 py-3.5 text-sm font-bold text-white shadow-xl shadow-emerald-950/20 backdrop-blur-xl transition-all hover:bg-white/15 sm:w-auto"
            >
              <UserPlus size={16} strokeWidth={2.5} className="text-lime-200" />
              Create Account
            </Link>

            <Link
              href="/educator/login"
              className="group mt-2 flex w-full items-center justify-between overflow-hidden rounded-[1.6rem] border border-white/15 bg-white/10 p-3 shadow-xl shadow-emerald-950/20 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:bg-white/15 sm:w-auto"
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
          </div>

          <div className="mt-8 flex items-center justify-center gap-2 text-[9px] font-bold uppercase tracking-[0.2em] text-white/50">
            <CheckCircle2 size={12} className="text-lime-200" />
            Works offline for cached screens
          </div>
        </section>
      </main>

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes shimmer {
          100% { transform: translateX(100%); }
        }
      ` }} />
    </div>
  );
}
