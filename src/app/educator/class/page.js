'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { createBrowserClient } from '@supabase/ssr';
import { 
  ArrowLeft, Users, Camera, BookOpen, Sparkles, ShieldCheck, Mail, 
  Trash2, AlertTriangle, FolderPlus, FileText, HelpCircle, Plus, 
  ChevronRight, ChevronUp, ChevronDown, CheckCircle2, BarChart3, Award, Calendar, X, Paperclip, UploadCloud, BrainCircuit, Loader2, Eye, Video,
  MessageCircle, Copy
} from 'lucide-react';
import ClassChat from '../../../components/ClassChat';
import ManualQuizModal from '../../../components/ManualQuizModal';
import useRealtimeRefresh from '../../../hooks/useRealtimeRefresh';
import { getSiteBaseUrl } from '../../../utils/authRedirect';

const AI_QUIZ_TYPES = [
  { id: 'multiple_choice', label: 'Multiple Choice' },
  { id: 'identification', label: 'Identification' },
  { id: 'enumeration', label: 'Enumeration' },
];

function createBlankAiItem(type = 'multiple_choice') {
  if (type === 'identification') {
    return { type, question: '', correct_answer: '' };
  }
  if (type === 'enumeration') {
    return { type, question: '', correct_answers: ['', ''] };
  }
  return {
    type: 'multiple_choice',
    question: '',
    options: ['', '', '', ''],
    correct_answer: '',
  };
}

function cleanAiOption(value) {
  return String(value ?? '')
    .replace(/^\s*[A-Da-d][).:-]\s*/, '')
    .replace(/^\s*\d+[).:-]\s+/, '')
    .trim();
}

function normalizeAiItem(item = {}) {
  const source = item && typeof item === 'object' ? item : {};
  const type = AI_QUIZ_TYPES.some((entry) => entry.id === source.type)
    ? source.type
    : 'multiple_choice';
  const question = typeof source.question === 'string' ? source.question : '';

  if (type === 'multiple_choice') {
    const options = Array.isArray(source.options)
      ? source.options.map(cleanAiOption)
      : [];
    while (options.length < 2) options.push('');

    const rawAnswer =
      typeof source.correct_answer === 'string'
        ? cleanAiOption(source.correct_answer)
        : '';
    const letterIndex = ['a', 'b', 'c', 'd'].indexOf(rawAnswer.toLowerCase());
    const matched =
      options.find(
        (option) => option.trim().toLowerCase() === rawAnswer.toLowerCase()
      ) || (letterIndex >= 0 ? options[letterIndex] : '');

    return {
      type,
      question,
      options,
      correct_answer: matched || rawAnswer,
    };
  }

  if (type === 'identification') {
    const answer =
      typeof source.correct_answer === 'string'
        ? source.correct_answer
        : Array.isArray(source.correct_answers) && source.correct_answers.length
          ? String(source.correct_answers[0] ?? '')
          : '';
    return { type, question, correct_answer: answer };
  }

  const correctAnswers = Array.isArray(source.correct_answers)
    ? source.correct_answers.map((answer) => String(answer ?? ''))
    : [];
  while (correctAnswers.length < 2) correctAnswers.push('');
  return { type, question, correct_answers: correctAnswers };
}

function normalizeAiItems(items) {
  return Array.isArray(items) ? items.map(normalizeAiItem) : [];
}

const STAT_TONES = {
  emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400',
  sky: 'bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400',
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400',
  violet: 'bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400',
};

function ClassStat({ icon: Icon, label, value, tone = 'emerald' }) {
  return (
    <div className="rounded-[1.6rem] border border-white/80 bg-white/90 p-4 text-center shadow-sm backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80 sm:p-5">
      <div className={`mx-auto flex h-9 w-9 items-center justify-center rounded-xl ${STAT_TONES[tone]}`}>
        <Icon size={17} strokeWidth={2.3} />
      </div>
      <p className="mt-2 text-2xl font-black tracking-tight text-slate-800 dark:text-white">
        {value}
      </p>
      <p className="text-[8px] font-black uppercase tracking-wider text-slate-400 sm:text-[9px]">
        {label}
      </p>
    </div>
  );
}

function ClassContent() {
  const searchParams = useSearchParams();
  const classId = searchParams.get('id');
  const router = useRouter();

  // Base State
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState('roster'); 
  const [classDetails, setClassDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copiedClassCode, setCopiedClassCode] = useState(false);

  // Roster State
  const [students, setStudents] = useState([]);
  const [classStats, setClassStats] = useState({ totalScans: 0, totalLessons: 0, totalQuizzes: 0 });

  // Modals State
  const [studentToRemove, setStudentToRemove] = useState(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const [studentReport, setStudentReport] = useState(null);

  // Curriculum State
  const [modules, setModules] = useState([]);
  const [isModuleModalOpen, setIsModuleModalOpen] = useState(false);
  const [isLessonModalOpen, setIsLessonModalOpen] = useState(false);
  const [isQuizModalOpen, setIsQuizModalOpen] = useState(false);
  const [isFileModalOpen, setIsFileModalOpen] = useState(false); 
  const [isAiQuizModalOpen, setIsAiQuizModalOpen] = useState(false);
  const [activeModuleId, setActiveModuleId] = useState(null); 
  const [previewMaterial, setPreviewMaterial] = useState(null);

  // Form States (Standard)
  const [moduleTitle, setModuleTitle] = useState('');
  const [moduleDesc, setModuleDesc] = useState('');
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonContent, setLessonContent] = useState('');
  // File Upload States
  const [fileTitle, setFileTitle] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  // --- AI QUIZ BUILDER STATES ---
  const [aiStep, setAiStep] = useState('config'); // 'config' | 'generating' | 'review'
  const [aiQuizTitle, setAiQuizTitle] = useState('');
  const [aiTopic, setAiTopic] = useState('');
  const [aiSections, setAiSections] = useState([{ id: Date.now(), type: 'multiple_choice', count: 5, difficulty: 'Moderate' }]);
  const [aiGeneratedItems, setAiGeneratedItems] = useState([]);
  const [isSavingAi, setIsSavingAi] = useState(false);
  const [aiReviewError, setAiReviewError] = useState('');

  const [supabase] = useState(() =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    )
  );

  useEffect(() => {
    fetchPageData();
  }, [classId]);

  const fetchPageData = async (showLoader = true) => {
    if (!classId) return;
    if (showLoader) setLoading(true);

    const { data: { user } } = await supabase.auth.getUser();
    setCurrentUser(user);

    const { data: classData, error: classError } = await supabase.from('classes').select('*').eq('id', classId).single();
    if (classError) {
      alert("Class not found.");
      router.push('/educator');
      return;
    }
    setClassDetails(classData);

    const { data: modulesData } = await supabase
      .from('class_modules')
      .select('*, class_materials(*)')
      .eq('class_id', classId)
      .order('created_at', { ascending: true });
      
    if (modulesData) setModules(modulesData);

    const allMaterials = modulesData ? modulesData.flatMap(m => m.class_materials) : [];

    const { data: enrollments } = await supabase.from('class_enrollments').select('user_id, joined_at').eq('class_id', classId);
    
    if (enrollments && enrollments.length > 0) {
      const userIds = enrollments.map(e => e.user_id);
      const { data: profiles } = await supabase.from('profiles').select('id, full_name, email').in('id', userIds);
      const { data: sightings } = await supabase.from('sightings').select('user_id, status').in('user_id', userIds);
      const { data: progress } = await supabase.from('user_progress').select('user_id, material_id, is_completed, score, saved_answers, completed_at').in('user_id', userIds).eq('is_completed', true);

      let globalScans = 0, globalLessons = 0, globalQuizzes = 0;

      const studentData = enrollments.map(enrollee => {
        const profile = profiles?.find(p => p.id === enrollee.user_id);
        const studentSightings = sightings?.filter(s => s.user_id === enrollee.user_id) || [];
        
        const rawProgress = progress?.filter(p => p.user_id === enrollee.user_id) || [];
        const detailedProgress = rawProgress.map(p => {
          const materialDef = allMaterials.find(m => m.id === p.material_id);
          
          let totalQuestions = 1;
          try {
            if (materialDef?.content) {
              const parsed = JSON.parse(materialDef.content);
              totalQuestions = parsed.items ? parsed.items.length : 1;
            }
          } catch(e) {}

          let displayScore = 'Done';
          const pScore = p.score ?? null; 
          
          if (pScore !== null) {
             if (totalQuestions === 1 && pScore === 100) displayScore = "1 / 1";
             else if (totalQuestions === 1 && pScore === 0) displayScore = "0 / 1";
             else if (pScore > totalQuestions && pScore <= 100) displayScore = `${Math.round((pScore / 100) * totalQuestions)} / ${totalQuestions}`;
             else displayScore = `${pScore} / ${totalQuestions}`;
          }

          return { ...p, type: materialDef?.type || 'unknown', title: materialDef?.title || 'Unknown Material', displayScore };
        }).filter(p => p.type !== 'unknown');

        const completedLessons = detailedProgress.filter(p => p.type === 'lesson' || p.type === 'file').length;
        const completedQuizzes = detailedProgress.filter(p => p.type === 'quiz').length;

        globalScans += studentSightings.length;
        globalLessons += completedLessons;
        globalQuizzes += completedQuizzes;

        return {
          id: enrollee.user_id, name: profile?.full_name || 'Student', email: profile?.email || 'N/A', joinedAt: enrollee.joined_at,
          scans: studentSightings.length, verifiedScans: studentSightings.filter(s => s.status === 'Verified').length,
          completedLessons, completedQuizzes, detailedProgress
        };
      });

      setStudents(studentData);
      setClassStats({ totalScans: globalScans, totalLessons: globalLessons, totalQuizzes: globalQuizzes });
    }
    if (showLoader) setLoading(false);
  };

  useRealtimeRefresh({
    supabase,
    channelName: `educator-class-live-${classId}`,
    enabled: Boolean(classId),
    tables: [
      'classes',
      { table: 'class_enrollments', filter: `class_id=eq.${classId}` },
      { table: 'class_modules', filter: `class_id=eq.${classId}` },
      'class_materials',
      'user_progress',
      'sightings',
    ],
    onChange: () => fetchPageData(false),
  });

  const copyClassCode = async () => {
    if (!classDetails?.code) return;
    try {
      await navigator.clipboard.writeText(classDetails.code);
      setCopiedClassCode(true);
      setTimeout(() => setCopiedClassCode(false), 2000);
    } catch {
      setCopiedClassCode(false);
    }
  };

  const executeRemoval = async () => {
    if (!studentToRemove) return;
    setIsRemoving(true);
    const { error } = await supabase.from('class_enrollments').delete().match({ class_id: classId, user_id: studentToRemove.id });
    if (!error) {
      setStudents(students.filter(s => s.id !== studentToRemove.id));
      setStudentToRemove(null);
    }
    setIsRemoving(false);
  };

  const handleCreateModule = async (e) => {
    e.preventDefault();
    const { data, error } = await supabase.from('class_modules').insert([{ class_id: classId, title: moduleTitle, description: moduleDesc }]).select('*, class_materials(*)').single();
    if (!error && data) { setModules([...modules, data]); setIsModuleModalOpen(false); setModuleTitle(''); setModuleDesc(''); }
  };

  const handleCreateLesson = async (e) => {
    e.preventDefault();
    const { data, error } = await supabase.from('class_materials').insert([{ module_id: activeModuleId, type: 'lesson', title: lessonTitle, content: lessonContent }]).select().single();
    if (!error && data) { setModules(modules.map(m => m.id === activeModuleId ? { ...m, class_materials: [...m.class_materials, data] } : m)); setIsLessonModalOpen(false); setLessonTitle(''); setLessonContent(''); }
  };

  const handleManualQuizCreated = (data) => {
    setModules((previousModules) =>
      previousModules.map((module) =>
        module.id === activeModuleId
          ? {
              ...module,
              class_materials: [...(module.class_materials || []), data],
            }
          : module
      )
    );
  };

  const handleUploadFile = async (e) => {
    e.preventDefault();
    if (!selectedFile) return;
    setIsUploading(true);
    const fileExt = selectedFile.name.split('.').pop();
    const fileName = `${Math.random()}.${fileExt}`;
    const filePath = `${classId}/${fileName}`;
    const { error: uploadError } = await supabase.storage.from('class_materials').upload(filePath, selectedFile);
    
    if (!uploadError) {
      const { data: { publicUrl } } = supabase.storage.from('class_materials').getPublicUrl(filePath);
      const { data, error } = await supabase.from('class_materials').insert([{ module_id: activeModuleId, type: 'file', title: fileTitle || selectedFile.name, content: publicUrl }]).select().single();
      if (!error && data) { setModules(modules.map(m => m.id === activeModuleId ? { ...m, class_materials: [...m.class_materials, data] } : m)); setIsFileModalOpen(false); setFileTitle(''); setSelectedFile(null); }
    } else { alert('Error uploading file. Please try again.'); }
    setIsUploading(false);
  };

  const handleAIGenerate = async (e) => {
    e.preventDefault();
    if (!aiTopic.trim()) return alert("Please enter a topic.");
    setAiReviewError('');
    setAiStep('generating');

    // A relative URL works on the web; the deployed origin is used inside the
    // Android WebView, where a relative API path has no server behind it.
    const endpoint = `${getSiteBaseUrl()}/api/generate-quiz`;
    const payload = { topic: aiTopic, sections: aiSections };
    
    try {
      let data;

      // 1. Check if running on Android/iOS
      if (Capacitor.isNativePlatform()) {
        const response = await CapacitorHttp.post({
          url: endpoint,
          headers: { 'Content-Type': 'application/json' },
          data: payload,
        });

        if (response.status !== 200) {
          throw new Error(response.data?.error || `Native HTTP Error ${response.status}`);
        }
        // CapacitorHttp automatically parses JSON responses
        data = response.data; 

      } else {
        // 2. Fallback for Localhost / Vercel Web / PWA
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        
        const contentType = res.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
           throw new Error(`Endpoint returned non-JSON HTML.`);
        }
        
        data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Fetch failed');
      }
      
      // 3. Handle the returned data
      const generatedItems = normalizeAiItems(data?.items);
      if (generatedItems.length > 0) {
        setAiGeneratedItems(generatedItems);
        setAiStep('review');
      } else {
        throw new Error("BioBot returned no quiz questions. Please try again.");
      }

    } catch (err) {
      console.error("Quiz API Error:", err);
      alert(`API Error: ${err.message}`);
      setAiStep('config');
    }
  };  

  const updateAiItem = (index, field, value) => {
    setAiReviewError('');
    setAiGeneratedItems((previous) =>
      previous.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item
      )
    );
  };

  const updateAiOption = (index, optionIndex, value) => {
    setAiReviewError('');
    setAiGeneratedItems((previous) =>
      previous.map((item, itemIndex) => {
        if (itemIndex !== index) return item;

        const oldOption = item.options[optionIndex];
        const nextOptions = item.options.map((option, currentIndex) =>
          currentIndex === optionIndex ? value : option
        );

        return {
          ...item,
          options: nextOptions,
          correct_answer:
            oldOption && item.correct_answer === oldOption
              ? value
              : item.correct_answer,
        };
      })
    );
  };

  const selectAiCorrectOption = (index, optionIndex) => {
    setAiReviewError('');
    setAiGeneratedItems((previous) =>
      previous.map((item, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              correct_answer: item.options[optionIndex] || '',
            }
          : item
      )
    );
  };

  const addAiOption = (index) => {
    setAiReviewError('');
    setAiGeneratedItems((previous) =>
      previous.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, options: [...item.options, ''] }
          : item
      )
    );
  };

  const removeAiOption = (index, optionIndex) => {
    setAiReviewError('');
    setAiGeneratedItems((previous) =>
      previous.map((item, itemIndex) => {
        if (itemIndex !== index || item.options.length <= 2) return item;

        const removedOption = item.options[optionIndex];
        return {
          ...item,
          options: item.options.filter(
            (_, currentIndex) => currentIndex !== optionIndex
          ),
          correct_answer:
            item.correct_answer === removedOption ? '' : item.correct_answer,
        };
      })
    );
  };

  const updateAiEnumerationAnswer = (index, answerIndex, value) => {
    setAiReviewError('');
    setAiGeneratedItems((previous) =>
      previous.map((item, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              correct_answers: item.correct_answers.map((answer, currentIndex) =>
                currentIndex === answerIndex ? value : answer
              ),
            }
          : item
      )
    );
  };

  const addAiEnumerationAnswer = (index) => {
    setAiReviewError('');
    setAiGeneratedItems((previous) =>
      previous.map((item, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              correct_answers: [...item.correct_answers, ''],
            }
          : item
      )
    );
  };

  const removeAiEnumerationAnswer = (index, answerIndex) => {
    setAiReviewError('');
    setAiGeneratedItems((previous) =>
      previous.map((item, itemIndex) => {
        if (itemIndex !== index || item.correct_answers.length <= 2) {
          return item;
        }

        return {
          ...item,
          correct_answers: item.correct_answers.filter(
            (_, currentIndex) => currentIndex !== answerIndex
          ),
        };
      })
    );
  };

  const changeAiItemType = (index, nextType) => {
    setAiReviewError('');
    setAiGeneratedItems((previous) =>
      previous.map((item, itemIndex) => {
        if (itemIndex !== index) return item;

        const question = item.question || '';

        if (nextType === 'multiple_choice') {
          return {
            type: 'multiple_choice',
            question,
            options:
              Array.isArray(item.options) && item.options.length
                ? item.options
                : ['', '', '', ''],
            correct_answer: item.correct_answer || '',
          };
        }

        if (nextType === 'identification') {
          return {
            type: 'identification',
            question,
            correct_answer:
              item.correct_answer ||
              (Array.isArray(item.correct_answers)
                ? item.correct_answers[0] || ''
                : ''),
          };
        }

        return {
          type: 'enumeration',
          question,
          correct_answers:
            Array.isArray(item.correct_answers) && item.correct_answers.length
              ? item.correct_answers
              : item.correct_answer
                ? [item.correct_answer, '']
                : ['', ''],
        };
      })
    );
  };

  const addAiQuestion = (type = 'multiple_choice') => {
    setAiGeneratedItems((previous) => [...previous, createBlankAiItem(type)]);
    setAiReviewError('');
  };

  const removeAiQuestion = (index) => {
    setAiGeneratedItems((previous) =>
      previous.filter((_, itemIndex) => itemIndex !== index)
    );
    setAiReviewError('');
  };

  const moveAiQuestion = (index, direction) => {
    setAiGeneratedItems((previous) => {
      const target = index + direction;
      if (target < 0 || target >= previous.length) return previous;

      const next = [...previous];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const validateAndCleanAiItems = () => {
    if (!aiQuizTitle.trim()) {
      return { error: 'Please enter a quiz title.' };
    }

    if (aiGeneratedItems.length === 0) {
      return { error: 'Add at least one question before publishing.' };
    }

    const cleanedItems = [];

    for (let index = 0; index < aiGeneratedItems.length; index += 1) {
      const item = aiGeneratedItems[index];
      const question = String(item.question || '').trim();

      if (!question) {
        return { error: `Question ${index + 1} needs question text.` };
      }

      if (item.type === 'multiple_choice') {
        const options = (item.options || []).map((option) =>
          String(option || '').trim()
        );

        if (options.length < 2) {
          return {
            error: `Question ${index + 1} needs at least two answer options.`,
          };
        }

        if (options.some((option) => !option)) {
          return {
            error: `Question ${index + 1} has an empty answer option.`,
          };
        }

        const correctAnswer = options.find(
          (option) =>
            option.toLowerCase() ===
            String(item.correct_answer || '').trim().toLowerCase()
        );

        if (!correctAnswer) {
          return {
            error: `Select the correct answer for question ${index + 1}.`,
          };
        }

        cleanedItems.push({
          type: 'multiple_choice',
          question,
          options,
          correct_answer: correctAnswer,
        });
      } else if (item.type === 'identification') {
        const correctAnswer = String(item.correct_answer || '').trim();

        if (!correctAnswer) {
          return {
            error: `Question ${index + 1} needs an identification answer.`,
          };
        }

        cleanedItems.push({
          type: 'identification',
          question,
          correct_answer: correctAnswer,
        });
      } else {
        const acceptedAnswers = Array.from(
          new Set(
            (item.correct_answers || [])
              .map((answer) => String(answer || '').trim())
              .filter(Boolean)
          )
        );

        if (acceptedAnswers.length < 2) {
          return {
            error: `Question ${index + 1} needs at least two accepted answers.`,
          };
        }

        cleanedItems.push({
          type: 'enumeration',
          question,
          correct_answers: acceptedAnswers,
        });
      }
    }

    return { items: cleanedItems };
  };

  const saveAIQuiz = async () => {
    const result = validateAndCleanAiItems();

    if (result.error) {
      setAiReviewError(result.error);
      return;
    }

    if (!result.items?.length) {
      setAiReviewError('Add at least one question before publishing.');
      return;
    }

    setAiReviewError('');
    setIsSavingAi(true);

    const quizContent = JSON.stringify({ items: result.items });
    const { data, error } = await supabase
      .from('class_materials')
      .insert([
        {
          module_id: activeModuleId,
          type: 'quiz',
          title: aiQuizTitle.trim(),
          content: quizContent,
        },
      ])
      .select()
      .single();

    if (!error && data) {
      setModules((previousModules) =>
        previousModules.map((module) =>
          module.id === activeModuleId
            ? {
                ...module,
                class_materials: [
                  ...(module.class_materials || []),
                  data,
                ],
              }
            : module
        )
      );
      setIsAiQuizModalOpen(false);
      setAiStep('config');
      setAiQuizTitle('');
      setAiTopic('');
      setAiGeneratedItems([]);
      setAiReviewError('');
      setAiSections([
        {
          id: Date.now(),
          type: 'multiple_choice',
          count: 5,
          difficulty: 'Moderate',
        },
      ]);
    } else {
      console.error('AI quiz save failed:', error);
      setAiReviewError('The quiz could not be published. Please try again.');
    }

    setIsSavingAi(false);
  };

  if (loading) return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-stone-50 transition-colors duration-500 dark:bg-slate-950">
      <div className="pointer-events-none absolute left-[-15%] top-[10%] h-[45%] w-[60%] rounded-full bg-emerald-400/15 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-[5%] right-[-15%] h-[40%] w-[60%] rounded-full bg-green-500/10 blur-[120px]" />
      <div className="relative z-10 flex h-20 w-20 items-center justify-center rounded-[1.75rem] border border-emerald-200 bg-white text-emerald-600 shadow-xl shadow-emerald-500/10 dark:border-emerald-500/20 dark:bg-slate-900 dark:text-emerald-400">
        <BookOpen size={34} className="animate-pulse" strokeWidth={2} />
      </div>
      <p className="relative z-10 mt-5 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">
        BioSight Educator
      </p>
      <p className="relative z-10 mt-2 text-sm font-medium text-slate-500 dark:text-slate-400">
        Opening your classroom...
      </p>
    </div>
  );

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-slate-950 pb-32 font-sans text-slate-800 dark:text-white relative overflow-x-hidden selection:bg-emerald-500/30">
      
      <div className="fixed top-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-emerald-400/10 dark:bg-emerald-500/5 blur-[120px] pointer-events-none"></div>

      <header className="sticky top-0 z-40 border-b border-white/50 bg-white/75 backdrop-blur-xl dark:border-slate-800/60 dark:bg-slate-950/75">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/educator"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-emerald-200 bg-white/80 text-emerald-700 shadow-sm transition-all hover:scale-105 hover:bg-emerald-50 dark:border-emerald-500/20 dark:bg-slate-900/80 dark:text-emerald-300"
            >
              <ArrowLeft size={19} strokeWidth={2.5} />
            </Link>
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-green-600 text-sm font-black text-white shadow-md shadow-emerald-500/20 sm:h-11 sm:w-11">
                {classDetails?.name?.charAt(0)?.toUpperCase() || 'C'}
              </div>
              <div className="min-w-0">
                <p className="text-[8px] font-black uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
                  Educator classroom
                </p>
                <h1 className="max-w-[180px] truncate text-base font-black tracking-tight text-slate-800 dark:text-white sm:max-w-xs sm:text-lg">
                  {classDetails?.name}
                </h1>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={copyClassCode}
              className={`hidden items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10px] font-black tracking-[0.12em] transition-all sm:inline-flex ${
                copiedClassCode
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300'
              }`}
              title="Copy class code"
            >
              {classDetails?.code}
              {copiedClassCode ? <CheckCircle2 size={12} /> : <Copy size={12} />}
            </button>
            <button
              onClick={() => setActiveTab('chat')}
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-emerald-200 bg-white text-emerald-700 shadow-sm transition-all hover:scale-105 hover:bg-emerald-50 dark:border-emerald-500/20 dark:bg-slate-900 dark:text-emerald-300"
              title="Open class group chat"
            >
              <MessageCircle size={18} strokeWidth={2.4} />
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-lime-400 dark:border-slate-900" />
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-5xl space-y-6 px-4 pt-6 sm:px-6">
        
        <div className="mx-auto grid w-full max-w-2xl grid-cols-4 gap-1 rounded-[1.5rem] border border-white/80 bg-white/80 p-1.5 shadow-lg shadow-slate-200/40 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-black/20">
          <button onClick={() => setActiveTab('roster')} className={`flex items-center justify-center gap-1.5 rounded-[1.1rem] py-2.5 text-[11px] font-black transition-all sm:text-xs ${activeTab === 'roster' ? 'bg-gradient-to-r from-emerald-600 to-green-600 text-white shadow-md shadow-emerald-500/20' : 'text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 dark:text-slate-400 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300'}`}>
            <Users size={15} /> Roster
          </button>
          <button onClick={() => setActiveTab('curriculum')} className={`flex items-center justify-center gap-1.5 rounded-[1.1rem] py-2.5 text-[11px] font-black transition-all sm:text-xs ${activeTab === 'curriculum' ? 'bg-gradient-to-r from-emerald-600 to-green-600 text-white shadow-md shadow-emerald-500/20' : 'text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 dark:text-slate-400 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300'}`}>
            <BookOpen size={15} /> Curriculum
          </button>
          <button onClick={() => setActiveTab('chat')} className={`flex items-center justify-center gap-1.5 rounded-[1.1rem] py-2.5 text-[11px] font-black transition-all sm:text-xs ${activeTab === 'chat' ? 'bg-gradient-to-r from-emerald-600 to-green-600 text-white shadow-md shadow-emerald-500/20' : 'text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 dark:text-slate-400 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300'}`}>
            <MessageCircle size={15} /> Chat
          </button>
          <button onClick={() => setActiveTab('live')} className={`flex items-center justify-center gap-1.5 rounded-[1.1rem] py-2.5 text-[11px] font-black transition-all sm:text-xs ${activeTab === 'live' ? 'bg-gradient-to-r from-emerald-600 to-green-600 text-white shadow-md shadow-emerald-500/20' : 'text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 dark:text-slate-400 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300'}`}>
            <Video size={15} /> Live
          </button>
        </div>

        {/* ROSTER TAB */}
        {activeTab === 'roster' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
              <ClassStat icon={Users} label="Students" value={students.length} tone="emerald" />
              <ClassStat icon={Camera} label="Total Scans" value={classStats.totalScans} tone="sky" />
              <ClassStat icon={BookOpen} label="Lessons Read" value={classStats.totalLessons} tone="violet" />
              <ClassStat icon={Award} label="Quizzes Passed" value={classStats.totalQuizzes} tone="amber" />
            </div>

            <div className="rounded-[2.25rem] border border-white/80 bg-white/90 p-5 shadow-xl shadow-slate-200/40 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-black/20 sm:p-6">
              <div className="mb-5 flex items-end justify-between gap-3">
                <div>
                  <p className="text-[9px] font-black uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
                    Your learners
                  </p>
                  <h2 className="flex items-center gap-2 text-lg font-black tracking-tight text-slate-800 dark:text-white">
                    <Sparkles className="text-emerald-500" size={19} /> Class Roster
                  </h2>
                </div>
                <span className="shrink-0 rounded-full bg-emerald-50 px-3 py-1.5 text-[10px] font-black text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                  {students.length} learner{students.length === 1 ? '' : 's'}
                </span>
              </div>
              {students.length > 0 ? (
                <div className="space-y-3">
                  {students.map((student) => (
                    <div key={student.id} className="flex flex-col justify-between gap-4 rounded-[1.75rem] border border-slate-100 bg-slate-50/80 p-4 transition-all hover:border-emerald-200 hover:bg-white hover:shadow-md dark:border-slate-700/50 dark:bg-slate-800/50 dark:hover:border-emerald-500/30 dark:hover:bg-slate-800 md:flex-row md:items-center group">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-green-600 flex items-center justify-center text-white text-lg font-black shadow-sm shrink-0">
                          {student.name.charAt(0)}
                        </div>
                        <div>
                          <h3 className="font-bold text-sm leading-tight text-slate-800 dark:text-white">{student.name}</h3>
                          <p className="text-[10px] font-medium text-slate-500 flex items-center gap-1 mt-1"><Mail size={10} /> {student.email}</p>
                        </div>
                      </div>
                      
                      <div className="flex flex-wrap items-center gap-4 md:gap-6 justify-end pl-16 md:pl-0">
                        <div className="flex gap-4 text-center mr-2">
                          <div>
                            <p className="text-xs font-black text-emerald-600 dark:text-emerald-400">{student.scans}</p>
                            <span className="text-[8px] font-bold text-slate-500 uppercase">Scans</span>
                          </div>
                          <div className="w-px h-6 bg-slate-200 dark:bg-slate-700 mt-1"></div>
                          <div>
                            <p className="text-xs font-black text-sky-600 dark:text-sky-400">{student.completedLessons}</p>
                            <span className="text-[8px] font-bold text-slate-500 uppercase">Lessons</span>
                          </div>
                          <div className="w-px h-6 bg-slate-200 dark:bg-slate-700 mt-1"></div>
                          <div>
                            <p className="text-xs font-black text-violet-600 dark:text-violet-400">{student.completedQuizzes}</p>
                            <span className="text-[8px] font-bold text-slate-500 uppercase">Quizzes</span>
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <button onClick={() => setStudentReport(student)} className="w-10 h-10 rounded-full flex items-center justify-center bg-sky-50 dark:bg-sky-500/10 text-sky-600 dark:text-sky-400 hover:bg-sky-100 hover:scale-110 transition-all shadow-sm" title="View student report">
                            <BarChart3 size={18} strokeWidth={2.5} />
                          </button>
                          <button onClick={() => setStudentToRemove(student)} className="w-10 h-10 rounded-full flex items-center justify-center bg-rose-50 dark:bg-rose-500/10 text-rose-500 hover:bg-rose-100 hover:scale-110 transition-all shadow-sm" title="Remove from class">
                            <Trash2 size={18} strokeWidth={2.5} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="relative overflow-hidden rounded-[1.75rem] border border-dashed border-emerald-200 bg-emerald-50/50 px-6 py-10 text-center dark:border-emerald-500/20 dark:bg-emerald-500/5">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[1.5rem] bg-white text-emerald-500 shadow-sm dark:bg-slate-900">
                    <Users size={30} />
                  </div>
                  <h3 className="mt-4 text-base font-black text-slate-800 dark:text-white">
                    No students yet
                  </h3>
                  <p className="mx-auto mt-1 max-w-xs text-xs font-medium leading-relaxed text-slate-500 dark:text-slate-400">
                    Share class code{' '}
                    <button
                      onClick={copyClassCode}
                      className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 font-black tracking-[0.12em] text-emerald-700 shadow-sm dark:bg-slate-800 dark:text-emerald-300"
                    >
                      {classDetails?.code}
                      {copiedClassCode ? <CheckCircle2 size={10} /> : <Copy size={10} />}
                    </button>{' '}
                    with your learners. New students appear here and join the group
                    chat automatically.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* CURRICULUM TAB */}
        {activeTab === 'curriculum' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
            <div className="flex flex-col gap-4 rounded-[2.25rem] border border-white/80 bg-white/90 p-5 shadow-sm backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/80 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
                  <BookOpen size={21} strokeWidth={2.4} />
                </div>
                <div>
                  <p className="text-[9px] font-black uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
                    Curriculum builder
                  </p>
                  <h2 className="text-lg font-black tracking-tight text-slate-800 dark:text-white">
                    Class Materials
                  </h2>
                  <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Lessons, files, and quizzes added here are only visible to this class.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModuleModalOpen(true)}
                className="flex shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 px-5 py-3 text-xs font-bold text-white shadow-md shadow-emerald-500/20 transition-all hover:scale-[1.02]"
              >
                <FolderPlus size={16} /> New Module
              </button>
            </div>

            {modules.length > 0 ? (
              <div className="space-y-4">
                {modules.map((module, idx) => (
                  <div
                    key={module.id}
                    className="overflow-hidden rounded-[2rem] border border-white/80 bg-white/90 shadow-lg shadow-slate-200/30 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-black/20"
                  >
                    <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-emerald-50/40 p-5 dark:border-slate-800 dark:from-slate-800/60 dark:to-emerald-500/5">
                      <div className="flex min-w-0 gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-xs font-black text-emerald-600 shadow-sm dark:bg-slate-900 dark:text-emerald-400">
                          {String(idx + 1).padStart(2, '0')}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[9px] font-black uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
                            Module {idx + 1}
                          </p>
                          <h3 className="truncate text-lg font-black leading-tight tracking-tight text-slate-800 dark:text-white">
                            {module.title}
                          </h3>
                          {module.description && (
                            <p className="mt-0.5 line-clamp-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                              {module.description}
                            </p>
                          )}
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-white px-3 py-1.5 text-[9px] font-black text-slate-500 shadow-sm dark:bg-slate-800 dark:text-slate-300">
                        {module.class_materials?.length || 0} item{module.class_materials?.length === 1 ? '' : 's'}
                      </span>
                    </div>

                    <div className="space-y-2 p-4">
                      {module.class_materials?.length > 0 ? (
                        module.class_materials.map((mat) => (
                          <button
                            key={mat.id}
                            onClick={() => setPreviewMaterial(mat)}
                            className="group flex w-full items-center gap-3 rounded-2xl border border-slate-100 bg-white p-3 text-left transition-all hover:border-emerald-200 hover:bg-emerald-50/40 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-emerald-500/30 dark:hover:bg-emerald-500/5"
                          >
                            <div
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                                mat.type === 'lesson'
                                  ? 'bg-sky-50 text-sky-500 dark:bg-sky-500/10 dark:text-sky-400'
                                  : mat.type === 'file'
                                    ? 'bg-orange-50 text-orange-500 dark:bg-orange-500/10 dark:text-orange-400'
                                    : 'bg-violet-50 text-violet-500 dark:bg-violet-500/10 dark:text-violet-400'
                              }`}
                            >
                              {mat.type === 'lesson' ? (
                                <FileText size={15} />
                              ) : mat.type === 'file' ? (
                                <Paperclip size={15} />
                              ) : (
                                <HelpCircle size={15} />
                              )}
                            </div>
                            <span className="flex-1 truncate text-sm font-bold text-slate-700 transition-colors group-hover:text-emerald-700 dark:text-slate-200 dark:group-hover:text-emerald-300">
                              {mat.title}
                            </span>
                            <span className="flex shrink-0 items-center gap-1 rounded-full bg-slate-50 px-2.5 py-1 text-[8px] font-black uppercase tracking-wider text-slate-400 group-hover:bg-white group-hover:text-emerald-600 dark:bg-slate-900 dark:text-slate-500">
                              <Eye size={11} /> Preview
                            </span>
                          </button>
                        ))
                      ) : (
                        <div className="rounded-2xl border border-dashed border-slate-200 py-6 text-center text-xs font-medium italic text-slate-400 dark:border-slate-700">
                          No lessons, files, or quizzes in this module yet.
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 border-t border-slate-100 p-4 pt-3 dark:border-slate-800 sm:grid-cols-4">
                      <button
                        onClick={() => {
                          setActiveModuleId(module.id);
                          setIsLessonModalOpen(true);
                        }}
                        className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-50 py-2.5 text-[10px] font-bold text-slate-600 transition-colors hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                      >
                        <Plus size={13} /> Text Lesson
                      </button>
                      <button
                        onClick={() => {
                          setActiveModuleId(module.id);
                          setIsFileModalOpen(true);
                        }}
                        className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-50 py-2.5 text-[10px] font-bold text-slate-600 transition-colors hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                      >
                        <Paperclip size={13} /> Add File
                      </button>
                      <button
                        onClick={() => {
                          setActiveModuleId(module.id);
                          setIsQuizModalOpen(true);
                        }}
                        className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-50 py-2.5 text-[10px] font-bold text-slate-600 transition-colors hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                      >
                        <HelpCircle size={13} /> Manual Quiz
                      </button>
                      <button
                        onClick={() => {
                          setActiveModuleId(module.id);
                          setIsAiQuizModalOpen(true);
                          setAiStep('config');
                        }}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 py-2.5 text-[10px] font-bold text-emerald-700 shadow-sm transition-colors hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20"
                      >
                        <Sparkles size={13} /> AI Builder
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="relative overflow-hidden rounded-[2.25rem] border border-white/80 bg-white/90 p-10 text-center shadow-lg shadow-slate-200/30 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-black/20 sm:p-14">
                <div className="pointer-events-none absolute left-1/2 top-0 h-40 w-40 -translate-x-1/2 rounded-full bg-emerald-300/20 blur-3xl" />
                <div className="relative z-10 mx-auto flex h-20 w-20 items-center justify-center rounded-[1.75rem] border border-emerald-100 bg-emerald-50 text-emerald-500 dark:border-emerald-500/20 dark:bg-emerald-500/10">
                  <BookOpen size={34} strokeWidth={2} />
                </div>
                <h3 className="relative z-10 mt-5 text-xl font-black tracking-tight text-slate-800 dark:text-white">
                  Curriculum is empty
                </h3>
                <p className="relative z-10 mx-auto mt-2 max-w-sm text-sm font-medium leading-relaxed text-slate-500 dark:text-slate-400">
                  Create your first module, then add a lesson, document, or AI-generated
                  quiz for your students.
                </p>
                <button
                  onClick={() => setIsModuleModalOpen(true)}
                  className="relative z-10 mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/20 transition-all hover:scale-[1.02]"
                >
                  <FolderPlus size={17} /> Create First Module
                </button>
              </div>
            )}
          </div>
        )}

        {/* CLASS CHAT TAB */}
        {activeTab === 'chat' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-4">
            <div className="flex items-center gap-3 rounded-[2rem] border border-white/80 bg-white/80 p-4 shadow-sm backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/80">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
                <MessageCircle size={21} strokeWidth={2.5} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[9px] font-black uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
                  One conversation for the whole class
                </p>
                <h2 className="text-lg font-black tracking-tight text-slate-800 dark:text-white">
                  Class Group Chat
                </h2>
                <p className="mt-0.5 text-[10px] font-medium leading-relaxed text-slate-500 dark:text-slate-400">
                  Every student in this roster is already here. New students join automatically.
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-emerald-50 px-3 py-1.5 text-[10px] font-black text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                {students.length + 1} members
              </span>
            </div>

            <ClassChat
              supabase={supabase}
              classId={classId}
              currentUser={currentUser}
              memberCount={students.length + 1}
              viewerRole="educator"
            />
          </div>
        )}

        {/* LIVE CLASS TAB (DIRECT LINK) */}
        {activeTab === 'live' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
            <div className="relative overflow-hidden rounded-[2.25rem] bg-gradient-to-br from-emerald-950 via-emerald-800 to-green-600 p-7 text-center text-white shadow-xl shadow-emerald-900/20 sm:p-10">
              <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-lime-300/20 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-20 left-1/4 h-48 w-48 rounded-full bg-emerald-300/15 blur-3xl" />
              <div className="relative z-10 mx-auto flex h-20 w-20 items-center justify-center rounded-[1.75rem] border border-white/20 bg-white/10 shadow-lg backdrop-blur-md">
                <Video size={36} strokeWidth={2.2} />
              </div>
              <p className="relative z-10 mt-5 text-[9px] font-black uppercase tracking-[0.18em] text-emerald-200/80">
                Face-to-face learning
              </p>
              <h2 className="relative z-10 mt-1 text-2xl font-black tracking-tight">
                Host a Live Session
              </h2>
              <p className="relative z-10 mx-auto mt-2 max-w-md text-sm font-medium leading-relaxed text-emerald-100/90">
                Open your dedicated classroom to share your screen, present
                documents, and talk with students in real time.
              </p>

              <div className="relative z-10 mt-7 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  onClick={() =>
                    window.open(
                      `https://meet.jit.si/BioSight-Class-${classId}`,
                      '_blank'
                    )
                  }
                  className="rounded-full bg-white py-3.5 text-sm font-black text-emerald-800 shadow-lg shadow-emerald-950/20 transition-all hover:scale-[1.02] hover:bg-emerald-50"
                >
                  Open Live Classroom
                </button>
                <button
                  onClick={() => setActiveTab('chat')}
                  className="flex items-center justify-center gap-2 rounded-full border border-white/25 bg-white/15 py-3.5 text-sm font-bold text-white backdrop-blur-md transition-colors hover:bg-white/25"
                >
                  <MessageCircle size={17} /> Open Class Chat
                </button>
              </div>

              <p className="relative z-10 mt-4 flex items-center justify-center gap-1.5 text-[9px] font-bold uppercase tracking-wider text-emerald-200/70">
                <Sparkles size={11} /> Chat stays available before and after the call
              </p>
            </div>
          </div>
        )}
      </main>

      {/* MODALS */}
      {/* TEACHER MATERIAL PREVIEW MODAL */}
      {previewMaterial && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl animate-in zoom-in-95 duration-300 overflow-hidden">
            
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50 shrink-0">
              <h3 className="font-black text-xl flex items-center gap-2 text-slate-800 dark:text-white">
                {previewMaterial.type === 'lesson' ? <FileText className="text-blue-500" /> : previewMaterial.type === 'file' ? <Paperclip className="text-orange-500" /> : <HelpCircle className="text-purple-500" />}
                {previewMaterial.title} Preview
              </h3>
              <button onClick={() => setPreviewMaterial(null)} className="text-slate-400 hover:text-slate-600 bg-slate-200 dark:bg-slate-700 rounded-full p-2"><X size={16} strokeWidth={2.5} /></button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 bg-white dark:bg-slate-900">
              {previewMaterial.type === 'quiz' ? (
                (() => {
                  let qData;
                  try { qData = JSON.parse(previewMaterial.content); } catch(e) { return <p>Error parsing quiz.</p>; }
                  
                  if (!qData.items) qData.items = [{ type: 'legacy', question: qData.question, options: qData.options, correct_answer: qData.options[qData.correctIndex] }];

                  return (
                    <div className="space-y-6">
                      {qData.items.map((item, idx) => (
                        <div key={idx} className="bg-slate-50 dark:bg-slate-800/50 p-5 rounded-[1.5rem] border border-slate-100 dark:border-slate-700 shadow-sm">
                          <p className="font-bold text-slate-800 dark:text-white mb-4"><span className="text-purple-600 mr-1">{idx+1}.</span> {item.question}</p>
                          
                          {(item.type === 'multiple_choice' || item.type === 'legacy') && (
                             <div className="space-y-2">
                               {item.options.map((opt, oIdx) => (
                                 <div key={oIdx} className={`p-3 rounded-xl border text-sm font-bold ${opt === item.correct_answer ? 'bg-emerald-100 border-emerald-300 text-emerald-800' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'}`}>
                                   {opt} {opt === item.correct_answer && <CheckCircle2 size={16} className="inline ml-2 text-emerald-600" />}
                                 </div>
                               ))}
                             </div>
                          )}

                          {item.type === 'identification' && (
                             <div className="p-3 bg-emerald-100 border border-emerald-300 rounded-xl text-emerald-800 font-bold text-sm">
                               Correct Answer: {item.correct_answer}
                             </div>
                          )}

                          {item.type === 'enumeration' && (
                             <div className="p-3 bg-emerald-100 border border-emerald-300 rounded-xl text-emerald-800 font-bold text-sm">
                               Accepted Answers: {item.correct_answers.join(', ')}
                             </div>
                          )}
                        </div>
                      ))}
                    </div>
                  );
                })()
              ) : previewMaterial.type === 'lesson' ? (
                <div className="prose prose-slate dark:prose-invert max-w-none text-sm">{previewMaterial.content}</div>
              ) : (
                <div className="text-center py-10">
                   <Paperclip size={48} className="mx-auto text-slate-300 mb-4" />
                   <a href={previewMaterial.content} target="_blank" className="text-emerald-600 font-bold hover:underline">Click here to download/view the file</a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Roster Report Modal - FIXED Z-INDEX & FRACTION SCORING */}
      {studentReport && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-300">
          <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl relative animate-in zoom-in-95 duration-300 border border-white/20 dark:border-slate-800 overflow-hidden">
            
            <div className="bg-slate-50 dark:bg-slate-800/50 p-6 sm:p-8 border-b border-slate-100 dark:border-slate-800 relative shrink-0">
              <button onClick={() => setStudentReport(null)} className="absolute top-6 right-6 w-8 h-8 flex items-center justify-center bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-300 rounded-full hover:bg-slate-300 transition-colors">
                <X size={16} strokeWidth={2.5} />
              </button>
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-2xl font-black shadow-md">
                  {studentReport.name.charAt(0)}
                </div>
                <div>
                  <h3 className="font-black text-2xl text-slate-800 dark:text-white leading-tight">{studentReport.name}</h3>
                  <p className="text-xs font-medium text-slate-500 mt-1 flex items-center gap-1">
                    <Calendar size={12} /> Joined {new Date(studentReport.joinedAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-6 sm:p-8 overflow-y-auto space-y-8 flex-1">
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Performance Overview</h4>
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-100 dark:border-emerald-500/20 p-4 rounded-2xl text-center">
                    <span className="block text-2xl font-black text-emerald-600 dark:text-emerald-400">{studentReport.scans}</span>
                    <span className="text-[9px] font-bold text-emerald-600/70 dark:text-emerald-400/70 uppercase mt-1">Species Scanned</span>
                  </div>
                  <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20 p-4 rounded-2xl text-center">
                    <span className="block text-2xl font-black text-blue-600 dark:text-blue-400">{studentReport.completedLessons}</span>
                    <span className="text-[9px] font-bold text-blue-600/70 dark:text-blue-400/70 uppercase mt-1">Lessons Read</span>
                  </div>
                  <div className="bg-purple-50 dark:bg-purple-500/10 border border-purple-100 dark:border-purple-500/20 p-4 rounded-2xl text-center">
                    <span className="block text-2xl font-black text-purple-600 dark:text-purple-400">{studentReport.completedQuizzes}</span>
                    <span className="text-[9px] font-bold text-purple-600/70 dark:text-purple-400/70 uppercase mt-1">Quizzes Passed</span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Completed Materials</h4>
                {studentReport.detailedProgress?.length > 0 ? (
                  <div className="space-y-2">
                    {studentReport.detailedProgress.map((prog, i) => (
                      <div key={i} className="flex items-center justify-between p-4 rounded-2xl border border-slate-100 dark:border-slate-700/50 bg-white dark:bg-slate-800">
                        <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                            prog.type === 'lesson' ? 'bg-blue-50 text-blue-500 dark:bg-blue-500/10 dark:text-blue-400' : prog.type === 'file' ? 'bg-orange-50 text-orange-500 dark:bg-orange-500/10 dark:text-orange-400' : 'bg-purple-50 text-purple-500 dark:bg-purple-500/10 dark:text-purple-400'
                          }`}>
                            {prog.type === 'lesson' ? <FileText size={18} /> : prog.type === 'file' ? <Paperclip size={18} /> : <HelpCircle size={18} />}
                          </div>
                          <div>
                            <p className="font-bold text-sm text-slate-800 dark:text-white leading-tight mb-0.5">{prog.title}</p>
                            <p className="text-[10px] text-slate-400 font-medium">Completed on {new Date(prog.completed_at || Date.now()).toLocaleDateString()}</p>
                          </div>
                        </div>
                        {prog.type === 'quiz' && (
                          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-100 dark:border-emerald-500/20 rounded-full text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                            <Award size={14} /> {prog.displayScore}
                          </div>
                        )}
                        {(prog.type === 'lesson' || prog.type === 'file') && (
                          <div className="px-3 py-1.5 bg-slate-100 dark:bg-slate-700 rounded-full text-slate-500 dark:text-slate-300 font-bold text-[10px] uppercase">
                            <CheckCircle2 size={12} className="inline mr-1" /> Read
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">
                    <p className="text-sm font-medium text-slate-500">This student has not completed any curriculum materials yet.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Roster Remove Modal */}
      {studentToRemove && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] w-full max-w-sm p-8 text-center shadow-2xl animate-in zoom-in-95">
            <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-4 border border-rose-100"><AlertTriangle size={32} /></div>
            <h3 className="font-black text-xl mb-2">Remove Student?</h3>
            <p className="text-sm text-slate-500 mb-6">Remove <strong>{studentToRemove.name}</strong> from this class?</p>
            <div className="flex flex-col gap-3">
              <button onClick={executeRemoval} disabled={isRemoving} className="w-full py-3.5 bg-rose-500 text-white rounded-full font-bold text-sm shadow-md">{isRemoving ? 'Removing...' : 'Yes, Remove'}</button>
              <button onClick={() => setStudentToRemove(null)} className="w-full py-3.5 bg-slate-100 text-slate-600 rounded-full font-bold text-sm">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Create Module Modal */}
      {isModuleModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] w-full max-w-sm p-6 shadow-2xl animate-in zoom-in-95">
            <h3 className="font-black text-xl mb-4">New Module</h3>
            <form onSubmit={handleCreateModule} className="space-y-4">
              <input type="text" placeholder="Module Title (e.g. Intro to Ecosystems)" required value={moduleTitle} onChange={(e) => setModuleTitle(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 text-sm font-bold outline-none focus:border-emerald-500" />
              <textarea placeholder="Short description..." value={moduleDesc} onChange={(e) => setModuleDesc(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 text-sm font-medium outline-none focus:border-emerald-500 h-24 resize-none" />
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setIsModuleModalOpen(false)} className="flex-1 py-3 bg-slate-100 dark:bg-slate-800 rounded-full text-sm font-bold">Cancel</button>
                <button type="submit" className="flex-1 py-3 bg-emerald-600 text-white rounded-full text-sm font-bold">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Lesson Modal */}
      {isLessonModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] w-full max-w-md p-6 shadow-2xl animate-in zoom-in-95">
            <h3 className="font-black text-xl mb-4 flex items-center gap-2"><FileText className="text-blue-500"/> Add Lesson</h3>
            <form onSubmit={handleCreateLesson} className="space-y-4">
              <input type="text" placeholder="Lesson Title" required value={lessonTitle} onChange={(e) => setLessonTitle(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 text-sm font-bold outline-none focus:border-emerald-500" />
              <textarea placeholder="Write your lesson content here..." required value={lessonContent} onChange={(e) => setLessonContent(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 text-sm font-medium outline-none focus:border-emerald-500 h-40 resize-none" />
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setIsLessonModalOpen(false)} className="flex-1 py-3 bg-slate-100 dark:bg-slate-800 rounded-full text-sm font-bold">Cancel</button>
                <button type="submit" className="flex-1 py-3 bg-emerald-600 text-white rounded-full text-sm font-bold">Save Lesson</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add File Modal */}
      {isFileModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] w-full max-w-sm p-6 shadow-2xl animate-in zoom-in-95">
            <h3 className="font-black text-xl mb-4 flex items-center gap-2"><Paperclip className="text-orange-500"/> Upload Document</h3>
            <form onSubmit={handleUploadFile} className="space-y-4">
              <input type="text" placeholder="Title (e.g. Chapter 1 PDF)" required value={fileTitle} onChange={(e) => setFileTitle(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 text-sm font-bold outline-none focus:border-orange-500" />
              
              <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-6 text-center hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors relative cursor-pointer">
                <UploadCloud size={32} className="mx-auto text-slate-400 mb-2" />
                <p className="text-sm font-bold text-slate-600 dark:text-slate-300">{selectedFile ? selectedFile.name : 'Click to browse file'}</p>
                <p className="text-[10px] text-slate-400 mt-1">PDF, Word, PPT, Excel</p>
                <input type="file" required onChange={(e) => setSelectedFile(e.target.files[0])} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx" />
              </div>
              
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setIsFileModalOpen(false)} className="flex-1 py-3 bg-slate-100 dark:bg-slate-800 rounded-full text-sm font-bold">Cancel</button>
                <button type="submit" disabled={isUploading || !selectedFile} className="flex-1 py-3 bg-orange-500 text-white rounded-full text-sm font-bold disabled:opacity-50 shadow-md shadow-orange-500/20">
                  {isUploading ? 'Uploading...' : 'Save File'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Manual Quiz Modal */}
      {isQuizModalOpen && (
        <ManualQuizModal
          supabase={supabase}
          moduleId={activeModuleId}
          onClose={() => setIsQuizModalOpen(false)}
          onCreated={handleManualQuizCreated}
        />
      )}

      {/* AI QUIZ BUILDER MODAL */}
      {isAiQuizModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl animate-in zoom-in-95 duration-300 border border-slate-100 dark:border-slate-800 overflow-hidden">
            
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
              <h3 className="font-black text-xl flex items-center gap-2 text-emerald-600"><BrainCircuit /> AI Quiz Builder</h3>
              <button onClick={() => setIsAiQuizModalOpen(false)} className="text-slate-400 hover:text-slate-600"><X size={20} strokeWidth={2.5} /></button>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              
              {aiStep === 'config' && (
                <form onSubmit={handleAIGenerate} className="space-y-6">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Quiz Title</label>
                    <input required type="text" value={aiQuizTitle} onChange={(e) => setAiQuizTitle(e.target.value)} placeholder="e.g. Ecosystems Assessment" className="w-full p-4 border border-slate-200 dark:border-slate-700 rounded-2xl bg-white dark:bg-slate-800 text-sm font-bold outline-none focus:border-emerald-500" />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Core Topic</label>
                    <input required type="text" value={aiTopic} onChange={(e) => setAiTopic(e.target.value)} placeholder="e.g. Tamaraw Conservation and Habitat" className="w-full p-4 border border-slate-200 dark:border-slate-700 rounded-2xl bg-white dark:bg-slate-800 text-sm font-bold outline-none focus:border-emerald-500" />
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-3">
                      <label className="block text-xs font-bold text-slate-500 uppercase">Test Sections</label>
                      <button type="button" onClick={() => setAiSections([...aiSections, { id: Date.now(), type: 'multiple_choice', count: 5, difficulty: 'Moderate' }])} className="text-xs font-bold text-emerald-600 flex items-center gap-1 bg-emerald-50 px-2 py-1 rounded-md hover:bg-emerald-100"><Plus size={12} /> Add Section</button>
                    </div>
                    <div className="space-y-3">
                      {aiSections.map((sec, i) => (
                        <div key={sec.id} className="flex gap-2 items-center bg-slate-50 dark:bg-slate-800/50 p-3 rounded-2xl border border-slate-100 dark:border-slate-700">
                          <select value={sec.type} onChange={(e) => { const s=[...aiSections]; s[i].type=e.target.value; setAiSections(s); }} className="flex-1 p-2.5 rounded-xl border border-slate-200 outline-none text-xs font-bold">
                            <option value="multiple_choice">Multiple Choice</option>
                            <option value="identification">Identification</option>
                            <option value="enumeration">Enumeration</option>
                          </select>
                          <input type="number" min="1" max="20" value={sec.count} onChange={(e) => { const s=[...aiSections]; s[i].count=e.target.value; setAiSections(s); }} className="w-16 p-2.5 rounded-xl border border-slate-200 outline-none text-xs font-bold text-center" />
                          <select value={sec.difficulty} onChange={(e) => { const s=[...aiSections]; s[i].difficulty=e.target.value; setAiSections(s); }} className="w-28 p-2.5 rounded-xl border border-slate-200 outline-none text-xs font-bold">
                            <option value="Easy">Easy</option><option value="Moderate">Moderate</option><option value="Hard">Hard</option>
                          </select>
                          <button type="button" onClick={() => setAiSections(aiSections.filter(s => s.id !== sec.id))} className="w-8 h-8 flex items-center justify-center text-rose-500 hover:bg-rose-50 rounded-xl"><Trash2 size={16} /></button>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  <button type="submit" className="w-full py-4 bg-gradient-to-r from-emerald-600 to-green-600 text-white rounded-full font-bold text-sm shadow-md hover:scale-[1.02] transition-all flex items-center justify-center gap-2"><Sparkles size={18} /> Generate with BioBot AI</button>
                </form>
              )}

              {aiStep === 'generating' && (
                <div className="flex flex-col items-center justify-center py-20">
                  <Loader2 size={48} className="animate-spin text-emerald-500 mb-4" />
                  <h3 className="font-bold text-lg">BioBot is generating your quiz...</h3>
                  <p className="text-sm text-slate-500">Cross-referencing ecosystem data.</p>
                </div>
              )}

              {aiStep === 'review' && (
                <div className="space-y-5">
                  <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-lime-50/60 p-4 dark:border-emerald-500/20 dark:from-emerald-500/10 dark:to-lime-500/5">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm dark:bg-slate-900 dark:text-emerald-300">
                        <Sparkles size={18} />
                      </div>
                      <div>
                        <p className="text-sm font-black text-emerald-900 dark:text-emerald-100">
                          Editable AI draft
                        </p>
                        <p className="mt-0.5 text-xs font-medium leading-relaxed text-emerald-700/80 dark:text-emerald-300/80">
                          Edit questions, options, correct answers, or question
                          types. Nothing is published until you press
                          <span className="font-black"> Publish Quiz</span>.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 ml-1 block text-[9px] font-black uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                      Quiz Title
                    </label>
                    <input
                      type="text"
                      value={aiQuizTitle}
                      onChange={(event) => setAiQuizTitle(event.target.value)}
                      placeholder="e.g. Ecosystems Assessment"
                      className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-sm font-bold text-slate-800 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">
                      {aiGeneratedItems.length} question
                      {aiGeneratedItems.length === 1 ? '' : 's'} in this draft
                    </p>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[8px] font-black uppercase tracking-wider text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                      Not published yet
                    </span>
                  </div>

                  {aiGeneratedItems.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center dark:border-slate-700">
                      <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
                        This draft has no questions.
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Add a question below before publishing.
                      </p>
                    </div>
                  )}

                  {aiGeneratedItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="flex h-8 min-w-8 items-center justify-center rounded-xl bg-emerald-50 px-2 text-[10px] font-black text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                            Q{idx + 1}
                          </span>
                          <select
                            value={item.type}
                            onChange={(event) =>
                              changeAiItemType(idx, event.target.value)
                            }
                            className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-[10px] font-black uppercase tracking-wide text-slate-600 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                          >
                            {AI_QUIZ_TYPES.map((type) => (
                              <option key={type.id} value={type.id}>
                                {type.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveAiQuestion(idx, -1)}
                            disabled={idx === 0}
                            className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-emerald-600 disabled:opacity-25 dark:hover:bg-slate-700"
                            aria-label={`Move question ${idx + 1} up`}
                          >
                            <ChevronUp size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveAiQuestion(idx, 1)}
                            disabled={idx === aiGeneratedItems.length - 1}
                            className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-emerald-600 disabled:opacity-25 dark:hover:bg-slate-700"
                            aria-label={`Move question ${idx + 1} down`}
                          >
                            <ChevronDown size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeAiQuestion(idx)}
                            className="flex h-8 w-8 items-center justify-center rounded-xl text-rose-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                            aria-label={`Delete question ${idx + 1}`}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>

                      <textarea
                        value={item.question}
                        onChange={(event) =>
                          updateAiItem(idx, 'question', event.target.value)
                        }
                        placeholder="Question text"
                        className="h-20 w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm font-bold text-slate-800 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />

                      {item.type === 'multiple_choice' && (
                        <div className="space-y-2 rounded-2xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-900/40">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[9px] font-black uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                              Answer options
                            </p>
                            <button
                              type="button"
                              onClick={() => addAiOption(idx)}
                              className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[8px] font-black uppercase tracking-wider text-emerald-700 shadow-sm transition hover:bg-emerald-50 dark:bg-slate-800 dark:text-emerald-300"
                            >
                              <Plus size={10} /> Add option
                            </button>
                          </div>

                          {item.options.map((option, optionIndex) => {
                            const isCorrect = Boolean(
                              option && item.correct_answer === option
                            );

                            return (
                              <div
                                key={optionIndex}
                                className="flex items-center gap-2"
                              >
                                <input
                                  type="radio"
                                  name={`ai-correct-${idx}`}
                                  checked={isCorrect}
                                  onChange={() =>
                                    selectAiCorrectOption(idx, optionIndex)
                                  }
                                  className="h-4 w-4 shrink-0 accent-emerald-600"
                                  aria-label={`Mark option ${optionIndex + 1} correct`}
                                />
                                <span className="w-4 shrink-0 text-[10px] font-black text-slate-400">
                                  {String.fromCharCode(65 + optionIndex)}.
                                </span>
                                <input
                                  type="text"
                                  value={option}
                                  onChange={(event) =>
                                    updateAiOption(
                                      idx,
                                      optionIndex,
                                      event.target.value
                                    )
                                  }
                                  placeholder={`Option ${optionIndex + 1}`}
                                  className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                                />
                                {isCorrect && (
                                  <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-1 text-[7px] font-black uppercase tracking-wider text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                                    Correct
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    removeAiOption(idx, optionIndex)
                                  }
                                  disabled={item.options.length <= 2}
                                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-300 transition hover:bg-rose-50 hover:text-rose-500 disabled:opacity-25 dark:hover:bg-rose-500/10"
                                  aria-label={`Remove option ${optionIndex + 1}`}
                                >
                                  <X size={13} />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {item.type === 'identification' && (
                        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-3 dark:border-emerald-500/20 dark:bg-emerald-500/5">
                          <label className="mb-1.5 block text-[9px] font-black uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-300">
                            Correct Answer
                          </label>
                          <input
                            type="text"
                            value={item.correct_answer}
                            onChange={(event) =>
                              updateAiItem(
                                idx,
                                'correct_answer',
                                event.target.value
                              )
                            }
                            placeholder="e.g. Tamaraw"
                            className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-800 outline-none focus:border-emerald-500 dark:border-emerald-500/30 dark:bg-slate-900 dark:text-white"
                          />
                          <p className="mt-1.5 text-[9px] font-medium text-emerald-700/70 dark:text-emerald-300/70">
                            Student answers are checked without case
                            sensitivity.
                          </p>
                        </div>
                      )}

                      {item.type === 'enumeration' && (
                        <div className="space-y-2 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-3 dark:border-emerald-500/20 dark:bg-emerald-500/5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[9px] font-black uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-300">
                              Accepted Answers
                            </p>
                            <button
                              type="button"
                              onClick={() => addAiEnumerationAnswer(idx)}
                              className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[8px] font-black uppercase tracking-wider text-emerald-700 shadow-sm transition hover:bg-emerald-100 dark:bg-slate-800 dark:text-emerald-300"
                            >
                              <Plus size={10} /> Add answer
                            </button>
                          </div>

                          {item.correct_answers.map(
                            (answer, answerIndex) => (
                              <div
                                key={answerIndex}
                                className="flex items-center gap-2"
                              >
                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[9px] font-black text-emerald-600 shadow-sm dark:bg-slate-800 dark:text-emerald-300">
                                  {answerIndex + 1}
                                </span>
                                <input
                                  type="text"
                                  value={answer}
                                  onChange={(event) =>
                                    updateAiEnumerationAnswer(
                                      idx,
                                      answerIndex,
                                      event.target.value
                                    )
                                  }
                                  placeholder={`Accepted answer ${answerIndex + 1}`}
                                  className="min-w-0 flex-1 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-emerald-500 dark:border-emerald-500/30 dark:bg-slate-900 dark:text-white"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    removeAiEnumerationAnswer(
                                      idx,
                                      answerIndex
                                    )
                                  }
                                  disabled={item.correct_answers.length <= 2}
                                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-300 transition hover:bg-rose-50 hover:text-rose-500 disabled:opacity-25 dark:hover:bg-rose-500/10"
                                  aria-label={`Remove accepted answer ${answerIndex + 1}`}
                                >
                                  <X size={13} />
                                </button>
                              </div>
                            )
                          )}
                        </div>
                      )}
                    </div>
                  ))}

                  <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 p-3 dark:border-slate-700 dark:bg-slate-800/40">
                    <p className="mb-2 text-[9px] font-black uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                      Add another question
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {AI_QUIZ_TYPES.map((type) => (
                        <button
                          key={type.id}
                          type="button"
                          onClick={() => addAiQuestion(type.id)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[9px] font-black uppercase tracking-wide text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300"
                        >
                          <Plus size={12} /> {type.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {aiReviewError && (
                    <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-bold text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                      <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                      <span>{aiReviewError}</span>
                    </div>
                  )}

                  <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 dark:border-slate-800 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => {
                        setAiStep('config');
                        setAiReviewError('');
                      }}
                      className="flex-1 rounded-full bg-slate-100 py-4 text-sm font-bold text-slate-600 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                      Discard &amp; Restart
                    </button>
                    <button
                      type="button"
                      onClick={saveAIQuiz}
                      disabled={isSavingAi}
                      className="flex flex-1 items-center justify-center gap-2 rounded-full bg-emerald-600 py-4 text-sm font-bold text-white shadow-md transition hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {isSavingAi ? (
                        'Publishing...'
                      ) : (
                        <>
                          <CheckCircle2 size={18} /> Publish Quiz
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <ClassContent />
    </Suspense>
  );
}