'use client';

import React from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-stone-50 dark:bg-slate-950 pb-20 transition-colors duration-500 font-sans text-slate-800 dark:text-white relative overflow-x-hidden selection:bg-emerald-500/30">
      
      <div className="fixed top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-emerald-400/10 dark:bg-emerald-500/5 blur-[120px] pointer-events-none z-0"></div>

      <header className="sticky top-0 z-40 px-6 py-4 flex items-center gap-4 bg-white/70 dark:bg-slate-950/70 backdrop-blur-xl border-b border-white/20 dark:border-slate-800/50">
        <button 
          onClick={() => window.history.back()} 
          className="w-10 h-10 bg-white/50 dark:bg-slate-800/50 rounded-full flex items-center justify-center border border-slate-200 dark:border-slate-700 shadow-sm hover:scale-105 transition-all text-slate-600 dark:text-slate-300 shrink-0"
        >
          <ArrowLeft size={20} strokeWidth={2.5} />
        </button>
        <h1 className="text-xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-green-600">
          Privacy Policy
        </h1>
      </header>

      <main className="max-w-2xl mx-auto px-6 pt-8 relative z-10 space-y-8">
        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200 dark:border-slate-800 rounded-[2.5rem] p-8 sm:p-10 shadow-xl">
          
          <div className="w-16 h-16 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-2xl flex items-center justify-center mb-6 border border-emerald-100 dark:border-emerald-800/50">
            <ShieldCheck size={32} strokeWidth={2} />
          </div>

          <h2 className="text-3xl font-black mb-2">BioSight Privacy Policy</h2>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-8">Effective Date: September 2026</p>

          <div className="space-y-6 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            <section>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">1. Introduction</h3>
              <p>Welcome to BioSight. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our mobile application and web platform. We are committed to protecting your personal information and your right to privacy.</p>
            </section>

            <section>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">2. Information We Collect</h3>
              <ul className="list-disc pl-5 space-y-2">
                <li><strong>Personal Data:</strong> We collect your full name and email address when you register for an account (Student or Educator) to provide secure login authentication.</li>
                <li><strong>Social Sign-In:</strong> If you create an account with Google or Facebook, those providers share your name, email address, and profile photo with us. The photo is used as your BioSight profile picture unless you change it.</li>
                <li><strong>Camera and Photos:</strong> BioSight requires access to your device&apos;s camera and photo gallery to capture and upload images of wildlife and plants for AI identification.</li>
                <li><strong>Location Data (GPS):</strong> With your explicit permission, we collect precise geolocation data when you log a species sighting. This is used strictly for mapping ecological discoveries on the Conservation Map.</li>
              </ul>
            </section>

            <section>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">3. How We Use Your Data</h3>
              <p>The information we collect is used to:</p>
              <ul className="list-disc pl-5 space-y-2 mt-2">
                <li>Create and manage your user profile and class enrollments.</li>
                <li>Process images through artificial intelligence (Google Gemini) to identify species and return educational data.</li>
                <li>Plot verified wildlife sightings on our global conservation map.</li>
                <li>Provide educators with progress reports on their students&apos; learning modules and scanning activities.</li>
              </ul>
            </section>

            <section>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">4. Data Sharing and Security</h3>
              <p>Your authentication data and wildlife logs are stored securely using Supabase. Uploaded images are transmitted securely to our AI providers strictly for identification purposes. We do not sell your personal data to third parties. Verified sightings (including your display name and scan location) may be visible to other BioSight users on the Community Feed and Map.</p>
            </section>

            <section>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">5. Offline Storage</h3>
              <p>If you use the app without an internet connection, BioSight will temporarily store captured images and pending logs locally on your device&apos;s internal storage (Offline Vault). This data is transmitted to our secure servers once an internet connection is re-established.</p>
            </section>

            <section className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-2xl border border-slate-100 dark:border-slate-700/50 mt-8">
              <h3 className="text-md font-bold text-slate-900 dark:text-white mb-2">Contact Us</h3>
              <p className="text-xs">If you have questions or comments about this Privacy Policy, please contact the Lead Developer:</p>
              <p className="text-sm font-bold text-emerald-600 mt-2">Aaron Herrera Mendoza</p>
              <p className="text-xs">Mindoro State University (Capstone Project)</p>
              <p className="text-xs font-mono mt-1">support@biosight.local</p>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}