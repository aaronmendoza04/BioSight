'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ListChecks,
  ListOrdered,
  Loader2,
  Plus,
  TextCursorInput,
  X,
} from 'lucide-react';

const QUIZ_TYPES = [
  {
    id: 'multiple_choice',
    label: 'Multiple Choice',
    icon: ListChecks,
  },
  {
    id: 'identification',
    label: 'Identification',
    icon: TextCursorInput,
  },
  {
    id: 'enumeration',
    label: 'Enumeration',
    icon: ListOrdered,
  },
];

const inputClass =
  'w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-800 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800';

export default function ManualQuizModal({
  supabase,
  moduleId,
  onClose,
  onCreated,
}) {
  const [quizTitle, setQuizTitle] = useState('');
  const [quizType, setQuizType] = useState('multiple_choice');
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '', '', '']);
  const [answerIndex, setAnswerIndex] = useState(0);
  const [identificationAnswer, setIdentificationAnswer] = useState('');
  const [enumerationAnswers, setEnumerationAnswers] = useState(['', '']);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!quizTitle.trim()) {
      setError('Please enter a quiz title.');
      return;
    }

    if (!question.trim()) {
      setError('Please enter a quiz question.');
      return;
    }

    let quizItem;

    if (quizType === 'multiple_choice') {
      const cleanOptions = options.map((option) => option.trim());

      if (cleanOptions.some((option) => !option)) {
        setError('Please fill in all four answer options.');
        return;
      }

      quizItem = {
        type: 'multiple_choice',
        question: question.trim(),
        options: cleanOptions,
        correct_answer: cleanOptions[answerIndex],
      };
    } else if (quizType === 'identification') {
      if (!identificationAnswer.trim()) {
        setError('Please enter the correct identification answer.');
        return;
      }

      quizItem = {
        type: 'identification',
        question: question.trim(),
        correct_answer: identificationAnswer.trim(),
      };
    } else {
      const acceptedAnswers = Array.from(
        new Set(
          enumerationAnswers.map((answer) => answer.trim()).filter(Boolean)
        )
      );

      if (acceptedAnswers.length < 2) {
        setError('Please add at least two accepted answers.');
        return;
      }

      quizItem = {
        type: 'enumeration',
        question: question.trim(),
        correct_answers: acceptedAnswers,
      };
    }

    setSaving(true);

    const { data, error: saveError } = await supabase
      .from('class_materials')
      .insert([
        {
          module_id: moduleId,
          type: 'quiz',
          title: quizTitle.trim(),
          content: JSON.stringify({ items: [quizItem] }),
        },
      ])
      .select()
      .single();

    if (saveError) {
      console.error('Manual quiz save failed:', saveError);
      setError('The quiz could not be saved. Please try again.');
      setSaving(false);
      return;
    }

    onCreated(data);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-900/60 p-3 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-[2.25rem] border border-white/20 bg-white shadow-2xl animate-in slide-in-from-bottom-6 duration-300 dark:border-slate-800 dark:bg-slate-900 sm:zoom-in-95">
        <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-emerald-950 via-emerald-800 to-green-600 p-5 text-white">
          <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-lime-300/20 blur-3xl" />
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/20 bg-white/10 backdrop-blur-md">
                <ListChecks size={22} strokeWidth={2.5} />
              </div>
              <div>
                <p className="text-[8px] font-black uppercase tracking-[0.18em] text-emerald-200/80">
                  Manual quiz builder
                </p>
                <h3 className="text-lg font-black tracking-tight">Add a Quiz</h3>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20"
              aria-label="Close quiz builder"
            >
              <X size={17} strokeWidth={2.5} />
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto p-5"
        >
          <div className="space-y-1.5">
            <label className="ml-1 text-[9px] font-black uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
              Quiz Title
            </label>
            <input
              type="text"
              value={quizTitle}
              onChange={(event) => setQuizTitle(event.target.value)}
              placeholder="e.g. Tamaraw Quiz"
              className={inputClass}
            />
          </div>

          <div>
            <p className="mb-2 ml-1 text-[9px] font-black uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
              Quiz Type
            </p>
            <div className="grid grid-cols-3 gap-2">
              {QUIZ_TYPES.map((type) => {
                const Icon = type.icon;
                const selected = quizType === type.id;

                return (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => {
                      setQuizType(type.id);
                      setError('');
                    }}
                    className={`flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-2xl border px-2 py-3 text-center transition-all ${
                      selected
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-700 shadow-sm dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-300'
                        : 'border-slate-200 bg-slate-50 text-slate-500 hover:border-emerald-200 hover:bg-emerald-50/50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    <Icon size={18} strokeWidth={2.4} />
                    <span className="text-[10px] font-black leading-tight">
                      {type.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="ml-1 text-[9px] font-black uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
              Question
            </label>
            <textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder={
                quizType === 'multiple_choice'
                  ? 'What is the...'
                  : quizType === 'identification'
                    ? 'Identify the...'
                    : 'List the...'
              }
              className={`${inputClass} h-20 resize-none`}
            />
          </div>

          {quizType === 'multiple_choice' && (
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/50">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[9px] font-black uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                  Answer Options
                </p>
                <span className="rounded-full bg-emerald-50 px-2 py-1 text-[8px] font-black uppercase tracking-wider text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                  Pick the correct one
                </span>
              </div>

              {options.map((option, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="correctAnswer"
                    checked={answerIndex === index}
                    onChange={() => setAnswerIndex(index)}
                    className="h-4 w-4 shrink-0 text-emerald-600 accent-emerald-600"
                    aria-label={`Mark option ${index + 1} correct`}
                  />
                  <input
                    type="text"
                    value={option}
                    onChange={(event) => {
                      const nextOptions = [...options];
                      nextOptions[index] = event.target.value;
                      setOptions(nextOptions);
                    }}
                    placeholder={`Option ${index + 1}`}
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  {answerIndex === index && (
                    <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-1 text-[8px] font-black uppercase text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                      Correct
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}

          {quizType === 'identification' && (
            <div className="space-y-1.5 rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 dark:border-emerald-500/20 dark:bg-emerald-500/5">
              <label className="ml-1 flex items-center gap-1.5 text-[9px] font-black uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 size={12} /> Correct Answer
              </label>
              <input
                type="text"
                value={identificationAnswer}
                onChange={(event) =>
                  setIdentificationAnswer(event.target.value)
                }
                placeholder="e.g. Tamaraw"
                className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-3 text-sm font-bold text-slate-800 outline-none transition focus:border-emerald-500 dark:border-emerald-500/30 dark:bg-slate-900 dark:text-white"
              />
              <p className="ml-1 text-[9px] font-medium leading-relaxed text-emerald-700/70 dark:text-emerald-300/70">
                Student answers are checked without case sensitivity. Spelling
                must match.
              </p>
            </div>
          )}

          {quizType === 'enumeration' && (
            <div className="space-y-2 rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 dark:border-emerald-500/20 dark:bg-emerald-500/5">
              <div className="flex items-center justify-between gap-2">
                <label className="ml-1 flex items-center gap-1.5 text-[9px] font-black uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 size={12} /> Accepted Answers
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setEnumerationAnswers([...enumerationAnswers, ''])
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-emerald-700 shadow-sm transition hover:bg-emerald-100 dark:bg-slate-800 dark:text-emerald-300"
                >
                  <Plus size={11} /> Add answer
                </button>
              </div>

              {enumerationAnswers.map((answer, index) => (
                <div key={index} className="flex items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[9px] font-black text-emerald-600 shadow-sm dark:bg-slate-800 dark:text-emerald-300">
                    {index + 1}
                  </span>
                  <input
                    type="text"
                    value={answer}
                    onChange={(event) => {
                      const nextAnswers = [...enumerationAnswers];
                      nextAnswers[index] = event.target.value;
                      setEnumerationAnswers(nextAnswers);
                    }}
                    placeholder={`Accepted answer ${index + 1}`}
                    className="flex-1 rounded-xl border border-emerald-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-emerald-500 dark:border-emerald-500/30 dark:bg-slate-900 dark:text-white"
                  />
                  {enumerationAnswers.length > 2 && (
                    <button
                      type="button"
                      onClick={() =>
                        setEnumerationAnswers(
                          enumerationAnswers.filter(
                            (_, answerIndex) => answerIndex !== index
                          )
                        )
                      }
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-500 transition hover:bg-rose-100 dark:bg-rose-500/10"
                      aria-label={`Remove answer ${index + 1}`}
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              ))}

              <p className="ml-1 text-[9px] font-medium leading-relaxed text-emerald-700/70 dark:text-emerald-300/70">
                Students must provide every accepted answer to earn the point.
              </p>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-[11px] font-semibold leading-relaxed text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400">
              <AlertTriangle size={15} className="mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          <div className="flex gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-full bg-slate-100 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 py-3 text-sm font-bold text-white shadow-md shadow-emerald-500/20 transition hover:scale-[1.02] disabled:scale-100 disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Saving...
                </>
              ) : (
                <>
                  <CheckCircle2 size={16} /> Save Quiz
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
