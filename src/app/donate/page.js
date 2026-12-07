"use client";
import React from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ExternalLink, ShieldCheck, Heart, Leaf, BookOpen, Map, Activity, MessageSquare, User } from 'lucide-react';

export default function DonatePage() {
  const router = useRouter();

  const handleOnlineDonation = () => {
    // Redirects to MBCFI's official donation guide for PayPal and GCash instructions
    window.open("https://www.mbcfi.org.ph/how-to-donate/", "_blank", "noopener,noreferrer");
  };

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-slate-950 pb-32 transition-colors duration-500 font-sans text-slate-800 dark:text-white overflow-x-hidden selection:bg-emerald-500/30 relative">
      
      {/* AMBIENT BACKGROUND */}
      <div className="fixed top-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-emerald-400/10 dark:bg-emerald-500/5 blur-[120px] pointer-events-none"></div>
      <div className="fixed bottom-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-green-500/10 blur-[120px] pointer-events-none"></div>

      {/* 1. FLUID HERO HEADER */}
      <header className="relative bg-gradient-to-br from-emerald-900 via-emerald-700 to-green-600 rounded-b-[2.5rem] pt-12 pb-28 px-6 overflow-hidden shadow-xl shadow-emerald-900/20 transition-all duration-500">
        
        {/* Animated Background Orbs */}
        <div className="absolute top-10 right-8 w-40 h-40 bg-lime-300/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute top-24 left-6 w-32 h-32 bg-emerald-300/10 rounded-full blur-xl animate-pulse" style={{ animationDelay: '1s' }}></div>

        <div className="flex items-center justify-between relative z-20 mb-8">
          <button 
            onClick={() => router.back()} 
            className="w-10 h-10 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center border border-white/30 text-white shadow-sm hover:scale-105 hover:bg-white/30 transition-all duration-300"
          >
            <ArrowLeft size={20} strokeWidth={2.5} />
          </button>
          <div className="flex flex-col text-right">
            <h1 className="text-lg font-black text-white tracking-tight">Support Us</h1>
            <p className="text-[10px] font-bold text-emerald-100 uppercase tracking-widest">MBCFI</p>
          </div>
        </div>

        <div className="relative z-20 text-center animate-in fade-in slide-in-from-bottom-4 duration-700">
          <h2 className="text-3xl md:text-4xl font-black text-white drop-shadow-sm leading-tight">
            Protect Our Wildlife.<br/>Educate the Future.
          </h2>
        </div>
      </header>

      {/* 2. MAIN CONTENT GRID */}
      <main className="max-w-md mx-auto sm:max-w-2xl px-6 -mt-16 relative z-20 space-y-6 animate-in slide-in-from-bottom-8 duration-700 delay-100">
        
        {/* ONLINE DONATION CARD */}
        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl rounded-[2rem] p-6 sm:p-8 border border-white dark:border-slate-800 shadow-xl shadow-slate-200/50 dark:shadow-black/20 text-center transition-all duration-300">
          
          <div className="flex justify-center mb-6 relative">
            <div className="absolute top-0 right-1/4 bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-500/30 font-bold text-[10px] uppercase tracking-widest flex items-center gap-1 shadow-sm">
              <ShieldCheck size={12} strokeWidth={2.5} /> Secure
            </div>
            <div className="w-20 h-20 bg-gradient-to-tr from-emerald-500 to-green-600 rounded-[1.5rem] flex items-center justify-center text-white shadow-lg shadow-emerald-500/30 animate-bounce" style={{ animationDuration: '3s' }}>
              <Heart size={32} fill="currentColor" />
            </div>
          </div>

          <h3 className="text-2xl font-black text-slate-800 dark:text-white tracking-tight mb-2">Donate Online</h3>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-8 max-w-sm mx-auto">
            Support our conservation efforts securely via PayPal or GCash on the official MBCFI portal.
          </p>

          <button 
            onClick={handleOnlineDonation}
            className="w-full py-4 bg-gradient-to-r from-emerald-600 to-green-600 text-white rounded-full font-bold text-sm shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/40 hover:scale-[1.02] transition-all flex items-center justify-center gap-2"
          >
            Proceed to Payment <ExternalLink size={18} strokeWidth={2.5} />
          </button>

          {/* Payment Methods */}
          <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800/50 flex flex-col items-center">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Accepted Methods</span>
            <div className="flex flex-wrap justify-center gap-2">
              <div className="text-[10px] font-bold px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shadow-sm">GCash</div>
              <div className="text-[10px] font-bold px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shadow-sm">PayPal</div>
              <div className="text-[10px] font-bold px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shadow-sm">Metrobank</div>
              <div className="text-[10px] font-bold px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shadow-sm">BPI</div>
            </div>
          </div>
        </div>

        {/* WHY DONATE CARD */}
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl rounded-[2rem] p-6 sm:p-8 border border-white dark:border-slate-800 shadow-xl shadow-slate-200/50 dark:shadow-black/20 transition-all duration-300">
          <h2 className="text-xl font-black text-slate-800 dark:text-white mb-2 tracking-tight">Why Donate?</h2>
          <p className="text-slate-600 dark:text-slate-400 text-sm font-medium leading-relaxed mb-6">
            BioSight proudly supports the <strong className="text-emerald-600 dark:text-emerald-400">Mindoro Biodiversity Conservation Foundation Inc.</strong> Your contributions fund critical environmental preservation!
          </p>
          
          <div className="space-y-3">
            <div className="bg-emerald-50/70 dark:bg-emerald-500/5 border border-emerald-100 dark:border-emerald-500/20 rounded-2xl p-4 flex gap-4 items-center hover:bg-white dark:hover:bg-slate-800 hover:shadow-sm transition-all group">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-lg shadow-emerald-500/20 group-hover:scale-110 transition-transform duration-300 shrink-0">
                <Leaf size={20} strokeWidth={2} />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 dark:text-white text-sm">Tamaraw Conservation</h3>
                <p className="text-xs font-medium text-slate-500 mt-0.5">Protecting critically endangered endemic species.</p>
              </div>
            </div>
            
            <div className="bg-emerald-50/70 dark:bg-emerald-500/5 border border-emerald-100 dark:border-emerald-500/20 rounded-2xl p-4 flex gap-4 items-center hover:bg-white dark:hover:bg-slate-800 hover:shadow-sm transition-all group">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white flex items-center justify-center shadow-lg shadow-teal-500/20 group-hover:scale-110 transition-transform duration-300 shrink-0">
                <BookOpen size={20} strokeWidth={2} />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 dark:text-white text-sm">MBCC Research</h3>
                <p className="text-xs font-medium text-slate-500 mt-0.5">Funding research and educational community centers.</p>
              </div>
            </div>
          </div>
        </div>

        {/* MANUAL BANK TRANSFER CARD */}
        <div className="bg-slate-900 rounded-[2rem] p-6 sm:p-8 shadow-2xl relative overflow-hidden text-white">
          <div className="absolute -top-20 -right-20 w-48 h-48 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none"></div>

          <h2 className="text-lg font-black mb-2 flex items-center gap-2 tracking-tight text-emerald-400 relative z-10">
            Manual Bank Transfer
          </h2>
          <p className="text-xs font-medium text-slate-400 mb-6 relative z-10">For direct deposits, use the official banking details for MBCFI:</p>
          
          <div className="space-y-4 relative z-10">
            {/* Metrobank Account */}
            <div className="bg-slate-950/50 rounded-2xl p-5 border border-slate-800 backdrop-blur-sm">
              <span className="text-slate-500 font-bold uppercase tracking-widest text-[9px] block mb-2">Metrobank (PHP)</span> 
              <div className="mb-2">
                <span className="text-slate-400 text-[10px] block mb-0.5">Account Name:</span>
                <span className="font-bold text-sm text-emerald-400 leading-tight">Mindoro Biodiversity Conservation Foundation Inc.</span>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] block mb-0.5">Account Number:</span>
                <span className="font-mono text-lg text-white tracking-widest bg-slate-800/50 px-3 py-1 rounded-lg border border-slate-700 inline-block">500-75000-15620</span>
              </div>
            </div>

            {/* BPI PHP Account */}
            <div className="bg-slate-950/50 rounded-2xl p-5 border border-slate-800 backdrop-blur-sm">
              <span className="text-slate-500 font-bold uppercase tracking-widest text-[9px] block mb-2">BPI (PHP & USD)</span> 
              <div className="mb-2">
                <span className="text-slate-400 text-[10px] block mb-0.5">Account Name:</span>
                <span className="font-bold text-sm text-emerald-400 leading-tight">Mindoro Biodiversity Conservation Foundation Inc.</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-slate-400 text-[10px] block mb-0.5">PHP Acc. No:</span>
                  <span className="font-mono text-sm text-white tracking-widest bg-slate-800/50 px-2 py-1 rounded-lg border border-slate-700 inline-block">8841-0002-78</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] block mb-0.5">USD Acc. No:</span>
                  <span className="font-mono text-sm text-white tracking-widest bg-slate-800/50 px-2 py-1 rounded-lg border border-slate-700 inline-block">8844-0095-86</span>
                </div>
              </div>
            </div>
          </div>
          
          <div className="mt-5 text-center relative z-10">
            <p className="text-[10px] font-medium text-slate-400">
              For inquiries or to confirm your deposit, please contact <br/><span className="text-emerald-400 font-bold">info@mbcfi.org.ph</span> or call <span className="text-emerald-400 font-bold">+63 (43) 441-0359</span>.
            </p>
          </div>
        </div>
      </main>

      {/* 3. FLUID BOTTOM NAVIGATION */}
      <div className="pointer-events-none fixed bottom-0 left-0 z-50 w-full px-4 pb-5 sm:px-6">
        <nav className="pointer-events-auto mx-auto flex max-w-md items-center justify-between rounded-full border border-white/40 bg-white/90 p-2 shadow-2xl shadow-slate-900/10 backdrop-blur-xl transition-all duration-300 dark:border-slate-800/80 dark:bg-slate-900/90">
          <NavPill href="/dashboard" icon={Activity} label="Home" />
          <NavPill href="/map" icon={Map} label="Map" />
          <NavPill href="/chat" icon={MessageSquare} label="Chat" />
          <NavPill href="/profile" icon={User} label="Profile" />
        </nav>
      </div>
    </div>
  );
}

function NavPill({ href, icon: Icon, label, active }) {
  return (
    <Link href={href} className={`flex items-center gap-2 rounded-full px-4 py-3 outline-none transition-all duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] ${
      active 
        ? 'bg-gradient-to-r from-emerald-600 to-green-600 text-white shadow-md shadow-emerald-500/25'
        : 'text-slate-400 hover:bg-slate-50 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300'
    }`}>
      <Icon size={20} strokeWidth={active ? 2.5 : 2} className={active ? "animate-in zoom-in duration-300" : ""} />
      {active && <span className="text-sm font-bold tracking-wide animate-in fade-in slide-in-from-left-2 duration-300">{label}</span>}
    </Link>
  );
}