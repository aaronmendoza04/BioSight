'use client';

import { useEffect, useMemo, useRef, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { createAppSupabaseClient } from '../../utils/supabaseClient';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookMarked,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  GraduationCap,
  Heart,
  Leaf,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  Trophy,
  WifiOff,
  XCircle,
} from 'lucide-react';
import {
  getOrCreateSpeciesLesson,
  getSpeciesMetadata,
  normalizeStoredQuiz,
  scoreSpeciesQuiz,
  SPECIES_PASS_SCORE,
} from '../../utils/speciesLesson';
import {
  getDownloadedLesson,
  removeDownloadedLesson,
  saveDownloadedLesson,
  saveOfflineQuizResult,
} from '../../utils/offlineLessons';

function normalizeSavedAnswers(value) {
  if (!value) return {};
  let parsed = value;

  if (typeof parsed === 'string') {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      return {};
    }
  }

  if (Array.isArray(parsed)) {
    return parsed.reduce((answers, answer, index) => {
      if (answer !== null && answer !== undefined && answer !== '') {
        answers[index] = answer;
      }
      return answers;
    }, {});
  }

  return typeof parsed === 'object' ? parsed : {};
}

function LessonParagraphs({ body }) {
  if (!body) return null;

  return String(body)
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph, index) => (
      <p
        key={index}
        className="text-[14px] font-medium leading-relaxed text-slate-600 dark:text-slate-300 sm:text-[15px]"
      >
        {paragraph}
      </p>
    ));
}

function SpeciesCourseContent() {
  const searchParams = useSearchParams();
  const common = searchParams.get('common') || '';
  const scientific = searchParams.get('scientific') || '';
  const local = searchParams.get('local') || '';
  const status = searchParams.get('status') || '';
  const danger = searchParams.get('danger') || '';
  const autoDownload = searchParams.get('download') === '1';

  const metadata = useMemo(
    () =>
      getSpeciesMetadata({
        commonName: common,
        scientificName: scientific,
        localName: local,
        conservationStatus: status,
        dangerLevel: danger,
      }),
    [common, scientific, local, status, danger]
  );

  const [supabase] = useState(() => createAppSupabaseClient());

  const [user, setUser] = useState(null);
  const [lesson, setLesson] = useState(null);
  const [progress, setProgress] = useState(null);
  const [badge, setBadge] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retryTick, setRetryTick] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [quizResult, setQuizResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [isOnline, setIsOnline] = useState(true);
  const [offlineCopy, setOfflineCopy] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [downloadBusy, setDownloadBusy] = useState(false);
  const [downloadNote, setDownloadNote] = useState('');
  const autoDownloadStarted = useRef(false);

  const quiz = useMemo(() => normalizeStoredQuiz(lesson), [lesson]);
  const sections = Array.isArray(lesson?.sections) ? lesson.sections : [];
  const helpTips = Array.isArray(lesson?.how_to_help) ? lesson.how_to_help : [];
  const answeredCount = Object.keys(answers).length;
  const isDangerous =
    metadata.danger_level &&
    !['Safe', 'Unknown', 'Not Evaluated'].includes(metadata.danger_level);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const updateOnlineState = () => setIsOnline(navigator.onLine);
    updateOnlineState();
    window.addEventListener('online', updateOnlineState);
    window.addEventListener('offline', updateOnlineState);

    return () => {
      window.removeEventListener('online', updateOnlineState);
      window.removeEventListener('offline', updateOnlineState);
    };
  }, []);

  useEffect(() => {
    let active = true;

    const loadCourse = async () => {
      if (!metadata.species_key) {
        setLoading(false);
        setLoadError('Choose a species from a scan or your discovery log.');
        return;
      }

      setLoading(true);
      setLoadError('');
      setSaveError('');
      setDownloadNote('');
      setBadge(null);
      setProgress(null);
      setAnswers({});
      setSubmitted(false);
      setQuizResult(null);
      setOfflineCopy(false);

      let localCopy = null;
      try {
        localCopy = await getDownloadedLesson(metadata.species_key);
      } catch (cacheError) {
        console.warn('Offline lesson cache read failed:', cacheError);
      }

      if (active) setDownloaded(Boolean(localCopy));

      const applyLocalCopy = (copy) => {
        if (!active) return;
        setLesson(copy);
        setDownloaded(true);
        setOfflineCopy(true);
        setUser(null);
        setLoadError('');

        if (copy?.progress) {
          setProgress(copy.progress);
          const savedAnswers = normalizeSavedAnswers(
            copy.progress.last_answers
          );

          if (copy.progress.is_completed) {
            setAnswers(savedAnswers);
            setSubmitted(true);
            setQuizResult({
              score: Number(copy.progress.best_score) || 0,
              total:
                Number(copy.progress.total_questions) ||
                normalizeStoredQuiz(copy).length,
              passed: Boolean(copy.progress.passed),
            });
          }
        }
      };

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        if (localCopy) {
          applyLocalCopy(localCopy);
        } else {
          setLoadError(
            'You are offline and this field course is not downloaded yet. Connect to the internet, open the course, and tap Download for offline.'
          );
        }
        setLoading(false);
        return;
      }

      try {
        const {
          data: { user: currentUser },
        } = await supabase.auth.getUser();

        if (!active) return;
        setUser(currentUser);

        const loadedLesson = await getOrCreateSpeciesLesson(supabase, {
          commonName: metadata.common_name,
          scientificName: metadata.scientific_name,
          localName: metadata.local_name,
          conservationStatus: metadata.conservation_status,
          dangerLevel: metadata.danger_level,
        });

        if (!active) return;
        setLesson(loadedLesson);

        // A previously downloaded course should stay current the next time it
        // is opened while online.
        if (localCopy) {
          saveDownloadedLesson(metadata, loadedLesson, {
            source: localCopy.source || 'scanner',
          }).catch((refreshError) => {
            console.warn('Offline lesson refresh failed:', refreshError);
          });
        }

        const loadedQuiz = normalizeStoredQuiz(loadedLesson);

        if (currentUser && loadedLesson?.id) {
          const [{ data: savedProgress }, { data: savedBadge }] =
            await Promise.all([
              supabase
                .from('species_lesson_progress')
                .select('*')
                .eq('user_id', currentUser.id)
                .eq('species_lesson_id', loadedLesson.id)
                .maybeSingle(),
              supabase
                .from('species_expert_badges')
                .select('*')
                .eq('user_id', currentUser.id)
                .eq('species_lesson_id', loadedLesson.id)
                .maybeSingle(),
            ]);

          if (!active) return;

          if (savedBadge) setBadge(savedBadge);

          if (savedProgress) {
            setProgress(savedProgress);
            const savedAnswers = normalizeSavedAnswers(savedProgress.last_answers);

            if (savedProgress.is_completed) {
              setAnswers(savedAnswers);
              setSubmitted(true);
              setQuizResult({
                score: Number(savedProgress.best_score) || 0,
                total: Number(savedProgress.total_questions) || loadedQuiz.length,
                passed: Boolean(savedProgress.passed),
              });
            }
          }
        }
      } catch (error) {
        console.error('Species course error:', error);
        if (!active) return;

        // A failed API call (weak signal, congested model, server error) should
        // fall back to the offline copy instead of losing the course.
        if (localCopy) {
          applyLocalCopy(localCopy);
        } else {
          setLoadError(
            error.message?.includes('Busy') ||
              error.message?.includes('busy') ||
              error.message?.includes('incomplete')
              ? error.message
              : 'We could not open this field course right now. Please try again.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadCourse();

    return () => {
      active = false;
    };
  }, [metadata, retryTick, supabase]);

  const scrollToQuiz = () => {
    if (typeof document === 'undefined') return;
    document
      .getElementById('species-quiz')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleAnswer = (questionIndex, option) => {
    if (submitted) return;
    setAnswers((previous) => ({ ...previous, [questionIndex]: option }));
  };

  const handleSubmitQuiz = async () => {
    if (!quiz.length) return;

    if (answeredCount < quiz.length) {
      alert('Answer all three questions before checking your knowledge.');
      return;
    }

    const result = scoreSpeciesQuiz(quiz, answers);
    setQuizResult(result);
    setSubmitted(true);
    setSaveError('');
    scrollToQuiz();

    const bestScore = Math.max(Number(progress?.best_score) || 0, result.score);
    const alreadyPassed = Boolean(progress?.passed);
    const passed = result.passed || alreadyPassed;
    const attemptCount = (Number(progress?.attempts) || 0) + 1;

    const localProgress = {
      is_completed: true,
      passed,
      best_score: bestScore,
      total_questions: result.total,
      attempts: attemptCount,
      last_answers: answers,
      completed_at: new Date().toISOString(),
    };

    const onlineNow =
      typeof navigator === 'undefined' ? true : navigator.onLine;
    const canSync = Boolean(user && lesson?.id && !offlineCopy && onlineNow);

    if (!canSync) {
      setProgress((previous) => ({
        ...previous,
        ...localProgress,
        user_id: user?.id || previous?.user_id,
        species_lesson_id: lesson?.id || previous?.species_lesson_id,
      }));

      if (downloaded) {
        try {
          const updated = await saveOfflineQuizResult(metadata, localProgress);
          if (updated?.progress) setProgress(updated.progress);
        } catch (cacheError) {
          console.warn('Offline quiz save failed:', cacheError);
        }
      }

      setSaveError(
        !onlineNow || offlineCopy
          ? 'You are offline. Your score was saved on this device and will appear in your offline library.'
          : !user
            ? 'Sign in to save your score and claim the Species Expert badge. Your result is saved on this device for now.'
            : 'Your score is saved on this device. Progress sync is unavailable for this course.'
      );
      return;
    }

    setSaving(true);

    try {
      const progressPayload = {
        user_id: user.id,
        species_lesson_id: lesson.id,
        ...localProgress,
      };

      const { data: savedProgress, error: progressError } = await supabase
        .from('species_lesson_progress')
        .upsert(progressPayload, {
          onConflict: 'user_id,species_lesson_id',
        })
        .select('*')
        .maybeSingle();

      if (progressError) throw progressError;
      setProgress(savedProgress || progressPayload);

      if (passed) {
        const { data: savedBadge, error: badgeError } = await supabase
          .from('species_expert_badges')
          .upsert(
            {
              user_id: user.id,
              species_lesson_id: lesson.id,
              species_name: metadata.common_name,
              badge_name: 'Species Expert',
              score: bestScore,
            },
            { onConflict: 'user_id,species_lesson_id' }
          )
          .select('*')
          .maybeSingle();

        if (badgeError) {
          console.warn('Species Expert badge sync failed:', badgeError.message);
        } else if (savedBadge) {
          setBadge(savedBadge);
        }
      }
    } catch (error) {
      console.error('Species progress save failed:', error);
      setSaveError(
        'Your score is safe on this screen, but we could not sync it to your profile. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRetryQuiz = () => {
    setAnswers({});
    setSubmitted(false);
    setQuizResult(null);
    setSaveError('');
    scrollToQuiz();
  };

  const handleDownload = async () => {
    if (!lesson) return;

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setDownloadNote(
        'Connect to the internet once to download this module, then it will open offline.'
      );
      return;
    }

    setDownloadBusy(true);
    setDownloadNote('');

    try {
      await saveDownloadedLesson(metadata, lesson, { source: 'scanner' });
      setDownloaded(true);
      setOfflineCopy(false);
      setDownloadNote(
        'Saved for offline reading. Open it anytime from My downloads.'
      );
    } catch (error) {
      console.error('Module download failed:', error);
      setDownloadNote('We could not save this module. Please try again.');
    } finally {
      setDownloadBusy(false);
    }
  };

  const handleRemoveDownload = async () => {
    if (typeof window === 'undefined') return;
    if (
      !window.confirm(
        'Remove the offline copy of this module? You can download it again anytime.'
      )
    ) {
      return;
    }

    setDownloadBusy(true);
    try {
      await removeDownloadedLesson(metadata);
      setDownloaded(false);
      setDownloadNote('Offline copy removed.');
    } catch (error) {
      console.error('Module removal failed:', error);
      setDownloadNote('We could not remove the offline copy.');
    } finally {
      setDownloadBusy(false);
    }
  };

  // "Download module" on a scanner result opens this course with ?download=1.
  // Save it automatically once the lesson has finished generating.
  useEffect(() => {
    if (!autoDownload || !lesson || loading || autoDownloadStarted.current) {
      return;
    }
    autoDownloadStarted.current = true;

    const saveAutomatically = async () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setDownloadNote(
          'Connect to the internet once to download this module, then it will open offline.'
        );
        return;
      }

      setDownloadBusy(true);
      setDownloadNote('');

      try {
        await saveDownloadedLesson(metadata, lesson, { source: 'scanner' });
        setDownloaded(true);
        setDownloadNote(
          'Saved for offline reading. Open it anytime from My downloads.'
        );
      } catch (error) {
        console.error('Automatic module download failed:', error);
        setDownloadNote('We could not save this module. Please try again.');
      } finally {
        setDownloadBusy(false);
      }
    };

    saveAutomatically();
  }, [autoDownload, lesson, loading, metadata]);

  if (loading) {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-stone-50 px-6 text-center dark:bg-slate-950">
        <div className="pointer-events-none absolute left-[-20%] top-[10%] h-[45%] w-[70%] rounded-full bg-emerald-400/15 blur-[120px]" />
        <div className="pointer-events-none absolute bottom-[5%] right-[-20%] h-[40%] w-[60%] rounded-full bg-green-500/10 blur-[120px]" />
        <div className="relative z-10 flex h-20 w-20 items-center justify-center rounded-[1.75rem] border border-emerald-200 bg-white text-emerald-600 shadow-xl shadow-emerald-500/10 dark:border-emerald-500/20 dark:bg-slate-900 dark:text-emerald-400">
          <BrainCircuit size={34} className="animate-pulse" strokeWidth={2} />
        </div>
        <p className="relative z-10 mt-6 text-[10px] font-black uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-400">
          BioSight Species Academy
        </p>
        <h1 className="relative z-10 mt-2 max-w-sm text-2xl font-black tracking-tight text-slate-800 dark:text-white">
          BioBot is preparing your field course
        </h1>
        <p className="relative z-10 mt-2 max-w-xs text-sm font-medium leading-relaxed text-slate-500 dark:text-slate-400">
          The first scan of this species creates the lesson once. Every explorer
          after you gets it instantly from the BioSight library.
        </p>
        <div className="relative z-10 mt-6 flex items-center gap-2 rounded-full border border-emerald-200 bg-white/80 px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-emerald-700 shadow-sm dark:border-emerald-500/20 dark:bg-slate-900/80 dark:text-emerald-300">
          <Loader2 size={14} className="animate-spin" /> Building lesson + quiz
        </div>
      </div>
    );
  }

  if (loadError || !lesson) {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-stone-50 px-6 text-center dark:bg-slate-950">
        <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-500 dark:bg-amber-500/10">
          <AlertTriangle size={30} />
        </div>
        <h1 className="relative z-10 mt-5 text-2xl font-black tracking-tight text-slate-800 dark:text-white">
          Course unavailable
        </h1>
        <p className="relative z-10 mt-2 max-w-sm text-sm font-medium leading-relaxed text-slate-500 dark:text-slate-400">
          {loadError || 'We could not find enough information for this species.'}
        </p>
        <div className="relative z-10 mt-6 flex w-full max-w-xs flex-col gap-3">
          <button
            type="button"
            onClick={() => setRetryTick((tick) => tick + 1)}
            className="flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/20 transition-all hover:scale-[1.02]"
          >
            <RefreshCw size={17} /> Try again
          </button>
          <Link
            href="/education"
            className="flex items-center justify-center gap-2 rounded-full border border-emerald-200 bg-white px-5 py-3.5 text-sm font-bold text-emerald-700 transition-all hover:bg-emerald-50 dark:border-emerald-500/20 dark:bg-slate-900 dark:text-emerald-300"
          >
            <GraduationCap size={17} /> Open Academy
          </Link>
          <Link
            href="/downloads"
            className="flex items-center justify-center gap-2 rounded-full border border-emerald-200 bg-white px-5 py-3.5 text-sm font-bold text-emerald-700 transition-all hover:bg-emerald-50 dark:border-emerald-500/20 dark:bg-slate-900 dark:text-emerald-300"
          >
            <BookMarked size={17} /> My offline downloads
          </Link>
        </div>
      </div>
    );
  }

  const passed = Boolean(badge || progress?.passed || quizResult?.passed);
  const score = quizResult?.score ?? 0;
  const total = quizResult?.total || quiz.length;
  const progressPercent = total > 0 ? Math.round((score / total) * 100) : 0;

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-stone-50 pb-16 font-sans text-slate-800 selection:bg-emerald-500/30 transition-colors duration-500 dark:bg-slate-950 dark:text-white">
      <div className="pointer-events-none fixed left-[-10%] top-[18%] h-[45%] w-[48%] rounded-full bg-emerald-400/10 blur-[120px] dark:bg-emerald-500/5" />
      <div className="pointer-events-none fixed bottom-[10%] right-[-10%] h-[40%] w-[48%] rounded-full bg-green-500/10 blur-[120px] dark:bg-lime-500/5" />

      <header className="relative z-10 mx-auto flex max-w-3xl items-center justify-between px-5 pb-4 pt-6 sm:px-6">
        <Link
          href="/education"
          aria-label="Back to Academy"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-emerald-200 bg-white/80 text-emerald-700 shadow-sm backdrop-blur-md transition-all hover:scale-105 hover:bg-emerald-50 dark:border-emerald-500/20 dark:bg-slate-900/80 dark:text-emerald-300"
        >
          <ArrowLeft size={20} strokeWidth={2.5} />
        </Link>
        <div className="text-center">
          <p className="text-[9px] font-black uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-400">
            BioSight
          </p>
          <p className="text-xs font-black tracking-tight text-slate-800 dark:text-white">
            Species Academy
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/downloads"
            aria-label="My offline downloads"
            className="relative flex h-10 w-10 items-center justify-center rounded-full border border-emerald-200 bg-white/80 text-emerald-700 shadow-sm backdrop-blur-md transition-all hover:scale-105 hover:bg-emerald-50 dark:border-emerald-500/20 dark:bg-slate-900/80 dark:text-emerald-300"
          >
            <BookMarked size={18} strokeWidth={2.5} />
            {downloaded && (
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500 dark:border-slate-900" />
            )}
          </Link>
          <Link
            href="/scanner"
            aria-label="Scan another species"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-emerald-200 bg-white/80 text-emerald-700 shadow-sm backdrop-blur-md transition-all hover:scale-105 hover:bg-emerald-50 dark:border-emerald-500/20 dark:bg-slate-900/80 dark:text-emerald-300"
          >
            <Sparkles size={18} strokeWidth={2.5} />
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-3xl px-4 sm:px-6">
        <section className="relative overflow-hidden rounded-[2.25rem] bg-gradient-to-br from-emerald-950 via-emerald-800 to-green-600 px-5 pb-20 pt-7 text-white shadow-xl shadow-emerald-900/20 sm:px-7">
          <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-lime-300/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 left-10 h-48 w-48 rounded-full bg-emerald-300/15 blur-3xl" />
          <div className="relative z-10 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[9px] font-black uppercase tracking-[0.14em] text-emerald-50 backdrop-blur-md">
              <Sparkles size={12} /> BioBot field course
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[9px] font-black uppercase tracking-[0.14em] text-emerald-50 backdrop-blur-md">
              <Clock size={12} /> {lesson.reading_minutes || 8} min read
            </span>
            {passed && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-300 px-3 py-1 text-[9px] font-black uppercase tracking-[0.14em] text-amber-950 shadow-sm">
                <Award size={12} /> Species Expert
              </span>
            )}
          </div>

          <p className="relative z-10 mt-7 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-200/80">
            {lesson.lesson_title || 'A field course from BioSight'}
          </p>
          <h1 className="relative z-10 mt-2 max-w-xl text-4xl font-black leading-[1.02] tracking-tight drop-shadow-sm sm:text-5xl">
            {metadata.common_name}
          </h1>
          {metadata.scientific_name && (
            <p className="relative z-10 mt-2 text-sm font-medium italic text-emerald-100/90">
              {metadata.scientific_name}
            </p>
          )}
          {metadata.local_name && (
            <p className="relative z-10 mt-1 text-sm font-bold text-lime-200">
              Local name: {metadata.local_name}
            </p>
          )}

          <div className="relative z-10 mt-6 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/10 px-3 py-1.5 text-[10px] font-bold text-white/90 backdrop-blur-sm">
              <ShieldCheck size={13} className="text-emerald-300" />
              {metadata.conservation_status}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10px] font-bold backdrop-blur-sm ${
                isDangerous
                  ? 'border-rose-200/30 bg-rose-500/20 text-rose-50'
                  : 'border-white/20 bg-black/10 text-white/90'
              }`}
            >
              <AlertTriangle size={13} />
              {metadata.danger_level}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/10 px-3 py-1.5 text-[10px] font-bold text-white/90 backdrop-blur-sm">
              <Target size={13} className="text-lime-200" /> Pass {SPECIES_PASS_SCORE}/
              {quiz.length || 3} to earn the badge
            </span>
          </div>

          <div className="relative z-10 mt-5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloadBusy}
              className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-[11px] font-black text-emerald-800 shadow-lg shadow-emerald-950/20 transition-all hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {downloadBusy ? (
                <Loader2 size={14} className="animate-spin" />
              ) : downloaded ? (
                <CheckCircle2 size={14} />
              ) : (
                <Download size={14} />
              )}
              {downloadBusy
                ? 'Saving...'
                : downloaded
                  ? 'Downloaded for offline'
                  : 'Download for offline'}
            </button>

            {downloaded && (
              <button
                type="button"
                onClick={handleRemoveDownload}
                disabled={downloadBusy}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-2.5 text-[10px] font-bold text-white/90 backdrop-blur-md transition-all hover:bg-white/20 disabled:opacity-60"
              >
                <Trash2 size={13} /> Remove
              </button>
            )}

            <Link
              href="/downloads"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/10 px-3.5 py-2.5 text-[10px] font-bold text-white/90 backdrop-blur-md transition-all hover:bg-white/20"
            >
              <BookMarked size={13} /> My downloads
            </Link>

            {offlineCopy && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-300 px-3 py-2 text-[9px] font-black uppercase tracking-wider text-amber-950 shadow-sm">
                <WifiOff size={12} /> Offline copy
              </span>
            )}

            {!isOnline && !offlineCopy && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/10 px-3 py-2 text-[9px] font-black uppercase tracking-wider text-white/80">
                <WifiOff size={12} /> No connection
              </span>
            )}
          </div>

          {downloadNote && (
            <p className="relative z-10 mt-2 text-[10px] font-semibold leading-relaxed text-emerald-100/90">
              {downloadNote}
            </p>
          )}
        </section>

        <div className="-mt-11 space-y-5">
          <section className="rounded-[2rem] border border-white/80 bg-white/95 p-5 shadow-xl shadow-slate-200/50 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/90 dark:shadow-black/20 sm:p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
                <BookOpen size={21} strokeWidth={2.5} />
              </div>
              <div className="min-w-0">
                <p className="text-[9px] font-black uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
                  Course overview
                </p>
                <h2 className="mt-0.5 text-lg font-black leading-tight tracking-tight text-slate-800 dark:text-white">
                  {lesson.subtitle || `Get to know ${metadata.common_name}`}
                </h2>
              </div>
            </div>
            {lesson.overview && (
              <p className="mt-4 text-[14px] font-medium leading-relaxed text-slate-600 dark:text-slate-300 sm:text-[15px]">
                {lesson.overview}
              </p>
            )}

            {sections.length > 0 && (
              <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
                {sections.map((section, index) => (
                  <span
                    key={`${section.heading}-${index}`}
                    className="shrink-0 rounded-full border border-emerald-100 bg-emerald-50/70 px-3 py-1.5 text-[9px] font-black uppercase tracking-wider text-emerald-700 dark:border-emerald-500/10 dark:bg-emerald-500/5 dark:text-emerald-300"
                  >
                    {index + 1}. {section.heading}
                  </span>
                ))}
              </div>
            )}
          </section>

          <div className="space-y-4">
            {sections.map((section, index) => (
              <section
                key={`${section.heading}-${index}`}
                className="relative overflow-hidden rounded-[2rem] border border-white/80 bg-white/90 p-5 shadow-lg shadow-slate-200/40 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-black/20 sm:p-6"
              >
                <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-emerald-400/10 blur-2xl" />
                <div className="relative z-10 flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-xs font-black text-white shadow-md shadow-emerald-500/20">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-xl font-black leading-tight tracking-tight text-slate-800 dark:text-white">
                      {section.heading}
                    </h2>
                    <div className="mt-3 space-y-3">
                      <LessonParagraphs body={section.body} />
                    </div>

                    {Array.isArray(section.bullets) && section.bullets.length > 0 && (
                      <ul className="mt-4 space-y-2">
                        {section.bullets.map((bullet, bulletIndex) => (
                          <li
                            key={bulletIndex}
                            className="flex items-start gap-2 rounded-xl bg-emerald-50/70 px-3 py-2.5 text-[13px] font-medium leading-relaxed text-slate-600 dark:bg-emerald-500/5 dark:text-slate-300"
                          >
                            <Leaf
                              size={14}
                              className="mt-0.5 shrink-0 text-emerald-500"
                              strokeWidth={2.5}
                            />
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </section>
            ))}
          </div>

          {helpTips.length > 0 && (
            <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-emerald-700 via-emerald-600 to-green-600 p-5 text-white shadow-xl shadow-emerald-700/20 sm:p-6">
              <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-lime-200/20 blur-3xl" />
              <div className="relative z-10 flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/10 backdrop-blur-md">
                  <Heart size={21} strokeWidth={2.5} />
                </div>
                <div>
                  <p className="text-[9px] font-black uppercase tracking-[0.18em] text-emerald-100/80">
                    Real-world impact
                  </p>
                  <h2 className="mt-0.5 text-2xl font-black tracking-tight">
                    How You Can Help
                  </h2>
                  <p className="mt-1 text-sm font-medium leading-relaxed text-emerald-50/90">
                    Small, specific actions add up. Choose one to try this week.
                  </p>
                </div>
              </div>

              <div className="relative z-10 mt-5 space-y-2.5">
                {helpTips.map((tip, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-3 rounded-2xl border border-white/15 bg-white/10 px-3.5 py-3 backdrop-blur-md"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-black text-emerald-700">
                      {index + 1}
                    </span>
                    <p className="text-[13px] font-medium leading-relaxed text-white/95">
                      {tip}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section
            id="species-quiz"
            className="scroll-mt-24 rounded-[2rem] border border-white/80 bg-white/95 p-5 shadow-xl shadow-slate-200/50 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/90 dark:shadow-black/20 sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
                  <BrainCircuit size={22} strokeWidth={2.5} />
                </div>
                <div>
                  <p className="text-[9px] font-black uppercase tracking-[0.16em] text-amber-600 dark:text-amber-400">
                    Knowledge check
                  </p>
                  <h2 className="mt-0.5 text-2xl font-black tracking-tight text-slate-800 dark:text-white">
                    Prove what you learned
                  </h2>
                  <p className="mt-1 text-xs font-medium leading-relaxed text-slate-500 dark:text-slate-400">
                    Three questions. Pass {SPECIES_PASS_SCORE} to unlock the{' '}
                    <span className="font-black text-emerald-600 dark:text-emerald-400">
                      Species Expert
                    </span>{' '}
                    badge.
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-emerald-50 px-3 py-1.5 text-[10px] font-black text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                {score}/{total || quiz.length}
              </span>
            </div>

            {quiz.length === 0 ? (
              <div className="mt-5 rounded-2xl border border-dashed border-amber-200 bg-amber-50/60 p-5 text-center dark:border-amber-500/20 dark:bg-amber-500/5">
                <p className="text-sm font-black text-slate-700 dark:text-slate-200">
                  Quiz is still being prepared
                </p>
                <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                  The lesson is ready. Refresh in a moment to load the knowledge check.
                </p>
              </div>
            ) : submitted ? (
              <div className="mt-5 space-y-4">
                <div
                  className={`relative overflow-hidden rounded-[1.75rem] border p-5 ${
                    quizResult?.passed || badge
                      ? 'border-emerald-200 bg-emerald-50 dark:border-emerald-500/20 dark:bg-emerald-500/10'
                      : 'border-amber-200 bg-amber-50 dark:border-amber-500/20 dark:bg-amber-500/10'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div
                      className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl border shadow-sm ${
                        quizResult?.passed || badge
                          ? 'border-amber-200 bg-gradient-to-br from-amber-300 to-amber-500 text-amber-950'
                          : 'border-amber-200 bg-white text-amber-600 dark:border-amber-500/20 dark:bg-slate-900'
                      }`}
                    >
                      {quizResult?.passed || badge ? (
                        <Award size={28} strokeWidth={2.5} />
                      ) : (
                        <Trophy size={28} strokeWidth={2.5} />
                      )}
                      <span className="mt-0.5 text-[10px] font-black">
                        {score}/{total}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[9px] font-black uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                        {quizResult?.passed || badge ? 'Badge unlocked' : 'Keep growing'}
                      </p>
                      <h3 className="mt-0.5 text-xl font-black tracking-tight text-slate-800 dark:text-white">
                        {quizResult?.passed || badge
                          ? 'Species Expert!'
                          : 'You are almost there'}
                      </h3>
                      <p className="mt-1 text-xs font-medium leading-relaxed text-slate-500 dark:text-slate-400">
                        {quizResult?.passed || badge
                          ? `You proved your understanding of ${metadata.common_name}. This badge now appears in your BioSight profile.`
                          : `You scored ${score}/${total}. Review the lesson and try again — you need ${SPECIES_PASS_SCORE} correct answers.`}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/80 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-1000 ${
                        quizResult?.passed || badge
                          ? 'bg-gradient-to-r from-amber-400 to-emerald-500'
                          : 'bg-gradient-to-r from-amber-400 to-orange-400'
                      }`}
                      style={{ width: `${Math.max(6, progressPercent)}%` }}
                    />
                  </div>

                  {badge && (
                    <div className="mt-4 flex items-center gap-2 rounded-2xl border border-amber-200/80 bg-white/80 px-3 py-2.5 text-[10px] font-black uppercase tracking-wider text-amber-800 dark:border-amber-500/20 dark:bg-slate-900/80 dark:text-amber-300">
                      <Award size={15} /> Species Expert · {badge.species_name || metadata.common_name}
                    </div>
                  )}

                  {saving && (
                    <p className="mt-3 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                      <Loader2 size={13} className="animate-spin" /> Syncing to your profile...
                    </p>
                  )}

                  {saveError && (
                    <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-[11px] font-semibold leading-relaxed text-rose-600 dark:bg-rose-500/10 dark:text-rose-300">
                      {saveError}
                    </p>
                  )}
                </div>

                <div className="space-y-3">
                  {quiz.map((question, questionIndex) => (
                    <div
                      key={questionIndex}
                      className="rounded-[1.5rem] border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-700/60 dark:bg-slate-800/50"
                    >
                      <h3 className="text-sm font-black leading-snug text-slate-800 dark:text-white">
                        <span className="mr-1.5 text-emerald-600 dark:text-emerald-400">
                          {questionIndex + 1}.
                        </span>
                        {question.question}
                      </h3>
                      <div className="mt-3 space-y-2">
                        {question.options.map((option, optionIndex) => {
                          const isCorrect = option === question.correct_answer;
                          const isSelected =
                            answers[questionIndex] === option;
                          const isWrongSelection = isSelected && !isCorrect;

                          return (
                            <div
                              key={optionIndex}
                              className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-[12px] font-semibold ${
                                isCorrect
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300'
                                  : isWrongSelection
                                    ? 'border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300'
                                    : 'border-slate-200 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-400'
                              }`}
                            >
                              <span>{option}</span>
                              {isCorrect ? (
                                <CheckCircle2
                                  size={16}
                                  className="shrink-0 text-emerald-500"
                                />
                              ) : isWrongSelection ? (
                                <XCircle
                                  size={16}
                                  className="shrink-0 text-rose-500"
                                />
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                      {question.explanation && (
                        <p className="mt-3 rounded-xl bg-white px-3 py-2 text-[11px] font-medium leading-relaxed text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
                          <span className="font-black text-emerald-600 dark:text-emerald-400">
                            Why:
                          </span>{' '}
                          {question.explanation}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={handleRetryQuiz}
                    className="flex items-center justify-center gap-2 rounded-full border border-emerald-200 bg-white px-4 py-3.5 text-sm font-bold text-emerald-700 transition-all hover:bg-emerald-50 dark:border-emerald-500/20 dark:bg-slate-900 dark:text-emerald-300 dark:hover:bg-slate-800"
                  >
                    <RefreshCw size={16} /> Try again
                  </button>
                  <Link
                    href="/profile"
                    className="flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/20 transition-all hover:scale-[1.02]"
                  >
                    View my profile <ArrowRight size={16} />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                {quiz.map((question, questionIndex) => (
                  <div
                    key={questionIndex}
                    className="rounded-[1.5rem] border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-700/60 dark:bg-slate-800/50"
                  >
                    <h3 className="text-sm font-black leading-snug text-slate-800 dark:text-white">
                      <span className="mr-1.5 text-emerald-600 dark:text-emerald-400">
                        {questionIndex + 1}.
                      </span>
                      {question.question}
                    </h3>
                    <div className="mt-3 space-y-2">
                      {question.options.map((option, optionIndex) => {
                        const isSelected = answers[questionIndex] === option;
                        return (
                          <button
                            key={optionIndex}
                            type="button"
                            onClick={() => handleAnswer(questionIndex, option)}
                            className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left text-[12px] font-semibold transition-all active:scale-[0.99] ${
                              isSelected
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-700 shadow-sm ring-1 ring-emerald-500/20 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
                                : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-200 hover:bg-emerald-50/50 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:border-emerald-500/30 dark:hover:bg-emerald-500/5'
                            }`}
                          >
                            <span>{option}</span>
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                                isSelected
                                  ? 'border-emerald-500 bg-emerald-500 text-white'
                                  : 'border-slate-300 text-transparent dark:border-slate-600'
                              }`}
                            >
                              <CheckCircle2 size={12} strokeWidth={3} />
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}

                {!user && (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-[11px] font-semibold leading-relaxed text-amber-700 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300">
                    You can take the quiz now, but you need to be signed in to save your
                    score and claim the Species Expert badge.
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleSubmitQuiz}
                  disabled={saving}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 py-4 text-sm font-bold text-white shadow-lg shadow-emerald-500/20 transition-all hover:scale-[1.02] hover:shadow-emerald-500/40 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <CheckCircle2 size={18} /> Check my answers
                  <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-black">
                    {answeredCount}/{quiz.length}
                  </span>
                </button>
              </div>
            )}
          </section>

          <div className="flex flex-col gap-2 rounded-[2rem] border border-white/80 bg-white/80 p-4 text-center shadow-sm backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80 sm:flex-row sm:items-center sm:justify-between sm:text-left">
            <div className="flex items-center justify-center gap-2 sm:justify-start">
              <GraduationCap
                size={18}
                className="text-emerald-500"
                strokeWidth={2.5}
              />
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Download this course to keep reading and quizzing without internet.
              </p>
            </div>
            <Link
              href="/education"
              className="inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-[10px] font-black uppercase tracking-wider text-emerald-700 transition-all hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-500/10"
            >
              Back to Academy <ChevronRight size={14} />
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function SpeciesCoursePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-stone-50 dark:bg-slate-950">
          <Loader2 className="h-9 w-9 animate-spin text-emerald-500" />
        </div>
      }
    >
      <SpeciesCourseContent />
    </Suspense>
  );
}
