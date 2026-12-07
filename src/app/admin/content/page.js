'use client';

import React, { useState, useEffect } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import {
  Plus, BrainCircuit, FileText, Trash2, FolderPlus, X, BookOpen, Layers,
  Sparkles, HelpCircle, ArrowRight,
} from 'lucide-react';
import {
  AdminPageHeader, AdminCard, StatCard, EmptyState, Modal, Field, inputClass,
  primaryButtonClass, subtleButtonClass,
} from '../../../components/admin/AdminUI';

export default function ContentManagement() {
  // Modal States
  const [isModuleModalOpen, setIsModuleModalOpen] = useState(false);
  const [isLessonModalOpen, setIsLessonModalOpen] = useState(false);
  const [isQuizModalOpen, setIsQuizModalOpen] = useState(false);

  // Data States
  const [selectedLessonId, setSelectedLessonId] = useState('');
  const [modules, setModules] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(false);

  // Quiz Batch State
  const [questions, setQuestions] = useState([{ question: '', opt1: '', opt2: '', opt3: '', correct_opt: '' }]);

  const [supabase] = useState(() =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    )
  );

  const refreshData = async () => {
    const { data: moduleData } = await supabase.from('modules').select('*').order('order');
    setModules(moduleData || []);
    const { data: lessonData } = await supabase.from('lessons').select('*').order('created_at', { ascending: false });
    setLessons(lessonData || []);
  };

  useEffect(() => {
    refreshData();
  }, []);

  // --- 1. HANDLE ADD/DELETE MODULE ---
  const handleAddModule = async (e) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.target);
    const { error } = await supabase.from('modules').insert([
      {
        title: formData.get('module_title'),
        description: formData.get('module_desc'),
        icon: formData.get('module_icon') || '🐠',
        order: modules.length + 1,
      },
    ]);
    setLoading(false);
    if (!error) {
      setIsModuleModalOpen(false);
      refreshData();
    } else alert('Error: ' + error.message);
  };

  const handleDeleteModule = async (id) => {
    if (!window.confirm('⚠️ Are you sure? Deleting this module will PERMANENTLY delete all lessons and quizzes inside it!')) return;
    setLoading(true);
    const { error } = await supabase.from('modules').delete().eq('id', id);
    setLoading(false);
    if (!error) refreshData();
    else alert('Error: ' + error.message);
  };

  // --- 2. HANDLE SAVE/DELETE LESSON ---
  const handleSaveLesson = async (e) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.target);
    const { error } = await supabase.from('lessons').insert([
      {
        title: formData.get('title'),
        content: formData.get('content'),
        module_id: formData.get('module_id'),
        category: 'Education',
      },
    ]);
    setLoading(false);
    if (!error) {
      setIsLessonModalOpen(false);
      refreshData();
    } else alert('Error: ' + error.message);
  };

  const handleDeleteLesson = async (id) => {
    if (!window.confirm('Are you sure you want to delete this lesson and its quizzes?')) return;
    setLoading(true);
    const { error } = await supabase.from('lessons').delete().eq('id', id);
    setLoading(false);
    if (!error) refreshData();
    else alert('Error: ' + error.message);
  };

  // --- 3. HANDLE SAVE QUIZ BATCH ---
  const handleQuestionChange = (index, field, value) => {
    const newQuestions = [...questions];
    newQuestions[index][field] = value;
    setQuestions(newQuestions);
  };

  const handleSaveQuiz = async (e) => {
    e.preventDefault();
    setLoading(true);
    const quizInserts = questions.map((q) => ({
      lesson_id: selectedLessonId,
      question: q.question,
      options: [q.opt1, q.opt2, q.opt3],
      correct_answer: q.correct_opt,
    }));
    const { error } = await supabase.from('quizzes').insert(quizInserts);
    setLoading(false);
    if (!error) {
      setIsQuizModalOpen(false);
      setQuestions([{ question: '', opt1: '', opt2: '', opt3: '', correct_opt: '' }]);
      alert(`Successfully added ${questions.length} questions! 🧠`);
    } else alert('Error: ' + error.message);
  };

  return (
    <div className="space-y-6 pb-10">
      <AdminPageHeader
        icon={BookOpen}
        eyebrow="Learning content"
        title="Content Manager"
        description="Shape the BioSight Academy curriculum — modules, lessons, and quiz batches."
        toneName="violet"
        actions={
          <>
            <button onClick={() => setIsModuleModalOpen(true)} className={subtleButtonClass}>
              <FolderPlus size={16} /> Add module
            </button>
            <button onClick={() => setIsQuizModalOpen(true)} className={subtleButtonClass}>
              <BrainCircuit size={16} /> Quiz batch
            </button>
            <button onClick={() => setIsLessonModalOpen(true)} className={primaryButtonClass}>
              <Plus size={17} /> New lesson
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard icon={Layers} label="Active modules" value={modules.length} toneName="violet" />
        <StatCard icon={BookOpen} label="Published lessons" value={lessons.length} toneName="emerald" />
        <StatCard icon={Sparkles} label="Curriculum status" value="Live" hint="Visible to learners" toneName="blue" />
      </div>

      {/* Modules */}
      {modules.length > 0 && (
        <AdminCard className="p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2">
            <Layers size={15} className="text-violet-500" />
            <h2 className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">Active modules</h2>
          </div>
          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {modules.map((m) => (
              <div
                key={m.id}
                className="group flex shrink-0 items-center gap-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 py-2.5 pl-3 pr-1.5 transition hover:border-violet-200 hover:bg-violet-50/50"
              >
                <span className="text-lg leading-none">{m.icon}</span>
                <span className="whitespace-nowrap text-sm font-bold text-slate-700">{m.title}</span>
                <button
                  onClick={() => handleDeleteModule(m.id)}
                  className="rounded-lg p-1.5 text-slate-300 transition hover:bg-rose-50 hover:text-rose-500"
                  title="Delete module"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </AdminCard>
      )}

      {/* Lessons */}
      <div>
        <div className="mb-3 flex items-center gap-2 px-1">
          <BookOpen size={15} className="text-emerald-500" />
          <h2 className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">Published lessons</h2>
        </div>

        {lessons.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No lessons published yet"
            description="Create your first lesson and assign it to a learning module."
            action={
              <button onClick={() => setIsLessonModalOpen(true)} className={primaryButtonClass}>
                <Plus size={16} /> Create lesson
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {lessons.map((lesson) => {
              const moduleName = modules.find((m) => m.id === lesson.module_id)?.title || 'Unknown Module';
              return (
                <AdminCard
                  key={lesson.id}
                  hover
                  className="group flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-50 to-lime-50 text-emerald-600 ring-1 ring-emerald-100">
                      <FileText size={19} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-black text-slate-800">{lesson.title}</h3>
                      <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-violet-600">
                        <Layers size={9} /> {moduleName}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 sm:opacity-70 sm:transition-opacity sm:group-hover:opacity-100">
                    <button
                      onClick={() => {
                        setSelectedLessonId(lesson.id);
                        setIsQuizModalOpen(true);
                      }}
                      className="flex items-center gap-1.5 rounded-xl bg-violet-50 px-3 py-2 text-[11px] font-bold text-violet-600 transition hover:bg-violet-100"
                    >
                      <BrainCircuit size={13} /> Add questions
                    </button>
                    <button
                      onClick={() => handleDeleteLesson(lesson.id)}
                      className="rounded-xl p-2 text-slate-300 transition hover:bg-rose-50 hover:text-rose-500"
                      title="Delete lesson"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </AdminCard>
              );
            })}
          </div>
        )}
      </div>

      {/* 1. Module modal */}
      <Modal
        open={isModuleModalOpen}
        onClose={() => setIsModuleModalOpen(false)}
        icon={FolderPlus}
        title="New learning module"
        subtitle="Group related lessons under one theme"
        size="sm"
        footer={
          <button
            type="submit"
            form="module-form"
            disabled={loading}
            className="w-full rounded-2xl bg-gradient-to-r from-emerald-600 to-green-600 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-500/20 transition hover:from-emerald-500 hover:to-green-500 disabled:opacity-60"
          >
            {loading ? 'Creating...' : 'Create module'}
          </button>
        }
      >
        <form id="module-form" onSubmit={handleAddModule} className="space-y-4">
          <Field label="Module title">
            <input name="module_title" placeholder="e.g. Coral Reefs" className={inputClass} required />
          </Field>
          <Field label="Icon emoji" hint="Shown on the learner-facing academy cards">
            <input name="module_icon" placeholder="e.g. 🐠" className={inputClass} />
          </Field>
          <Field label="Brief description">
            <textarea name="module_desc" rows="3" placeholder="What will explorers learn here?" className={`${inputClass} resize-none`} />
          </Field>
        </form>
      </Modal>

      {/* 2. Lesson modal */}
      <Modal
        open={isLessonModalOpen}
        onClose={() => setIsLessonModalOpen(false)}
        icon={FileText}
        title="Create new lesson"
        subtitle="Publish reading content into an existing module"
        size="md"
        footer={
          <button
            type="submit"
            form="lesson-form"
            disabled={loading}
            className="w-full rounded-2xl bg-gradient-to-r from-emerald-600 to-green-600 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-500/20 transition hover:from-emerald-500 hover:to-green-500 disabled:opacity-60"
          >
            {loading ? 'Saving...' : 'Save lesson'}
          </button>
        }
      >
        <form id="lesson-form" onSubmit={handleSaveLesson} className="space-y-4">
          <Field label="Lesson title">
            <input name="title" placeholder="Lesson title" className={inputClass} required />
          </Field>
          <Field label="Assign to module">
            <select name="module_id" className={inputClass} required>
              <option value="">Select module</option>
              {modules.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.icon} {m.title}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Lesson content">
            <textarea name="content" rows="7" placeholder="Write the lesson content..." className={`${inputClass} resize-none`} required />
          </Field>
        </form>
      </Modal>

      {/* 3. Quiz batch modal */}
      <Modal
        open={isQuizModalOpen}
        onClose={() => setIsQuizModalOpen(false)}
        icon={HelpCircle}
        title="Add quiz batch"
        subtitle="Attach multiple questions to a lesson in one go"
        size="lg"
        footer={
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={() => setQuestions([...questions, { question: '', opt1: '', opt2: '', opt3: '', correct_opt: '' }])}
              className="w-full rounded-2xl bg-slate-100 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-200"
            >
              + Add another question
            </button>
            <button
              type="submit"
              form="quiz-form"
              disabled={loading || !selectedLessonId}
              className="w-full rounded-2xl bg-gradient-to-r from-violet-600 to-purple-600 py-3 text-sm font-bold text-white shadow-lg shadow-violet-500/20 transition hover:from-violet-500 hover:to-purple-500 disabled:opacity-50"
            >
              {loading ? 'Saving...' : 'Save all questions'}
            </button>
          </div>
        }
      >
        <form id="quiz-form" onSubmit={handleSaveQuiz} className="space-y-4">
          <Field label="Target lesson">
            <select
              value={selectedLessonId}
              onChange={(e) => setSelectedLessonId(e.target.value)}
              className={inputClass}
              required
            >
              <option value="">Select target lesson</option>
              {lessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title}
                </option>
              ))}
            </select>
          </Field>

          <div className="space-y-4">
            {questions.map((q, index) => (
              <div key={index} className="relative space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between">
                  <h4 className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-[10px] text-white">
                      {index + 1}
                    </span>
                    Question
                  </h4>
                  {questions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setQuestions(questions.filter((_, i) => i !== index))}
                      className="rounded-lg p-1.5 text-slate-300 transition hover:bg-rose-50 hover:text-rose-500"
                      title="Remove question"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
                <input
                  placeholder="Question text"
                  value={q.question}
                  onChange={(e) => handleQuestionChange(index, 'question', e.target.value)}
                  className={inputClass}
                  required
                />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <input placeholder="Choice 1" value={q.opt1} onChange={(e) => handleQuestionChange(index, 'opt1', e.target.value)} className={inputClass} required />
                  <input placeholder="Choice 2" value={q.opt2} onChange={(e) => handleQuestionChange(index, 'opt2', e.target.value)} className={inputClass} required />
                  <input placeholder="Choice 3" value={q.opt3} onChange={(e) => handleQuestionChange(index, 'opt3', e.target.value)} className={inputClass} required />
                </div>
                <input
                  placeholder="Exact correct answer"
                  value={q.correct_opt}
                  onChange={(e) => handleQuestionChange(index, 'correct_opt', e.target.value)}
                  className="w-full rounded-2xl border border-emerald-200 bg-white px-4 py-2.5 text-sm font-bold text-emerald-900 outline-none transition placeholder:font-medium placeholder:text-emerald-500/50 focus:border-emerald-400 focus:ring-4 focus:ring-emerald-500/10"
                  required
                />
              </div>
            ))}
          </div>
        </form>
      </Modal>
    </div>
  );
}
