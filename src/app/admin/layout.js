'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import {
  LayoutDashboard, Users, Fish, FileText, Settings, LogOut, ShieldCheck, ShieldAlert,
  BrainCircuit, Menu, X, Leaf, BarChart3, GraduationCap, ChevronRight, Sparkles, CalendarDays,
} from 'lucide-react';

const MENU = [
  {
    section: 'Overview',
    items: [
      { name: 'Dashboard', icon: LayoutDashboard, path: '/admin' },
      { name: 'Learning Analytics', icon: BarChart3, path: '/admin/progress' },
    ],
  },
  {
    section: 'People',
    items: [
      { name: 'User Management', icon: Users, path: '/admin/users' },
    ],
  },
  {
    section: 'Ecosystem',
    items: [
      { name: 'Data Verification', icon: ShieldCheck, path: '/admin/verification' },
      { name: 'Scan Database', icon: Fish, path: '/admin/species' },
      { name: 'AI Intelligence', icon: BrainCircuit, path: '/admin/intelligence' },
      { name: 'Events', icon: CalendarDays, path: '/admin/events' },
    ],
  },
  {
    section: 'Moderation',
    items: [
      { name: 'Content Manager', icon: FileText, path: '/admin/content' },
      { name: 'Reported Content', icon: ShieldAlert, path: '/admin/reports' },
    ],
  },
  {
    section: 'System',
    items: [{ name: 'Settings', icon: Settings, path: '/admin/settings' }],
  },
];

const ALL_ITEMS = MENU.flatMap((group) => group.items);

export default function AdminLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminName, setAdminName] = useState('Administrator');
  const [supabase] = useState(() =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    )
  );

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    const loadAdmin = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setAdminEmail(user.email || '');
        setAdminName(user.user_metadata?.full_name || 'Administrator');
      }
    };
    loadAdmin();
  }, [supabase]);

  if (pathname === '/admin/login') {
    return <main className="min-h-screen w-full bg-slate-950">{children}</main>;
  }

  const handleLogout = async () => {
    if (isLoggingOut) return;

    setIsLoggingOut(true);
    try {
      // Supabase can occasionally hang while signing out in some WebViews.
      // We still want the admin to be returned to the login screen so they
      // are not trapped on a protected page with a broken session.
      await Promise.race([
        supabase.auth.signOut(),
        new Promise((resolve) => setTimeout(resolve, 3500)),
      ]);
    } catch (error) {
      console.warn('Admin logout did not complete cleanly:', error);
    } finally {
      router.refresh();
      router.replace('/admin/login', { scroll: false });
      window.setTimeout(() => router.refresh(), 300);
      window.setTimeout(() => {
        if (window.location.pathname !== '/admin/login') {
          window.location.assign('/admin/login');
        }
      }, 1200);
    }
  };

  const isActive = (path) =>
    path === '/admin' ? pathname === '/admin' : pathname === path || pathname.startsWith(`${path}/`);

  const current = [...ALL_ITEMS].sort((a, b) => b.path.length - a.path.length).find((item) => isActive(item.path));
  const currentTitle = current?.name || 'Admin Panel';
  const initials = (adminName || adminEmail || 'A').trim().charAt(0).toUpperCase();

  const sidebar = (
    <div className="flex h-full flex-col bg-gradient-to-b from-emerald-950 via-emerald-950 to-green-950 text-white">
      {/* Brand */}
      <div className="relative overflow-hidden border-b border-white/10 px-5 py-6">
        <div className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full bg-emerald-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-0 h-32 w-32 rounded-full bg-lime-300/10 blur-3xl" />
        <Link href="/admin" className="relative flex items-center gap-3">
          <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-lime-400 text-emerald-950 shadow-lg shadow-emerald-500/30">
            <Leaf size={23} strokeWidth={2.6} />
            <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-emerald-950 bg-lime-300" />
          </div>
          <div>
            <h1 className="text-lg font-black leading-none tracking-tight">BioSight</h1>
            <span className="text-[10px] font-bold uppercase tracking-[0.28em] text-emerald-300/90">
              Admin Console
            </span>
          </div>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
        {MENU.map((group) => (
          <div key={group.section}>
            <p className="mb-2 px-3 text-[9px] font-black uppercase tracking-[0.22em] text-emerald-200/40">
              {group.section}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const active = isActive(item.path);
                const Icon = item.icon;
                return (
                  <Link key={item.path} href={item.path} className="block">
                    <div
                      className={`group relative flex items-center gap-3 overflow-hidden rounded-2xl px-3 py-2.5 transition-all duration-200 ${
                        active
                          ? 'bg-white/10 text-white shadow-inner ring-1 ring-white/15'
                          : 'text-emerald-100/60 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      {active && (
                        <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-lime-300" />
                      )}
                      <Icon
                        size={18}
                        className={`shrink-0 transition-transform duration-300 ${
                          active ? 'text-lime-300' : 'text-emerald-200/50 group-hover:scale-110 group-hover:text-lime-200'
                        }`}
                      />
                      <span className="flex-1 text-[13px] font-bold">{item.name}</span>
                      <ChevronRight
                        size={14}
                        className={`transition-all duration-300 ${
                          active ? 'text-lime-300/80' : '-translate-x-1 text-transparent group-hover:translate-x-0 group-hover:text-emerald-200/40'
                        }`}
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Status + account */}
      <div className="border-t border-white/10 p-3">
        <div className="mb-3 flex items-center gap-2 rounded-2xl bg-white/5 px-3 py-2.5 ring-1 ring-white/10">
          <Sparkles size={14} className="text-lime-300" />
          <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-100/70">
            BioSight Cloud • Online
          </span>
          <span className="ml-auto h-2 w-2 animate-pulse rounded-full bg-lime-300" />
        </div>

        <div className="flex items-center gap-3 rounded-2xl px-2 py-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-lime-300 to-emerald-500 text-sm font-black text-emerald-950">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-white">{adminName}</p>
            <p className="truncate text-[10px] text-emerald-200/50">{adminEmail || 'Signed in'}</p>
          </div>
          <button
            onClick={handleLogout}
            disabled={isLoggingOut}
            title="Sign out"
            className="rounded-xl p-2 text-emerald-200/60 transition hover:bg-rose-500/15 hover:text-rose-300 disabled:cursor-wait disabled:opacity-50"
          >
            <LogOut size={16} className={isLoggingOut ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-stone-100 via-emerald-50/60 to-lime-50/50 font-sans text-slate-800">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 shadow-2xl shadow-emerald-950/20 lg:block">
        {sidebar}
      </aside>

      {/* Mobile drawer */}
      <div
        className={`fixed inset-0 z-50 lg:hidden ${drawerOpen ? '' : 'pointer-events-none'}`}
        aria-hidden={!drawerOpen}
      >
        <div
          className={`absolute inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity duration-300 ${
            drawerOpen ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={() => setDrawerOpen(false)}
        />
        <div
          className={`absolute inset-y-0 left-0 w-[19rem] max-w-[85vw] shadow-2xl transition-transform duration-300 ${
            drawerOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <button
            onClick={() => setDrawerOpen(false)}
            className="absolute right-3 top-4 z-10 rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
          {sidebar}
        </div>
      </div>

      {/* Main column */}
      <div className="lg:pl-72">
        {/* Top bar */}
        <header className="sticky top-0 z-30 border-b border-white/60 bg-white/75 backdrop-blur-xl">
          <div className="flex items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <button
              onClick={() => setDrawerOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-emerald-200 hover:text-emerald-600 lg:hidden"
              aria-label="Open menu"
            >
              <Menu size={19} />
            </button>

            <div className="min-w-0 flex-1">
              <p className="text-[9px] font-black uppercase tracking-[0.22em] text-emerald-600">
                BioSight Admin
              </p>
              <h2 className="truncate text-base font-black tracking-tight text-slate-900 sm:text-lg">
                {currentTitle}
              </h2>
            </div>

            <div className="hidden items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 sm:flex">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-700">
                System live
              </span>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-green-600 text-sm font-black text-white shadow-md shadow-emerald-500/25">
              {initials}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="relative min-h-[60vh] overflow-hidden px-4 pb-16 pt-5 sm:px-6 lg:px-8 lg:pt-7">
          <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-emerald-300/10 blur-3xl" />
          <div className="pointer-events-none absolute -right-20 top-1/3 h-80 w-80 rounded-full bg-lime-300/10 blur-3xl" />
          <div className="relative mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
