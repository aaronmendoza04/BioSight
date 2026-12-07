'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createAppSupabaseClient } from '../../utils/supabaseClient';
import { 
  ArrowLeft, CheckCircle2, PlayCircle, BookOpen,
  Leaf, Star, Users, X, AlertTriangle, ChevronRight,
  BrainCircuit, Clock, Award, BookMarked, Download, Loader2,
  RefreshCw, WifiOff
} from 'lucide-react';
import { buildSpeciesLessonHref } from '../../utils/speciesLesson';
import {
  getDownloadedLessons,
  removeDownloadedLesson,
  saveDownloadedLesson,
} from '../../utils/offlineLessons';

function courseFromDownload(item) {
  return {
    id: item.lesson_id || item.storage_key,
    species_key: item.species_key,
    common_name: item.common_name,
    scientific_name: item.scientific_name,
    local_name: item.local_name,
    conservation_status: item.conservation_status,
    danger_level: item.danger_level,
    lesson_title: item.lesson_title,
    reading_minutes: item.reading_minutes,
    created_at: item.first_downloaded_at || item.downloaded_at,
    offlineOnly: true,
  };
}

export default function EducationPage() {
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [speciesCourses, setSpeciesCourses] = useState([]);
  const [speciesProgress, setSpeciesProgress] = useState([]);
  const [isOnline, setIsOnline] = useState(true);
  const [downloadedCourses, setDownloadedCourses] = useState([]);
  const [downloadedKeys, setDownloadedKeys] = useState([]);
  const [downloadingCourseId, setDownloadingCourseId] = useState(null);
  const [dataError, setDataError] = useState('');
  const [retryTick, setRetryTick] = useState(0);
  
  // LMS State
  const [enrolledClasses, setEnrolledClasses] = useState([]);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [classCode, setClassCode] = useState('');
  const [joinLoading, setJoinLoading] = useState(false);
  const [joinError, setJoinError] = useState('');

  const [supabase] = useState(() => createAppSupabaseClient());

  useEffect(() => {
    let active = true;

    const updateOnlineState = () => setIsOnline(navigator.onLine);
    updateOnlineState();
    const handleReconnect = () => {
      setIsOnline(true);
      setRetryTick((tick) => tick + 1);
    };
    const handleDisconnect = () => setIsOnline(false);
    window.addEventListener('online', handleReconnect);
    window.addEventListener('offline', handleDisconnect);

    const fetchData = async () => {
      setLoading(true);
      setDataError('');

      let localItems = [];
      try {
        localItems = await getDownloadedLessons();
      } catch (cacheError) {
        console.warn('Offline course read failed:', cacheError);
      }

      if (!active) return;
      setDownloadedCourses(localItems);
      setDownloadedKeys(
        localItems.map((item) => item.species_key).filter(Boolean)
      );

      // Offline: render the device library immediately instead of waiting on
      // Supabase, which would leave the Academy stuck on its loading screen.
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setSpeciesCourses(localItems.map(courseFromDownload));
        setModules([]);
        setEnrolledClasses([]);
        setSpeciesProgress([]);
        setLoading(false);
        return;
      }

      try {
        const { data: { user } } = await supabase.auth.getUser();

        // Fetch Modules
        const { data } = await supabase
          .from('modules')
          .select(`*, lessons(*, user_progress(is_completed, user_id))`)
          .order('order', { ascending: true });

        const sanitizedData = data?.map(module => ({
          ...module,
          lessons: module.lessons?.map(lesson => ({
            ...lesson,
            user_progress: lesson.user_progress?.filter(p => p.user_id === user?.id)
          }))
        })) || [];

        // BioBot species courses are global (generated once per species), while
        // progress and Species Expert badges are per-student.
        const [
          { data: courseData },
          { data: speciesProgressData },
        ] = await Promise.all([
          supabase
            .from('species_lessons')
            .select('id, species_key, common_name, scientific_name, local_name, conservation_status, danger_level, lesson_title, reading_minutes, created_at')
            .order('created_at', { ascending: false })
            .limit(6),
          user
            ? supabase
                .from('species_lesson_progress')
                .select('species_lesson_id, is_completed, passed, best_score, total_questions')
                .eq('user_id', user.id)
            : Promise.resolve({ data: [] }),
        ]);

        // Downloaded courses stay visible even if they are older than the six
        // most recent online courses.
        const mergedCourses = [...(courseData || [])];
        localItems.forEach((item) => {
          const alreadyListed = mergedCourses.some(
            (course) =>
              (course.id && item.lesson_id && course.id === item.lesson_id) ||
              (course.species_key && course.species_key === item.species_key)
          );
          if (!alreadyListed) mergedCourses.push(courseFromDownload(item));
        });

        if (!active) return;
        setSpeciesCourses(mergedCourses);
        setSpeciesProgress(speciesProgressData || []);

        // Fetch Student's Enrolled Classes
        let enrollments = [];
        if (user) {
          const { data: enrollmentData } = await supabase
            .from('class_enrollments')
            .select(`class_id, classes(name, educator_id)`)
            .eq('user_id', user.id);
          enrollments = enrollmentData || [];
        }

        if (!active) return;
        setEnrolledClasses(enrollments);
        setModules(sanitizedData);
      } catch (error) {
        console.error('Academy load failed:', error);
        if (!active) return;

        setDataError(
          'The Academy could not reach BioSight. Your downloaded field courses are still available below.'
        );
        setSpeciesCourses(localItems.map(courseFromDownload));
        setModules([]);
        setEnrolledClasses([]);
        setSpeciesProgress([]);
      } finally {
        if (active) setLoading(false);
      }
    };
    
    fetchData();

    return () => {
      active = false;
      window.removeEventListener('online', handleReconnect);
      window.removeEventListener('offline', handleDisconnect);
    };
  }, [retryTick, supabase]);

  const handleJoinClass = async (e) => {
    e.preventDefault();
    setJoinError('');
    setJoinLoading(true);

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setJoinError('Joining a class needs an internet connection.');
      setJoinLoading(false);
      return;
    }

    if (!classCode.trim()) {
      setJoinError("Please enter a class code.");
      setJoinLoading(false);
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setJoinError("You must be logged in to join a class.");
      setJoinLoading(false);
      return;
    }

    // 1. Find the class by code
    const { data: classData, error: classError } = await supabase
      .from('classes')
      .select('id, name')
      .eq('code', classCode.trim().toUpperCase())
      .single();

    if (classError || !classData) {
      setJoinError("Invalid class code. Please check and try again.");
      setJoinLoading(false);
      return;
    }

    // 2. Enroll the student
    const { error: enrollError } = await supabase
      .from('class_enrollments')
      .insert({ class_id: classData.id, user_id: user.id });

    if (enrollError) {
      if (enrollError.code === '23505') { // Postgres Unique Violation code
        setJoinError("You are already enrolled in this class.");
      } else {
        setJoinError("Failed to join class. Please try again.");
      }
    } else {
      // Success
      setEnrolledClasses([...enrolledClasses, { class_id: classData.id, classes: { name: classData.name } }]);
      setIsJoinModalOpen(false);
      setClassCode('');
      alert(`Successfully joined ${classData.name}!`);
    }
    setJoinLoading(false);
  };

  const handleDownloadCourse = async (course) => {
    if (!course) return;

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      alert(
        'Connect to the internet to download this field course. Downloaded courses stay available offline.'
      );
      return;
    }

    setDownloadingCourseId(course.id);

    try {
      let fullLesson = null;

      if (course.offlineOnly) {
        fullLesson =
          downloadedCourses.find(
            (item) => item.species_key === course.species_key
          ) || null;
      } else {
        const { data, error } = await supabase
          .from('species_lessons')
          .select('*')
          .eq('id', course.id)
          .maybeSingle();

        if (error) throw error;
        fullLesson = data;
      }

      if (!fullLesson) {
        throw new Error('The course content could not be loaded.');
      }

      const saved = await saveDownloadedLesson(course, fullLesson, {
        source: 'academy',
      });

      if (saved) {
        setDownloadedCourses((previous) => [
          saved,
          ...previous.filter(
            (item) => item.species_key !== saved.species_key
          ),
        ]);
        setDownloadedKeys((previous) => [
          ...new Set([...previous, saved.species_key]),
        ]);
      }
    } catch (error) {
      console.error('Course download failed:', error);
      alert(
        'We could not download this field course. Check your connection and try again.'
      );
    } finally {
      setDownloadingCourseId(null);
    }
  };

  const handleRemoveCourse = async (course) => {
    if (
      typeof window === 'undefined' ||
      !window.confirm(
        'Remove this course from the device? You can download it again anytime.'
      )
    ) {
      return;
    }

    try {
      const record = downloadedCourses.find(
        (item) => item.species_key === course.species_key
      );
      await removeDownloadedLesson(record || course);

      setDownloadedCourses((previous) =>
        previous.filter((item) => item.species_key !== course.species_key)
      );
      setDownloadedKeys((previous) =>
        previous.filter((key) => key !== course.species_key)
      );

      if (course.offlineOnly) {
        setSpeciesCourses((previous) =>
          previous.filter(
            (item) =>
              !item.offlineOnly || item.species_key !== course.species_key
          )
        );
      }
    } catch (error) {
      console.error('Course removal failed:', error);
      alert('We could not remove this course from the device. Please try again.');
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-stone-50 dark:bg-slate-950 flex flex-col items-center justify-center transition-colors duration-500">
       <div className="w-16 h-16 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin mb-4"></div>
       <p className="font-bold text-slate-500 dark:text-slate-400 animate-pulse tracking-widest text-sm uppercase">Loading Academy...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-slate-950 pb-32 transition-colors duration-500 font-sans overflow-x-hidden text-slate-800 dark:text-white relative selection:bg-emerald-500/30">
      
      <div className="fixed top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-emerald-400/10 dark:bg-emerald-500/5 blur-[120px] pointer-events-none"></div>
      <div className="fixed bottom-[20%] right-[-5%] w-[60%] h-[40%] rounded-full bg-green-500/10 dark:bg-lime-500/5 blur-[120px] pointer-events-none"></div>

      <header className="sticky top-0 z-40 px-6 py-4 flex items-center justify-between bg-white/70 dark:bg-slate-950/70 backdrop-blur-xl border-b border-white/20 dark:border-slate-800/50 transition-colors duration-500">
        <div className="flex items-center gap-4">
          <Link href="/dashboard">
            <button className="w-10 h-10 bg-white/50 dark:bg-slate-800/50 rounded-full flex items-center justify-center border border-slate-200 dark:border-slate-700 shadow-sm hover:scale-105 transition-all text-slate-600 dark:text-slate-300">
              <ArrowLeft size={20} strokeWidth={2.5} />
            </button>
          </Link>
          <div className="flex flex-col">
            <h1 className="text-xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-green-600">
              BioSight Academy
            </h1>
            <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest leading-none mt-0.5">
              Master Mindoro&apos;s Wildlife
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Link
            href="/downloads"
            aria-label="My offline downloads"
            className="relative w-10 h-10 bg-white/50 dark:bg-slate-800/50 rounded-full flex items-center justify-center border border-slate-200 dark:border-slate-700 shadow-sm hover:scale-105 transition-all text-emerald-600 dark:text-emerald-400"
          >
            <BookMarked size={18} strokeWidth={2.5} />
            {downloadedKeys.length > 0 && (
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500 dark:border-slate-900" />
            )}
          </Link>
          <div className="bg-gradient-to-r from-emerald-500 to-green-500 p-[2px] rounded-full shadow-sm">
            <div className="bg-white dark:bg-slate-900 rounded-full px-3 py-1 flex items-center gap-1.5">
              <Star size={12} className="text-emerald-500" fill="currentColor" />
              <span className="text-xs font-bold text-slate-800 dark:text-white">Pro</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-md mx-auto sm:max-w-2xl px-6 pt-8 space-y-8 relative z-20">
        
        {/* HERO SECTION WITH JOIN CLASS BUTTON */}
        <div className="bg-gradient-to-br from-emerald-600 to-green-600 rounded-[2rem] p-6 text-white shadow-lg shadow-emerald-500/20 relative overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2"></div>
          
          <div className="relative z-10 flex gap-4 items-center">
            <div className="w-14 h-14 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/30 shrink-0">
              <BookOpen size={28} strokeWidth={2} />
            </div>
            <div>
              <h2 className="text-xl font-black mb-1">Step into the Wild</h2>
              <p className="text-sm font-medium text-emerald-50">Complete modules to earn XP and unlock badges.</p>
            </div>
          </div>

          <button 
            onClick={() => setIsJoinModalOpen(true)}
            className="relative z-10 w-full sm:w-auto bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/30 px-5 py-3 rounded-full font-bold text-sm shadow-sm transition-colors flex items-center justify-center gap-2"
          >
            <Users size={18} /> Join a Class
          </button>
        </div>

        {dataError && (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300">
            <AlertTriangle size={17} className="mt-0.5 shrink-0" />
            <p className="flex-1 text-[11px] font-semibold leading-relaxed">
              {dataError}
            </p>
            <button
              type="button"
              onClick={() => setRetryTick((tick) => tick + 1)}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/70 px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-amber-800 dark:bg-slate-900/60 dark:text-amber-300"
            >
              <RefreshCw size={11} /> Retry
            </button>
          </div>
        )}

        {downloadedCourses.length > 0 && (
          <Link
            href="/downloads"
            className="group flex items-center justify-between gap-3 rounded-[1.75rem] border border-emerald-100 bg-white/85 p-4 shadow-sm backdrop-blur-md transition-all hover:border-emerald-300 hover:shadow-md dark:border-emerald-500/20 dark:bg-slate-900/80"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
                {isOnline ? (
                  <BookMarked size={20} strokeWidth={2.5} />
                ) : (
                  <WifiOff size={20} strokeWidth={2.5} />
                )}
              </div>
              <div>
                <p className="text-[9px] font-black uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
                  Available without internet
                </p>
                <p className="text-sm font-black text-slate-800 dark:text-white">
                  {downloadedCourses.length} downloaded field course
                  {downloadedCourses.length === 1 ? '' : 's'}
                </p>
              </div>
            </div>
            <ChevronRight
              size={17}
              className="shrink-0 text-emerald-500 transition-transform group-hover:translate-x-0.5"
            />
          </Link>
        )}

        {/* DISPLAY ENROLLED CLASSES - NOW CLICKABLE! */}
        {enrolledClasses.length > 0 && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-100">
            <h3 className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-widest mb-3 ml-2">My Classrooms</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {enrolledClasses.map((enrollment, index) => (
                <Link key={index} href={`/class?id=${enrollment.class_id}`} className="block group">
                  <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-emerald-100 dark:border-emerald-800/30 p-4 rounded-2xl shadow-sm flex items-center justify-between group-hover:border-emerald-300 dark:group-hover:border-emerald-500/50 group-hover:shadow-md transition-all">
                    <div className="flex items-center gap-3 overflow-hidden">
                      <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-500/10 rounded-full flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0 group-hover:scale-110 transition-transform">
                        <Users size={18} />
                      </div>
                      <span className="font-bold text-sm text-slate-800 dark:text-white truncate">
                        {enrollment.classes.name}
                      </span>
                    </div>
                    <ChevronRight size={16} className="text-slate-300 group-hover:text-emerald-500 group-hover:translate-x-1 transition-all shrink-0" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* BIOBOT SPECIES FIELD COURSES */}
        {speciesCourses.length > 0 && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-150">
            <div className="mb-3 flex items-end justify-between gap-3 px-2">
              <div>
                <p className="text-[9px] font-black uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
                  BioBot library
                </p>
                <h3 className="flex items-center gap-2 text-base font-black tracking-tight text-slate-800 dark:text-white">
                  <BrainCircuit size={18} className="text-emerald-500" strokeWidth={2.5} />
                  Species field courses
                </h3>
              </div>
              <span className="shrink-0 rounded-full border border-emerald-100 bg-white/80 px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-emerald-600 dark:border-emerald-500/20 dark:bg-slate-900/80 dark:text-emerald-300">
                {speciesCourses.length} cached
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {speciesCourses.map((course) => {
                const courseProgress = speciesProgress.find(
                  (item) => item.species_lesson_id === course.id
                );
                const coursePassed = Boolean(courseProgress?.passed);
                const isDownloaded = downloadedKeys.includes(
                  course.species_key
                );
                const isDownloading = downloadingCourseId === course.id;
                const courseHref = course.offlineOnly
                  ? '/downloads'
                  : buildSpeciesLessonHref(course);

                return (
                  <div
                    key={`${course.species_key || course.id}`}
                    className="group flex h-full flex-col rounded-[1.75rem] border border-white bg-white/90 p-4 shadow-sm backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-500/10 dark:border-slate-800 dark:bg-slate-900/80 dark:hover:border-emerald-500/30"
                  >
                    <Link href={courseHref} className="block flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
                          <BrainCircuit size={19} strokeWidth={2.5} />
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-1 text-[8px] font-black uppercase tracking-wider ${
                              coursePassed
                                ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
                                : courseProgress?.is_completed
                                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'
                                  : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                          >
                            {coursePassed ? (
                              <span className="inline-flex items-center gap-1">
                                <Award size={10} /> Species Expert
                              </span>
                            ) : courseProgress?.is_completed ? (
                              'Course complete'
                            ) : (
                              `${course.reading_minutes || 8} min`
                            )}
                          </span>
                          <ChevronRight
                            size={14}
                            className="text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-500 dark:text-slate-600"
                          />
                        </div>
                      </div>

                      <h4 className="mt-3 truncate text-sm font-black tracking-tight text-slate-800 dark:text-white">
                        {course.common_name}
                      </h4>
                      <p className="truncate text-[10px] font-medium italic text-slate-400">
                        {course.scientific_name || 'BioSight field course'}
                      </p>
                      <p className="mt-2 line-clamp-2 text-[11px] font-medium leading-relaxed text-slate-500 dark:text-slate-400">
                        {course.lesson_title ||
                          `Discover the world of ${course.common_name}.`}
                      </p>
                    </Link>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                      <span className="inline-flex items-center gap-1 text-[8px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                        <Clock size={10} />
                        {course.offlineOnly
                          ? 'Saved on this device'
                          : 'Cached for all explorers'}
                      </span>

                      {isDownloaded ? (
                        <button
                          type="button"
                          onClick={() => handleRemoveCourse(course)}
                          title="Downloaded for offline reading — tap to remove"
                          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[8px] font-black uppercase tracking-wider text-emerald-700 transition-colors hover:bg-emerald-100 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300"
                        >
                          <CheckCircle2 size={11} /> Offline
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleDownloadCourse(course)}
                          disabled={isDownloading || !isOnline}
                          title={
                            isOnline
                              ? 'Save this course for offline reading'
                              : 'Connect to the internet to download'
                          }
                          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-[8px] font-black uppercase tracking-wider text-slate-600 transition-colors hover:border-emerald-300 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                        >
                          {isDownloading ? (
                            <Loader2 size={11} className="animate-spin" />
                          ) : (
                            <Download size={11} />
                          )}
                          {isDownloading ? 'Saving' : 'Download'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* MODULES LIST */}
        <div className="space-y-6">
          <h3 className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-widest mb-2 ml-2">Learning Modules</h3>
          {modules.map((module, index) => {
            const total = module.lessons?.length || 0;
            const completed = module.lessons?.filter(l => l.user_progress?.length > 0).length || 0;
            const percent = total > 0 ? (completed / total) * 100 : 0;
            const isFullyCompleted = percent === 100;

            return (
              <div 
                key={module.id} 
                className="animate-in fade-in slide-in-from-bottom-8 duration-700 fill-mode-both"
                style={{ animationDelay: `${index * 150}ms` }}
              >
                <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl rounded-[2.5rem] p-5 md:p-6 border border-white dark:border-slate-800 shadow-xl shadow-slate-200/40 dark:shadow-black/20 transition-all duration-300 hover:shadow-emerald-500/10">
                  
                  <div className="flex justify-between items-start mb-5">
                    <div className="flex gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center text-2xl border border-emerald-100 dark:border-emerald-800/50 shadow-sm shrink-0">
                        {module.icon || '🌿'}
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800 dark:text-white text-lg leading-tight">{module.title}</h3>
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
                          <Leaf size={12} className="text-emerald-500" />
                          {total} Lessons
                        </p>
                      </div>
                    </div>
                    
                    <div className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1 border ${
                      isFullyCompleted 
                        ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' 
                        : 'bg-green-500/10 text-green-600 border-green-500/20'
                    }`}>
                      {isFullyCompleted && <CheckCircle2 size={12} />}
                      {Math.round(percent)}%
                    </div>
                  </div>

                  <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full mb-6 overflow-hidden shadow-inner">
                    <div 
                      className={`h-full rounded-full transition-all duration-1000 ease-out relative ${
                        isFullyCompleted ? 'bg-emerald-500' : 'bg-gradient-to-r from-emerald-400 to-green-500'
                      }`}
                      style={{ width: `${percent}%` }}
                    >
                      {!isFullyCompleted && <div className="absolute inset-0 bg-white/20 animate-pulse rounded-full"></div>}
                    </div>
                  </div>

                  <div className="flex flex-col gap-3">
                    {module.lessons?.map((lesson) => {
                      const isDone = lesson.user_progress?.length > 0;
                      return (
                        <Link key={lesson.id} href={`/education/lesson?id=${lesson.id}`}>
                          <div 
                            className={`w-full p-4 rounded-2xl border transition-all duration-300 flex items-center justify-between group hover:scale-[1.01] ${
                              isDone 
                                ? 'bg-emerald-50/50 dark:bg-emerald-500/5 border-emerald-200/50 dark:border-emerald-500/20 hover:bg-emerald-50 dark:hover:bg-emerald-500/10' 
                                : 'bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-700/50 hover:bg-white dark:hover:bg-slate-800 hover:border-emerald-200 dark:hover:border-emerald-500/30 hover:shadow-sm'
                            }`}
                          >
                            <div className="flex flex-col gap-1 pr-4">
                              <span className={`font-bold text-sm transition-colors ${
                                isDone 
                                  ? 'text-emerald-700 dark:text-emerald-400' 
                                  : 'text-slate-800 dark:text-slate-200 group-hover:text-emerald-600 dark:group-hover:text-emerald-400'
                              }`}>
                                {lesson.title}
                              </span>
                              <span className={`text-[10px] uppercase font-bold tracking-widest ${
                                isDone ? 'text-emerald-500/70' : 'text-slate-400'
                              }`}>
                                {isDone ? 'Completed' : 'Tap to start'}
                              </span>
                            </div>
                            
                            <div className={`shrink-0 transition-transform duration-300 group-hover:scale-110 ${
                              isDone ? 'text-emerald-500' : 'text-slate-300 group-hover:text-emerald-500 dark:text-slate-600'
                            }`}>
                              {isDone ? <CheckCircle2 size={24} strokeWidth={2.5} /> : <PlayCircle size={24} strokeWidth={2.5} />}
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* JOIN CLASS MODAL */}
      {isJoinModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 sm:p-0 animate-in fade-in duration-300">
          <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] w-full max-w-sm p-6 shadow-2xl relative animate-in slide-in-from-bottom-10 sm:zoom-in-95 duration-300 border border-white/20 dark:border-slate-800">
            
            <button 
              onClick={() => { setIsJoinModalOpen(false); setJoinError(''); setClassCode(''); }}
              className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-500 rounded-full hover:bg-slate-200 transition-colors"
            >
              <X size={18} strokeWidth={2.5} />
            </button>
            
            <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-2xl flex items-center justify-center mb-4 border border-emerald-100 dark:border-emerald-800/50">
              <Users size={24} />
            </div>

            <h3 className="font-black text-xl text-slate-800 dark:text-white mb-2 tracking-tight">Join a Class</h3>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-6">Ask your teacher or professor for the 6-character class code, then enter it below.</p>
            
            {joinError && (
              <div className="bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 p-3 rounded-2xl font-semibold text-xs mb-4 flex items-start gap-2 animate-in fade-in">
                <AlertTriangle size={16} className="shrink-0" />
                <p>{joinError}</p>
              </div>
            )}

            <form onSubmit={handleJoinClass} className="space-y-6">
              <div>
                <input 
                  type="text" 
                  value={classCode}
                  onChange={(e) => setClassCode(e.target.value)}
                  placeholder="e.g. BIO101"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-4 text-center text-xl tracking-widest font-black text-slate-800 dark:text-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all shadow-sm uppercase placeholder:tracking-normal placeholder:font-medium placeholder:text-base"
                  required
                  maxLength={10}
                />
              </div>

              <button 
                type="submit"
                disabled={joinLoading || !classCode.trim()}
                className="w-full py-4 bg-gradient-to-r from-emerald-600 to-green-600 text-white rounded-full font-bold text-sm shadow-md shadow-emerald-500/20 hover:scale-[1.02] transition-all disabled:opacity-50 disabled:scale-100"
              >
                {joinLoading ? 'Joining...' : 'Enroll in Class'}
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}