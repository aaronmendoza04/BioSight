'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Copy,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Plus,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import useRealtimeRefresh from '../../hooks/useRealtimeRefresh';

export default function EducatorDashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newClassName, setNewClassName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [copiedCode, setCopiedCode] = useState('');

  const [supabase] = useState(() =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    )
  );

  useEffect(() => {
    fetchEducatorData();
  }, []);

  const fetchEducatorData = async (showLoader = true) => {
    if (showLoader) setLoading(true);
    const {
      data: { user: currentUser },
    } = await supabase.auth.getUser();

    if (!currentUser) {
      router.push('/educator/login');
      return;
    }

    setUser(currentUser);

    const { data: classData, error } = await supabase
      .from('classes')
      .select(`
        *,
        class_enrollments(count)
      `)
      .eq('educator_id', currentUser.id)
      .order('created_at', { ascending: false });

    if (!error && classData) {
      setClasses(classData);
    }
    if (showLoader) setLoading(false);
  };

  useRealtimeRefresh({
    supabase,
    channelName: 'educator-dashboard-live',
    tables: ['classes', 'class_enrollments'],
    onChange: () => fetchEducatorData(false),
  });

  const stats = useMemo(() => {
    const totalStudents = classes.reduce(
      (total, classroom) =>
        total + (classroom.class_enrollments?.[0]?.count || 0),
      0
    );

    return {
      classrooms: classes.length,
      students: totalStudents,
      chats: classes.length,
    };
  }, [classes]);

  const teacherName =
    user?.user_metadata?.full_name?.split(' ')[0] ||
    user?.email?.split('@')[0] ||
    'Teacher';

  const generateClassCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 6; i += 1) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  const handleCreateClass = async (event) => {
    event.preventDefault();
    if (!newClassName.trim()) return;

    setIsCreating(true);
    const code = generateClassCode();

    const { data, error } = await supabase
      .from('classes')
      .insert({
        name: newClassName.trim(),
        code,
        educator_id: user.id,
      })
      .select()
      .single();

    if (!error && data) {
      setClasses([
        { ...data, class_enrollments: [{ count: 0 }] },
        ...classes,
      ]);
      setIsCreateModalOpen(false);
      setNewClassName('');
    } else {
      alert('Failed to create class. Please try again.');
    }

    setIsCreating(false);
  };

  const copyToClipboard = async (event, code) => {
    event.preventDefault();
    event.stopPropagation();

    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(''), 2000);
    } catch {
      setCopiedCode('');
    }
  };

  const handleDeleteClass = async (event, classId, className) => {
    event.preventDefault();
    event.stopPropagation();

    if (
      confirm(
        `Are you sure you want to delete "${className}"? This removes all students and the class group chat.`
      )
    ) {
      const { error } = await supabase
        .from('classes')
        .delete()
        .eq('id', classId);

      if (!error) {
        setClasses((previous) =>
          previous.filter((classroom) => classroom.id !== classId)
        );
      }
    }
  };

  const handleLogout = async () => {
    if (confirm('Are you sure you want to log out of the Educator Portal?')) {
      await supabase.auth.signOut();
      router.push('/educator/login');
    }
  };

  if (loading) {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-stone-50 transition-colors duration-500 dark:bg-slate-950">
        <div className="pointer-events-none absolute left-[-15%] top-[10%] h-[45%] w-[60%] rounded-full bg-emerald-400/15 blur-[120px]" />
        <div className="pointer-events-none absolute bottom-[5%] right-[-15%] h-[40%] w-[60%] rounded-full bg-green-500/10 blur-[120px]" />
        <div className="relative z-10 flex h-20 w-20 items-center justify-center rounded-[1.75rem] border border-emerald-200 bg-white text-emerald-600 shadow-xl shadow-emerald-500/10 dark:border-emerald-500/20 dark:bg-slate-900 dark:text-emerald-400">
          <GraduationCap size={34} className="animate-pulse" strokeWidth={2} />
        </div>
        <p className="relative z-10 mt-5 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">
          BioSight Educator
        </p>
        <p className="relative z-10 mt-2 text-sm font-medium text-slate-500 dark:text-slate-400">
          Opening your classroom command center...
        </p>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-stone-50 pb-20 font-sans text-slate-800 selection:bg-emerald-500/30 transition-colors duration-500 dark:bg-slate-950 dark:text-white">
      <div className="pointer-events-none fixed left-[-10%] top-[10%] h-[50%] w-[50%] rounded-full bg-emerald-400/10 blur-[120px] dark:bg-emerald-500/5" />
      <div className="pointer-events-none fixed bottom-[15%] right-[-10%] h-[45%] w-[55%] rounded-full bg-green-500/10 blur-[120px] dark:bg-lime-500/5" />

      <header className="sticky top-0 z-40 border-b border-white/50 bg-white/70 backdrop-blur-xl transition-colors duration-500 dark:border-slate-800/60 dark:bg-slate-950/70">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-emerald-200 bg-white/80 text-emerald-700 shadow-sm transition-all hover:scale-105 hover:bg-emerald-50 dark:border-emerald-500/20 dark:bg-slate-900/80 dark:text-emerald-300"
            >
              <ArrowLeft size={19} strokeWidth={2.5} />
            </Link>
            <div className="flex min-w-0 items-center gap-3">
              <div className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-green-600 text-white shadow-md shadow-emerald-500/20 sm:flex">
                <GraduationCap size={21} strokeWidth={2.2} />
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-lg font-black tracking-tight text-slate-800 dark:text-white">
                  BioSight <span className="text-emerald-600 dark:text-emerald-400">Educator</span>
                </h1>
                <p className="text-[9px] font-black uppercase tracking-[0.16em] text-slate-400">
                  Classroom command center
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[9px] font-black uppercase tracking-wider text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300 sm:inline-flex">
              <Sparkles size={11} /> Teacher portal
            </span>
            <button
              onClick={handleLogout}
              title="Log Out"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-rose-100 bg-rose-50 text-rose-500 shadow-sm transition-all hover:scale-105 hover:bg-rose-100 dark:border-rose-500/20 dark:bg-rose-500/10 dark:hover:bg-rose-500/20"
            >
              <LogOut size={18} strokeWidth={2.5} />
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-5xl space-y-6 px-4 pt-6 animate-in fade-in duration-700 sm:px-6">
        <section className="relative overflow-hidden rounded-[2.25rem] bg-gradient-to-br from-emerald-950 via-emerald-800 to-green-600 p-6 text-white shadow-xl shadow-emerald-900/20 sm:p-8">
          <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-lime-300/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-emerald-300/15 blur-3xl" />
          <div className="absolute -bottom-7 right-4 opacity-10 sm:right-10">
            <LayoutDashboard size={150} strokeWidth={1} />
          </div>

          <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[9px] font-black uppercase tracking-[0.16em] text-emerald-50 backdrop-blur-md">
                <Sparkles size={11} /> Welcome back
              </span>
              <h2 className="mt-4 text-3xl font-black leading-[1.05] tracking-tight sm:text-4xl">
                Hello, {teacherName}.
              </h2>
              <p className="mt-3 max-w-md text-sm font-medium leading-relaxed text-emerald-100/90">
                Your classes, learners, curriculum, and live group chats are all in
                one place. Start a classroom and every enrolled student joins its
                chat automatically.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-bold text-emerald-50 backdrop-blur-sm">
                  <Users size={12} /> Class rosters
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-bold text-emerald-50 backdrop-blur-sm">
                  <MessageCircle size={12} /> Auto class chat
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-bold text-emerald-50 backdrop-blur-sm">
                  <BookOpen size={12} /> BioBot curriculum
                </span>
              </div>
            </div>

            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="flex w-full shrink-0 items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-black text-emerald-800 shadow-lg shadow-emerald-950/20 transition-all hover:scale-[1.02] hover:bg-emerald-50 sm:w-auto"
            >
              <Plus size={18} strokeWidth={2.5} /> Create Classroom
            </button>
          </div>
        </section>

        <section className="grid grid-cols-3 gap-3 sm:gap-4">
          <div className="rounded-[1.75rem] border border-white/80 bg-white/90 p-4 text-center shadow-sm backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80 sm:p-5">
            <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
              <LayoutDashboard size={17} />
            </div>
            <p className="mt-2 text-2xl font-black tracking-tight text-slate-800 dark:text-white">
              {stats.classrooms}
            </p>
            <p className="text-[8px] font-black uppercase tracking-wider text-slate-400 sm:text-[9px]">
              Classrooms
            </p>
          </div>
          <div className="rounded-[1.75rem] border border-white/80 bg-white/90 p-4 text-center shadow-sm backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80 sm:p-5">
            <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400">
              <Users size={17} />
            </div>
            <p className="mt-2 text-2xl font-black tracking-tight text-slate-800 dark:text-white">
              {stats.students}
            </p>
            <p className="text-[8px] font-black uppercase tracking-wider text-slate-400 sm:text-[9px]">
              Students
            </p>
          </div>
          <div className="rounded-[1.75rem] border border-white/80 bg-white/90 p-4 text-center shadow-sm backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80 sm:p-5">
            <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
              <MessageCircle size={17} />
            </div>
            <p className="mt-2 text-2xl font-black tracking-tight text-slate-800 dark:text-white">
              {stats.chats}
            </p>
            <p className="text-[8px] font-black uppercase tracking-wider text-slate-400 sm:text-[9px]">
              Group chats
            </p>
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-end justify-between gap-3 px-1">
            <div>
              <p className="text-[9px] font-black uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
                Your teaching spaces
              </p>
              <h2 className="flex items-center gap-2 text-xl font-black tracking-tight text-slate-800 dark:text-white">
                <LayoutDashboard size={20} className="text-emerald-500" /> My Classrooms
              </h2>
            </div>
            {classes.length > 0 && (
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-white px-3.5 py-2 text-[10px] font-black uppercase tracking-wider text-emerald-700 transition hover:bg-emerald-50 dark:border-emerald-500/20 dark:bg-slate-900 dark:text-emerald-300 sm:flex"
              >
                <Plus size={13} /> New class
              </button>
            )}
          </div>

          {classes.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {classes.map((classroom) => {
                const studentCount =
                  classroom.class_enrollments?.[0]?.count || 0;

                return (
                  <Link
                    key={classroom.id}
                    href={`/educator/class?id=${classroom.id}`}
                    className="group relative block overflow-hidden rounded-[2rem] border border-white/80 bg-white/90 p-5 shadow-lg shadow-slate-200/40 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-xl hover:shadow-emerald-500/10 dark:border-slate-800 dark:bg-slate-900/85 dark:shadow-black/20 dark:hover:border-emerald-500/30"
                  >
                    <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-emerald-400/10 blur-2xl transition group-hover:bg-emerald-400/20" />
                    <div className="relative z-10">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 text-lg font-black text-white shadow-md shadow-emerald-500/20">
                            {classroom.name?.charAt(0)?.toUpperCase() || 'C'}
                          </div>
                          <div className="min-w-0">
                            <p className="text-[8px] font-black uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
                              Classroom
                            </p>
                            <h3 className="truncate text-lg font-black leading-tight tracking-tight text-slate-800 transition-colors group-hover:text-emerald-700 dark:text-white dark:group-hover:text-emerald-300">
                              {classroom.name}
                            </h3>
                          </div>
                        </div>

                        <button
                          onClick={(event) =>
                            handleDeleteClass(event, classroom.id, classroom.name)
                          }
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-500 opacity-0 transition-all hover:scale-110 hover:bg-rose-100 group-hover:opacity-100 dark:bg-rose-500/10"
                          title="Delete Classroom"
                        >
                          <Trash2 size={14} strokeWidth={2.5} />
                        </button>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <button
                          onClick={(event) =>
                            copyToClipboard(event, classroom.code)
                          }
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-black tracking-[0.14em] transition-all hover:scale-105 ${
                            copiedCode === classroom.code
                              ? 'border-emerald-600 bg-emerald-600 text-white shadow-md'
                              : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-emerald-300 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                          title="Copy class code"
                        >
                          {classroom.code}
                          {copiedCode === classroom.code ? (
                            <CheckCircle2 size={13} />
                          ) : (
                            <Copy size={13} />
                          )}
                        </button>
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1.5 text-[9px] font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                          <MessageCircle size={11} /> Chat ready
                        </span>
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                        <div className="flex items-center gap-4 text-[10px] font-bold text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1.5">
                            <Users size={14} className="text-emerald-500" />
                            {studentCount} student{studentCount === 1 ? '' : 's'}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <MessageCircle size={14} className="text-amber-500" />
                            Group chat
                          </span>
                        </div>
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 transition-all group-hover:bg-emerald-600 group-hover:text-white dark:bg-emerald-500/10 dark:text-emerald-300">
                          <ChevronRight size={15} strokeWidth={2.5} />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="relative overflow-hidden rounded-[2.25rem] border border-white/80 bg-white/90 p-8 text-center shadow-lg shadow-slate-200/40 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-black/20 sm:p-12">
              <div className="pointer-events-none absolute left-1/2 top-0 h-40 w-40 -translate-x-1/2 rounded-full bg-emerald-300/20 blur-3xl" />
              <div className="relative z-10 mx-auto flex h-20 w-20 items-center justify-center rounded-[1.75rem] border border-emerald-100 bg-emerald-50 text-emerald-500 dark:border-emerald-500/20 dark:bg-emerald-500/10">
                <BookOpen size={34} strokeWidth={2} />
              </div>
              <h3 className="relative z-10 mt-5 text-xl font-black tracking-tight text-slate-800 dark:text-white">
                Your first classroom is waiting
              </h3>
              <p className="relative z-10 mx-auto mt-2 max-w-sm text-sm font-medium leading-relaxed text-slate-500 dark:text-slate-400">
                Create a class to generate a join code, add students, share
                lessons, and open a private group chat for everyone.
              </p>
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="relative z-10 mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/20 transition-all hover:scale-[1.02]"
              >
                <Plus size={17} /> Create First Class
              </button>
            </div>
          )}
        </section>
      </main>

      {isCreateModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-900/50 p-4 backdrop-blur-sm animate-in fade-in duration-300 sm:items-center sm:p-0">
          <div className="relative w-full max-w-sm rounded-[2.25rem] border border-white/20 bg-white p-6 shadow-2xl animate-in slide-in-from-bottom-10 duration-300 dark:border-slate-800 dark:bg-slate-900 sm:zoom-in-95">
            <button
              onClick={() => {
                setIsCreateModalOpen(false);
                setNewClassName('');
              }}
              aria-label="Close"
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
            >
              ✕
            </button>

            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-100 bg-emerald-50 text-emerald-600 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400">
              <Sparkles size={24} />
            </div>

            <h3 className="mt-4 text-xl font-black tracking-tight text-slate-800 dark:text-white">
              Create Classroom
            </h3>
            <p className="mt-1 text-sm font-medium leading-relaxed text-slate-500 dark:text-slate-400">
              Give your class a name. A unique join code and a private group chat
              are generated automatically.
            </p>

            <form onSubmit={handleCreateClass} className="mt-6 space-y-4">
              <input
                type="text"
                value={newClassName}
                onChange={(event) => setNewClassName(event.target.value)}
                placeholder="e.g. Intro to Biology 101"
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm font-bold text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                required
                maxLength={50}
              />

              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-3 text-[10px] font-semibold leading-relaxed text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
                <MessageCircle size={12} className="mr-1 inline" />
                Students who join with this code are added to the class group chat
                automatically.
              </div>

              <button
                type="submit"
                disabled={isCreating || !newClassName.trim()}
                className="w-full rounded-full bg-gradient-to-r from-emerald-600 to-green-600 py-4 text-sm font-bold text-white shadow-md shadow-emerald-500/20 transition-all hover:scale-[1.02] disabled:scale-100 disabled:opacity-50"
              >
                {isCreating ? 'Generating Code...' : 'Create & Generate Code'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
