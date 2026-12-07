'use client';

import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  Clock,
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
  normalizeStoredQuiz,
  scoreSpeciesQuiz,
  SPECIES_PASS_SCORE,
} from '../utils/speciesLesson';
import { saveOfflineQuizResult } from '../utils/offlineLessons';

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

function initialQuizState(lesson) {
  const progress = lesson?.progress;
  const quiz = normalizeStoredQuiz(lesson);
  const answers = normalizeSavedAnswers(progress?.last_answers);

  if (progress?.is_completed) {
    return {
      answers,
      submitted: true,
      quizResult: {
        score: Number(progress.best_score) || 0,
        total: Number(progress.total_questions) || quiz.length,
        passed: Boolean(progress.passed),
      },
    };
  }

  return { answers: {}, submitted: false, quizResult: null };
}

export default function OfflineLessonReader({ lesson, onClose, onRemove, onProgress }) {
  const [localLesson, setLocalLesson] = useState(lesson);
  const initialState = useMemo(() => initialQuizState(lesson), [lesson]);
  const [answers, setAnswers] = useState(initialState.answers);
  const [submitted, setSubmitted] = useState(initialState.submitted);
  const [quizResult, setQuizResult] = useState(initialState.quizResult);
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState('');
  const [removing, setRemoving] = useState(false);

  const quiz = useMemo(() => normalizeStoredQuiz(localLesson), [localLesson]);
  const sections = Array.isArray(localLesson?.sections)
    ? localLesson.sections
    : [];
  const helpTips = Array.isArray(localLesson?.how_to_help)
    ? localLesson.how_to_help
    : [];
  const progress = localLesson?.progress;
  const passed = Boolean(progress?.passed || quizResult?.passed);
  const answeredCount = Object.keys(answers).length;
  const score = quizResult?.score ?? 0;
  const total = quizResult?.total || quiz.length;
  const isDangerous =
    localLesson?.danger_level &&
    !['Safe', 'Unknown', 'Not Evaluated'].includes(localLesson.danger_level);

  const scrollToQuiz = () => {
    if (typeof document === 'undefined') return;
    document
      .getElementById('offline-species-quiz')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleAnswer = (questionIndex, option) => {
    if (submitted) return;
    setAnswers((previous) => ({ ...previous, [questionIndex]: option }));
  };

  const handleSubmitQuiz = async () => {
    if (!quiz.length) return;

    if (answeredCount < quiz.length) {
      setNote('Answer all questions before checking your knowledge.');
      return;
    }

    const result = scoreSpeciesQuiz(quiz, answers);
    setQuizResult(result);
    setSubmitted(true);
    setSaving(true);
    setNote('');
    scrollToQuiz();

    try {
      const previousBest = Number(progress?.best_score) || 0;
      const updated = await saveOfflineQuizResult(localLesson, {
        is_completed: true,
        passed: result.passed || Boolean(progress?.passed),
        best_score: Math.max(previousBest, result.score),
        total_questions: result.total,
        attempts: (Number(progress?.attempts) || 0) + 1,
        last_answers: answers,
        completed_at: new Date().toISOString(),
      });

      if (updated) {
        setLocalLesson(updated);
        onProgress?.(updated);
      }
      setNote('Score saved on this device. It will be here next time you open the module.');
    } catch (error) {
      console.error('Offline quiz save failed:', error);
      setNote('Your score is shown here, but we could not save it to the device.');
    } finally {
      setSaving(false);
    }
  };

  const handleRetryQuiz = () => {
    setAnswers({});
    setSubmitted(false);
    setQuizResult(null);
    setNote('');
    scrollToQuiz();
  };

  const handleRemove = async () => {
    if (typeof window === 'undefined' || !onRemove) return;
    if (
      !window.confirm(
        'Remove this module from the device? You can download it again when you are online.'
      )
    ) {
      return;
    }

    setRemoving(true);
    try {
      await onRemove(localLesson);
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-stone-50 pb-16 font-sans text-slate-800 selection:bg-emerald-500/30 transition-colors duration-500 dark:bg-slate-950 dark:text-white">
      <div className="pointer-events-none fixed left-[-10%] top-[18%] h-[45%] w-[48%] rounded-full bg-emerald-400/10 blur-[120px] dark:bg-emerald-500/5" />
      <div className="pointer-events-none fixed bottom-[10%] right-[-10%] h-[40%] w-[48%] rounded-full bg-green-500/10 blur-[120px] dark:bg-lime-500/5" />

      <header className="relative z-10 mx-auto flex max-w-3xl items-center justify-between px-5 pb-4 pt-6 sm:px-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="Back to offline downloads"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-emerald-200 bg-white/80 text-emerald-700 shadow-sm backdrop-blur-md transition-all hover:scale-105 hover:bg-emerald-50 dark:border-emerald-500/20 dark:bg-slate-900/80 dark:text-emerald-300"
        >
          <ArrowLeft size={20} strokeWidth={2.5} />
        </button>
        <div className="text-center">
          <p className="text-[9px] font-black uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-400">
            BioSight
          </p>
          <p className="text-xs font-black tracking-tight text-slate-800 dark:text-white">
            Offline Field Course
          </p>
        </div>
        <button
          type="button"
          onClick={handleRemove}
          disabled={removing}
          aria-label="Remove offline module"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-rose-200 bg-white/80 text-rose-500 shadow-sm backdrop-blur-md transition-all hover:scale-105 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-500/20 dark:bg-slate-900/80"
        >
          {removing ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <Trash2 size={18} strokeWidth={2.5} />
          )}
        </button>
      </header>

      <main className="relative z-10 mx-auto max-w-3xl px-4 sm:px-6">
        <section className="relative overflow-hidden rounded-[2.25rem] bg-gradient-to-br from-emerald-950 via-emerald-800 to-green-600 px-5 pb-16 pt-7 text-white shadow-xl shadow-emerald-900/20 sm:px-7">
          <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-lime-300/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 left-10 h-48 w-48 rounded-full bg-emerald-300/15 blur-3xl" />

          <div className="relative z-10 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-300 px-3 py-1 text-[9px] font-black uppercase tracking-[0.14em] text-amber-950 shadow-sm">
              <WifiOff size={12} /> Offline module
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[9px] font-black uppercase tracking-[0.14em] text-emerald-50 backdrop-blur-md">
              <Clock size={12} /> {localLesson.reading_minutes || 8} min read
            </span>
            {passed && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[9px] font-black uppercase tracking-[0.14em] text-emerald-50 backdrop-blur-md">
                <Award size={12} /> Species Expert
              </span>
            )}
          </div>

          <p className="relative z-10 mt-7 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-200/80">
            {localLesson.lesson_title || 'A field course from BioSight'}
          </p>
          <h1 className="relative z-10 mt-2 max-w-xl text-4xl font-black leading-[1.02] tracking-tight drop-shadow-sm sm:text-5xl">
            {localLesson.common_name}
          </h1>
          {localLesson.scientific_name && (
            <p className="relative z-10 mt-2 text-sm font-medium italic text-emerald-100/90">
              {localLesson.scientific_name}
            </p>
          )}
          {localLesson.local_name && (
            <p className="relative z-10 mt-1 text-sm font-bold text-lime-200">
              Local name: {localLesson.local_name}
            </p>
          )}

          <div className="relative z-10 mt-6 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/10 px-3 py-1.5 text-[10px] font-bold text-white/90 backdrop-blur-sm">
              <ShieldCheck size={13} className="text-emerald-300" />
              {localLesson.conservation_status || 'Not Evaluated'}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10px] font-bold backdrop-blur-sm ${
                isDangerous
                  ? 'border-rose-200/30 bg-rose-500/20 text-rose-50'
                  : 'border-white/20 bg-black/10 text-white/90'
              }`}
            >
              <Target size={13} />
              {localLesson.danger_level || 'Unknown'}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/10 px-3 py-1.5 text-[10px] font-bold text-white/90 backdrop-blur-sm">
              <Sparkles size={13} className="text-lime-200" /> Pass{' '}
              {SPECIES_PASS_SCORE}/{quiz.length || 3} to earn the badge
            </span>
          </div>
        </section>

        <div className="-mt-9 space-y-5">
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
                  {localLesson.subtitle ||
                    `Get to know ${localLesson.common_name}`}
                </h2>
              </div>
            </div>
            {localLesson.overview && (
              <p className="mt-4 text-[14px] font-medium leading-relaxed text-slate-600 dark:text-slate-300 sm:text-[15px]">
                {localLesson.overview}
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

                    {Array.isArray(section.bullets) &&
                      section.bullets.length > 0 && (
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
            id="offline-species-quiz"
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
                    Three questions. Pass {SPECIES_PASS_SCORE} to remember your{' '}
                    <span className="font-black text-emerald-600 dark:text-emerald-400">
                      Species Expert
                    </span>{' '}
                    knowledge. Scores stay on this device.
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
                  Quiz not included in this download
                </p>
                <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                  Re-download the module while online to refresh it.
                </p>
              </div>
            ) : submitted ? (
              <div className="mt-5 space-y-4">
                <div
                  className={`relative overflow-hidden rounded-[1.75rem] border p-5 ${
                    quizResult?.passed || passed
                      ? 'border-emerald-200 bg-emerald-50 dark:border-emerald-500/20 dark:bg-emerald-500/10'
                      : 'border-amber-200 bg-amber-50 dark:border-amber-500/20 dark:bg-amber-500/10'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div
                      className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl border shadow-sm ${
                        quizResult?.passed || passed
                          ? 'border-amber-200 bg-gradient-to-br from-amber-300 to-amber-500 text-amber-950'
                          : 'border-amber-200 bg-white text-amber-600 dark:border-amber-500/20 dark:bg-slate-900'
                      }`}
                    >
                      {quizResult?.passed || passed ? (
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
                        {quizResult?.passed || passed
                          ? 'Badge knowledge unlocked'
                          : 'Keep growing'}
                      </p>
                      <h3 className="mt-0.5 text-xl font-black tracking-tight text-slate-800 dark:text-white">
                        {quizResult?.passed || passed
                          ? 'Species Expert!'
                          : 'You are almost there'}
                      </h3>
                      <p className="mt-1 text-xs font-medium leading-relaxed text-slate-500 dark:text-slate-400">
                        {quizResult?.passed || passed
                          ? `You proved your understanding of ${localLesson.common_name}.`
                          : `You scored ${score}/${total}. Review the lesson and try again — you need ${SPECIES_PASS_SCORE} correct answers.`}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/80 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-1000 ${
                        quizResult?.passed || passed
                          ? 'bg-gradient-to-r from-amber-400 to-emerald-500'
                          : 'bg-gradient-to-r from-amber-400 to-orange-400'
                      }`}
                      style={{
                        width: `${
                          total > 0
                            ? Math.max(6, Math.round((score / total) * 100))
                            : 6
                        }%`,
                      }}
                    />
                  </div>

                  {saving && (
                    <p className="mt-3 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                      <Loader2 size={13} className="animate-spin" /> Saving on this
                      device...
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
                          const isSelected = answers[questionIndex] === option;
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

                <button
                  type="button"
                  onClick={handleRetryQuiz}
                  className="flex w-full items-center justify-center gap-2 rounded-full border border-emerald-200 bg-white px-4 py-3.5 text-sm font-bold text-emerald-700 transition-all hover:bg-emerald-50 dark:border-emerald-500/20 dark:bg-slate-900 dark:text-emerald-300 dark:hover:bg-slate-800"
                >
                  <RefreshCw size={16} /> Try again
                </button>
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

            {note && (
              <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-[11px] font-semibold leading-relaxed text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                {note}
              </p>
            )}
          </section>

          <div className="flex items-center justify-center gap-2 rounded-[2rem] border border-white/80 bg-white/80 p-4 text-center shadow-sm backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80">
            <WifiOff size={16} className="text-emerald-500" strokeWidth={2.5} />
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              This course is stored on your device and works without internet.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
