'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  BookMarked,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  Clock,
  DownloadCloud,
  GraduationCap,
  ScanLine,
  Sparkles,
  Trash2,
  WifiOff,
} from 'lucide-react';
import {
  getDownloadedLessons,
  markOfflineLessonOpened,
  removeDownloadedLesson,
} from '../../utils/offlineLessons';
import OfflineLessonReader from '../../components/OfflineLessonReader';

function formatSavedDate(value) {
  if (!value) return 'Saved offline';
  try {
    return new Intl.DateTimeFormat('en', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(value));
  } catch {
    return 'Saved offline';
  }
}

export default function DownloadsPage() {
  const router = useRouter();
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(true);
  const [activeLesson, setActiveLesson] = useState(null);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;

    const updateOnlineState = () => setIsOnline(navigator.onLine);
    updateOnlineState();

    const loadDownloads = async () => {
      try {
        const items = await getDownloadedLessons();
        if (!active) return;
        setLessons(items);
        setLoadError('');
      } catch (error) {
        console.error('Offline library read failed:', error);
        if (active) {
          setLoadError(
            'We could not open the offline library on this device. Please reload and try again.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDownloads();
    window.addEventListener('online', updateOnlineState);
    window.addEventListener('offline', updateOnlineState);

    return () => {
      active = false;
      window.removeEventListener('online', updateOnlineState);
      window.removeEventListener('offline', updateOnlineState);
    };
  }, []);

  const openLesson = (lesson) => {
    setActiveLesson(lesson);
    markOfflineLessonOpened(lesson)
      .then((updated) => {
        if (!updated) return;
        setLessons((previous) =>
          previous.map((item) =>
            item.storage_key === updated.storage_key ? updated : item
          )
        );
      })
      .catch(() => {});
  };

  const removeLesson = async (lesson) => {
    await removeDownloadedLesson(lesson);
    setLessons((previous) =>
      previous.filter((item) => item.storage_key !== lesson.storage_key)
    );
    setActiveLesson((previous) =>
      previous?.storage_key === lesson.storage_key ? null : previous
    );
  };

  const handleRemoveFromList = async (lesson) => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm(
        'Remove this module from the device? You can download it again when you are online.'
      )
    ) {
      return;
    }

    try {
      await removeLesson(lesson);
    } catch (error) {
      console.error('Offline module removal failed:', error);
    }
  };

  if (activeLesson) {
    return (
      <OfflineLessonReader
        lesson={activeLesson}
        onClose={() => setActiveLesson(null)}
        onRemove={removeLesson}
        onProgress={(updated) =>
          setLessons((previous) =>
            previous.map((item) =>
              item.storage_key === updated.storage_key ? updated : item
            )
          )
        }
      />
    );
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-stone-50 pb-24 font-sans text-slate-800 selection:bg-emerald-500/30 transition-colors duration-500 dark:bg-slate-950 dark:text-white">
      <div className="pointer-events-none fixed left-[-10%] top-[10%] h-[45%] w-[55%] rounded-full bg-emerald-400/10 blur-[120px] dark:bg-emerald-500/5" />
      <div className="pointer-events-none fixed bottom-[15%] right-[-10%] h-[40%] w-[50%] rounded-full bg-green-500/10 blur-[120px] dark:bg-lime-500/5" />

      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-white/30 bg-white/70 px-5 py-4 backdrop-blur-xl transition-colors duration-500 dark:border-slate-800/50 dark:bg-slate-950/70 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Go back"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white/60 text-slate-600 shadow-sm transition-all hover:scale-105 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300"
          >
            <ArrowLeft size={20} strokeWidth={2.5} />
          </button>
          <div>
            <p className="text-[9px] font-black uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-400">
              BioSight Offline
            </p>
            <h1 className="text-lg font-black tracking-tight text-slate-800 dark:text-white">
              My Downloads
            </h1>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[9px] font-black uppercase tracking-wider ${
            isOnline
              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'
              : 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
          }`}
        >
          {isOnline ? (
            <CheckCircle2 size={12} />
          ) : (
            <WifiOff size={12} />
          )}
          {isOnline ? 'Online' : 'Offline'}
        </span>
      </header>

      <main className="relative z-10 mx-auto max-w-2xl space-y-6 px-5 pt-6 sm:px-6">
        <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-emerald-950 via-emerald-800 to-green-600 p-6 text-white shadow-xl shadow-emerald-900/20">
          <div className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full bg-lime-300/20 blur-3xl" />
          <div className="relative z-10 flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/15 backdrop-blur-md">
              <DownloadCloud size={26} strokeWidth={2.5} />
            </div>
            <div>
              <p className="text-[9px] font-black uppercase tracking-[0.18em] text-emerald-200/80">
                Field courses, no signal needed
              </p>
              <h2 className="mt-1 text-2xl font-black tracking-tight">
                {lessons.length > 0
                  ? `${lessons.length} module${lessons.length === 1 ? '' : 's'} ready offline`
                  : 'Your offline library'}
              </h2>
              <p className="mt-1.5 max-w-md text-sm font-medium leading-relaxed text-emerald-50/90">
                Download a species field course once, then read every section and
                take its quiz without internet — even in the deepest part of the
                forest.
              </p>
            </div>
          </div>
        </section>

        {loadError && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-[12px] font-semibold text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
            {loadError}
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="mb-4 h-14 w-14 animate-spin rounded-full border-4 border-emerald-500/20 border-t-emerald-500" />
            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-400">
              Opening your offline library
            </p>
          </div>
        ) : lessons.length === 0 ? (
          <div className="rounded-[2rem] border border-white/80 bg-white/80 p-8 text-center shadow-sm backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
              <BookMarked size={30} strokeWidth={2} />
            </div>
            <h3 className="mt-4 text-xl font-black tracking-tight text-slate-800 dark:text-white">
              No downloads yet
            </h3>
            <p className="mx-auto mt-2 max-w-sm text-sm font-medium leading-relaxed text-slate-500 dark:text-slate-400">
              Open a BioBot field course from the scanner or the Academy, then tap{' '}
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                Download for offline
              </span>
              . It will appear here for reading without internet.
            </p>
            <div className="mx-auto mt-6 flex max-w-xs flex-col gap-2">
              <Link
                href="/education"
                className="flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/20 transition-all hover:scale-[1.02]"
              >
                <GraduationCap size={17} /> Browse Species field courses
              </Link>
              <Link
                href="/scanner"
                className="flex items-center justify-center gap-2 rounded-full border border-emerald-200 bg-white px-5 py-3.5 text-sm font-bold text-emerald-700 transition-all hover:bg-emerald-50 dark:border-emerald-500/20 dark:bg-slate-900 dark:text-emerald-300"
              >
                <ScanLine size={17} /> Scan a species
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3 px-2">
              <div>
                <p className="text-[9px] font-black uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
                  Saved on this device
                </p>
                <h3 className="flex items-center gap-2 text-base font-black tracking-tight text-slate-800 dark:text-white">
                  <BookOpen size={17} className="text-emerald-500" strokeWidth={2.5} />
                  Offline field courses
                </h3>
              </div>
              <span className="shrink-0 rounded-full border border-emerald-100 bg-white/80 px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-emerald-600 dark:border-emerald-500/20 dark:bg-slate-900/80 dark:text-emerald-300">
                {lessons.length} saved
              </span>
            </div>

            {lessons.map((lesson) => (
              <div
                key={lesson.storage_key}
                className="group rounded-[1.75rem] border border-white bg-white/90 p-4 shadow-sm backdrop-blur-md transition-all duration-300 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-500/10 dark:border-slate-800 dark:bg-slate-900/80 dark:hover:border-emerald-500/30"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
                    <BrainCircuit size={21} strokeWidth={2.5} />
                  </div>
                  <button
                    type="button"
                    onClick={() => openLesson(lesson)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="truncate text-sm font-black tracking-tight text-slate-800 dark:text-white">
                          {lesson.common_name}
                        </h4>
                        <p className="truncate text-[10px] font-medium italic text-slate-400">
                          {lesson.scientific_name ||
                            'BioSight species field course'}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-1 text-[8px] font-black uppercase tracking-wider text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                        Offline
                      </span>
                    </div>

                    <p className="mt-2 line-clamp-2 text-[11px] font-medium leading-relaxed text-slate-500 dark:text-slate-400">
                      {lesson.lesson_title ||
                        `Discover the world of ${lesson.common_name}.`}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-2 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Clock size={10} /> {lesson.reading_minutes || 8} min
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Sparkles size={10} /> {lesson.quiz?.length || 0} quiz
                        questions
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 size={10} /> Saved{' '}
                        {formatSavedDate(
                          lesson.first_downloaded_at || lesson.downloaded_at
                        )}
                      </span>
                    </div>
                  </button>
                </div>

                <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => openLesson(lesson)}
                    className="flex flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 px-4 py-2.5 text-[11px] font-black text-white shadow-sm shadow-emerald-500/20 transition-all hover:scale-[1.01]"
                  >
                    <BookOpen size={14} /> Read offline
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveFromList(lesson)}
                    aria-label={`Remove ${lesson.common_name} download`}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-rose-100 bg-rose-50 text-rose-500 transition-colors hover:bg-rose-100 dark:border-rose-500/20 dark:bg-rose-500/10"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {!isOnline && (
          <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-[11px] font-semibold leading-relaxed text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300">
            <WifiOff size={15} className="mt-0.5 shrink-0" />
            You are offline. Downloaded modules still open and quiz scores save on
            this device.
          </div>
        )}
      </main>
    </div>
  );
}
