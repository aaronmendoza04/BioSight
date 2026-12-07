'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { createAppSupabaseClient } from '../../utils/supabaseClient';
import { ArrowLeft, BookOpen, FileText, HelpCircle, ChevronRight, CheckCircle2, XCircle, Award, GraduationCap, User, Paperclip, AlertTriangle, Video, MessageCircle } from 'lucide-react';
import ClassChat from '../../components/ClassChat';
import useRealtimeRefresh from '../../hooks/useRealtimeRefresh';

function ClassContent() {
  const searchParams = useSearchParams();
  const classId = searchParams.get('id');
  const router = useRouter();

  const [currentUser, setCurrentUser] = useState(null);
  const [classDetails, setClassDetails] = useState(null);
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeMaterial, setActiveMaterial] = useState(null); 
  const [isSaving, setIsSaving] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);

  // --- MULTI-QUIZ ENGINE STATES ---
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [multiAnswers, setMultiAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState(null);
  const [quizTotal, setQuizTotal] = useState(null);
  const [isReviewMode, setIsReviewMode] = useState(false);

  const [supabase] = useState(() => createAppSupabaseClient());

  useEffect(() => { fetchClassData(); }, [classId]);

  const fetchClassData = async (showLoader = true) => {
    if (!classId) return;
    if (showLoader) setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.push('/login'); return; }
    setCurrentUser(user);
    
    const { data: enrollment } = await supabase.from('class_enrollments').select('*, classes(*)').eq('class_id', classId).eq('user_id', user.id).single();
    if (!enrollment) { alert("You are not enrolled in this class!"); router.push('/dashboard'); return; }
    
    const classInfo = enrollment.classes;
    const { data: educatorData } = await supabase.from('profiles').select('full_name').eq('id', classInfo.educator_id).single();
    classInfo.educatorName = educatorData?.full_name || 'Educator';
    setClassDetails(classInfo);
    
    const { data: modulesData } = await supabase.from('class_modules').select('*, class_materials(*)').eq('class_id', classId).order('created_at', { ascending: true });
    
    const { data: progressData } = await supabase.from('user_progress').select('material_id, is_completed, score, saved_answers').eq('user_id', user.id);
    
    if (modulesData) {
      const sortedModules = modulesData.map(mod => ({
        ...mod,
        class_materials: mod.class_materials.sort((a, b) => new Date(a.created_at) - new Date(b.created_at)).map(mat => {
          const progress = progressData?.find(p => p.material_id === mat.id);
          
          let totalQ = 1;
          try {
            if (mat.type === 'quiz' && mat.content) {
              const parsed = JSON.parse(mat.content);
              totalQ = parsed.items ? parsed.items.length : 1;
            }
          } catch(e) {}

          return {
              ...mat,
              is_completed: progress?.is_completed || false,
              score: progress?.score ?? null,
              saved_answers: progress?.saved_answers || {},
             total_questions: totalQ
          };
        })
      }));
      setModules(sortedModules);
    }
    if (showLoader) setLoading(false);
  };

  useRealtimeRefresh({
    supabase,
    channelName: `student-class-live-${classId}`,
    enabled: Boolean(classId),
    tables: [
      { table: 'classes', filter: `id=eq.${classId}` },
      { table: 'class_enrollments', filter: `class_id=eq.${classId}` },
      { table: 'class_modules', filter: `class_id=eq.${classId}` },
      'class_materials',
      'user_progress',
    ],
    onChange: () => fetchClassData(false),
  });

  const openMaterial = (material) => {
    setActiveMaterial(material);
    if (material.type === 'quiz') { 
      setCurrentQIndex(0);
      
      if (material.is_completed) {
        let loadedAnswers = material.saved_answers || {};
        if (typeof loadedAnswers === 'string') {
          try {
             loadedAnswers = loadedAnswers === '[object Object]' ? {} : JSON.parse(loadedAnswers); 
           } catch(e) { loadedAnswers = {}; }
        }
        
        setMultiAnswers(loadedAnswers);
        setQuizSubmitted(true);
        setQuizScore(material.score);
        setQuizTotal(material.total_questions);
        setIsReviewMode(true);
      } else {
        setMultiAnswers({});
        setQuizSubmitted(false); 
        setQuizScore(null); 
        setIsReviewMode(false);
      }
    }
  };

  const handleLessonComplete = async () => {
    if (!currentUser || !activeMaterial) return;
    setIsSaving(true);
    const { error } = await supabase.from('user_progress').upsert({ user_id: currentUser.id, material_id: activeMaterial.id, is_completed: true, score: null, completed_at: new Date().toISOString() }, { onConflict: 'user_id, material_id' });
    if (!error) fetchClassData(); 
    setIsSaving(false); setActiveMaterial(null);
  };

  const handleFileDownloadAndComplete = async () => {
    if (!currentUser || !activeMaterial) return;
    window.open(activeMaterial.content, '_blank');
    setIsSaving(true);
    const { error } = await supabase.from('user_progress').upsert({ user_id: currentUser.id, material_id: activeMaterial.id, is_completed: true, score: null, completed_at: new Date().toISOString() }, { onConflict: 'user_id, material_id' });
    if (!error) fetchClassData(); 
    setIsSaving(false); setActiveMaterial(null);
  };

  const handleMultiAnswer = (val, enumIndex = null) => {
    if (isReviewMode || quizSubmitted) return;
    
    setMultiAnswers(prev => {
      const newAns = { ...prev };
      if (enumIndex !== null) {
        if (!newAns[currentQIndex]) newAns[currentQIndex] = [];
        newAns[currentQIndex][enumIndex] = val;
      } else {
        newAns[currentQIndex] = val;
      }
      return newAns;
    });
  };

  const submitMultiQuiz = async (quizData) => {
    if (!currentUser || !activeMaterial) return;
    setIsSaving(true); 
    setQuizSubmitted(true);
    
    let score = 0;
    const total = quizData.items ? quizData.items.length : 1;
    setQuizTotal(total);

    if (quizData.items) {
      quizData.items.forEach((item, idx) => {
        const userAns = multiAnswers[idx];
        if (userAns === undefined || userAns === null) return;
        
        if (item.type === 'multiple_choice' || item.type === 'legacy') {
          if (userAns === item.correct_answer || userAns === item.correctIndex) score++;
        } else if (item.type === 'identification') {
          if (typeof userAns === 'string' && userAns.toLowerCase().trim() === item.correct_answer.toLowerCase().trim()) score++;
        } else if (item.type === 'enumeration') {
          if (Array.isArray(userAns)) {
            let correctCount = 0;
            item.correct_answers.forEach(ca => {
              if (userAns.some(ua => ua && ua.toLowerCase().trim() === ca.toLowerCase().trim())) correctCount++;
            });
            if (correctCount === item.correct_answers.length) score++;
          }
        }
      });
    } else {
      const ans = multiAnswers[0];
      if (ans === quizData.correctIndex) { score = 1; setQuizTotal(1); }
    }

    setQuizScore(score);

    const { error } = await supabase.from('user_progress').upsert({
      user_id: currentUser.id, 
      material_id: activeMaterial.id, 
      is_completed: true, 
      score: score, 
      saved_answers: multiAnswers, 
      completed_at: new Date().toISOString()
    }, { onConflict: 'user_id, material_id' });
    
    if (!error) fetchClassData(); 
    setIsSaving(false);
  };

  if (loading) return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-stone-50 dark:bg-slate-950">
      <div className="pointer-events-none absolute left-[-15%] top-[10%] h-[45%] w-[60%] rounded-full bg-emerald-400/15 blur-[120px]" />
      <div className="relative z-10 flex h-20 w-20 items-center justify-center rounded-[1.75rem] border border-emerald-200 bg-white text-emerald-600 shadow-xl shadow-emerald-500/10 dark:border-emerald-500/20 dark:bg-slate-900 dark:text-emerald-400">
        <GraduationCap size={34} className="animate-pulse" strokeWidth={2} />
      </div>
      <p className="relative z-10 mt-5 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">
        BioSight Classroom
      </p>
      <p className="relative z-10 mt-2 text-sm font-medium text-slate-500 dark:text-slate-400">
        Opening your class...
      </p>
    </div>
  );

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-slate-950 pb-32 text-slate-800 dark:text-white relative overflow-x-hidden selection:bg-emerald-500/30">
      <div className="fixed top-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-emerald-400/10 dark:bg-emerald-500/5 blur-[120px] pointer-events-none"></div>

      <header className="sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-white/20 bg-white/70 px-4 py-3.5 backdrop-blur-xl dark:border-slate-800/50 dark:bg-slate-950/70 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button onClick={() => activeMaterial ? setActiveMaterial(null) : router.push('/dashboard')} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/60 text-slate-600 shadow-sm transition-all hover:scale-105 hover:bg-emerald-50 hover:text-emerald-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300"><ArrowLeft size={20} strokeWidth={2.5} /></button>
          <div className="min-w-0">
            <p className="text-[8px] font-black uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
              {activeMaterial ? 'Class material' : 'Student classroom'}
            </p>
            <h1 className="max-w-[190px] truncate text-base font-black tracking-tight text-slate-800 dark:text-white sm:max-w-xs sm:text-lg">{activeMaterial ? activeMaterial.title : classDetails?.name}</h1>
            <p className="truncate text-[9px] font-bold uppercase tracking-wider text-slate-400">{activeMaterial ? (activeMaterial.type === 'lesson' ? 'Reading Mode' : activeMaterial.type === 'file' ? 'Document Mode' : 'Quiz Mode') : `Instructor: ${classDetails?.educatorName}`}</p>
          </div>
        </div>
        <button
          onClick={() => setIsChatOpen(true)}
          className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-emerald-200 bg-white text-emerald-700 shadow-sm transition-all hover:scale-105 hover:bg-emerald-50 dark:border-emerald-500/20 dark:bg-slate-900 dark:text-emerald-300"
          title="Open class group chat"
        >
          <MessageCircle size={18} strokeWidth={2.5} />
          <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-lime-400 dark:border-slate-900" />
        </button>
      </header>

      <main className="relative z-10 mx-auto max-w-3xl px-4 pt-6 sm:px-6 sm:pt-8">
        
        {!activeMaterial && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
            <div className="bg-gradient-to-r from-emerald-600 to-green-600 rounded-[2rem] p-8 text-white shadow-lg shadow-emerald-500/20 relative overflow-hidden">
              <div className="absolute right-0 bottom-0 opacity-20 -mb-4 -mr-4"><GraduationCap size={120} /></div>
              <div className="relative z-10 flex items-center gap-2 mb-3 bg-white/20 w-fit px-3 py-1 rounded-full backdrop-blur-sm border border-white/30"><User size={14} className="text-emerald-50" /><span className="text-xs font-bold text-emerald-50 tracking-wide uppercase">Class by {classDetails?.educatorName}</span></div>
              <h2 className="text-3xl font-black mb-2 relative z-10">Welcome to Class!</h2>
              <p className="font-medium text-emerald-100 relative z-10 max-w-sm">Explore the modules below. Read the lessons and view documents before taking quizzes.</p>
              
              {/* CLASS CHAT + LIVE SESSION */}
              <div className="relative z-10 mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button 
                  onClick={() => setIsChatOpen(true)}
                  className="w-full py-4 bg-white text-emerald-700 rounded-full font-bold text-sm shadow-md transition-all hover:scale-[1.02] hover:bg-emerald-50 flex items-center justify-center gap-2"
                >
                  <MessageCircle size={18} strokeWidth={2.5} /> Class Group Chat
                </button>
                <button 
                  onClick={() => window.open(`https://meet.jit.si/BioSight-Class-${classId}`, '_blank')}
                  className="w-full py-4 bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/30 rounded-full font-bold text-sm shadow-sm transition-colors flex items-center justify-center gap-2"
                >
                  <Video size={18} strokeWidth={2.5} /> Join Live Session
                </button>
              </div>
            </div>

            {modules.length > 0 ? (
              <div className="space-y-6">
                {modules.map((module, idx) => {
                  const total = module.class_materials?.length || 0;
                  const completed = module.class_materials?.filter(m => m.is_completed).length || 0;
                  const isFullyCompleted = total > 0 && completed === total;

                  return (
                    <div key={module.id} className="bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-[2rem] overflow-hidden shadow-sm">
                      <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
                        <div>
                          <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mb-1">Module {idx + 1}</p>
                          <h3 className="text-xl font-black text-slate-800 dark:text-white leading-tight">{module.title}</h3>
                        </div>
                        {isFullyCompleted && <CheckCircle2 size={24} className="text-emerald-500" strokeWidth={2.5} />}
                      </div>
                      
                      <div className="p-3">
                        {module.class_materials?.length > 0 ? (
                          <div className="space-y-2">
                            {module.class_materials.map((mat) => (
                              <button key={mat.id} onClick={() => openMaterial(mat)} className={`w-full text-left flex items-center justify-between p-4 rounded-2xl transition-all group ${mat.is_completed ? 'bg-emerald-50/50 dark:bg-emerald-500/5 border border-emerald-200/50 dark:border-emerald-500/20' : 'bg-slate-50 dark:bg-slate-800/50 hover:bg-white border border-transparent hover:border-emerald-200 dark:hover:border-slate-700'}`}>
                                <div className="flex items-center gap-4">
                                  <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 shadow-sm ${mat.type === 'lesson' ? 'bg-blue-100 text-blue-600' : mat.type === 'file' ? 'bg-orange-100 text-orange-600' : 'bg-purple-100 text-purple-600'}`}>
                                    {mat.type === 'lesson' ? <FileText size={18} /> : mat.type === 'file' ? <Paperclip size={18} /> : <HelpCircle size={18} />}
                                  </div>
                                  <div>
                                    <span className={`font-bold text-sm block ${mat.is_completed ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-800 dark:text-slate-200'}`}>{mat.title}</span>
                                    <span className={`text-[10px] font-bold uppercase tracking-wider ${mat.is_completed ? 'text-emerald-500/70' : 'text-slate-400'}`}>
                                      {mat.is_completed ? (mat.type === 'quiz' ? `Score: ${mat.score} / ${mat.total_questions}` : 'Completed') : mat.type}
                                    </span>
                                  </div>
                                </div>
                                {mat.is_completed ? <CheckCircle2 size={18} className="text-emerald-500" /> : <ChevronRight size={18} className="text-slate-300 group-hover:text-emerald-500 transition-all" />}
                              </button>
                            ))}
                          </div>
                        ) : <p className="text-center text-xs text-slate-400 py-4 italic">No content uploaded yet.</p>}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-16"><BookOpen size={32} className="mx-auto text-slate-400 mb-4" /><h3 className="font-bold mb-1">No Modules Yet</h3></div>
            )}
          </div>
        )}

        {activeMaterial?.type === 'lesson' && (
          <div className="animate-in slide-in-from-right-8 duration-500 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200 dark:border-slate-800 rounded-[2rem] p-6 sm:p-10 shadow-xl">
             <h2 className="text-3xl font-black text-slate-800 dark:text-white mb-8 leading-tight">{activeMaterial.title}</h2>
             <div className="prose prose-slate dark:prose-invert max-w-none prose-p:leading-relaxed">{activeMaterial.content.split('\n').map((p, i) => <p key={i} className="mb-4 text-[15px]">{p}</p>)}</div>
             <button onClick={handleLessonComplete} disabled={isSaving} className="w-full mt-12 py-4 bg-emerald-600 text-white rounded-full font-bold shadow-md flex items-center justify-center gap-2">{isSaving ? 'Saving...' : 'Mark Complete'}</button>
          </div>
        )}

        {activeMaterial?.type === 'file' && (
          <div className="animate-in slide-in-from-right-8 duration-500 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl rounded-[2.5rem] p-8 shadow-xl text-center border border-slate-200 dark:border-slate-800">
             <h2 className="text-2xl font-black mb-6">{activeMaterial.title}</h2>
             <button onClick={handleFileDownloadAndComplete} disabled={isSaving} className="w-full py-4 bg-orange-500 text-white rounded-full font-bold shadow-md flex items-center justify-center gap-2">{isSaving ? 'Processing...' : 'View Document'}</button>
          </div>
        )}

        {activeMaterial?.type === 'quiz' && (
          <div className="animate-in slide-in-from-right-8 duration-500">
            {(() => {
              let quizData;
              try { quizData = JSON.parse(activeMaterial.content); } catch (e) { return <p className="text-rose-500 text-center font-bold">Error loading quiz.</p>; }
              
              if (!quizData.items) {
                  quizData.items = [{ type: 'legacy', question: quizData.question, options: quizData.options, correct_answer: quizData.options[quizData.correctIndex], correctIndex: quizData.correctIndex }];
              }

              if (isReviewMode) {
                  const hasSavedAnswers = Object.keys(multiAnswers).length > 0;
                 return (
                   <div className="space-y-6">
                     <div className="bg-gradient-to-br from-emerald-600 to-green-700 text-white p-6 rounded-[2rem] shadow-lg flex justify-between items-center">
                        <div>
                          <h2 className="text-2xl font-black">Quiz Review</h2>
                          <p className="text-emerald-100 font-medium text-sm mt-1">
                            Final Score: <strong className="text-white text-lg">{quizScore} / {quizTotal}</strong>
                          </p>
                        </div>
                     </div>
                     
                     {!hasSavedAnswers && (
                       <div className="bg-amber-50 text-amber-700 p-4 rounded-xl mb-4 text-sm font-bold flex items-center gap-2">
                         <AlertTriangle size={20} />
                         Note: We couldn&apos;t find your saved answers for this attempt. If you took this quiz before the update, please retake it!
                       </div>
                     )}

                     <div className="space-y-4">
                       {quizData.items.map((q, idx) => {
                         let uAns = multiAnswers[idx] ?? multiAnswers[String(idx)];
                         let displayUserAns = 'No Answer Provided';

                         if (uAns !== undefined && uAns !== null && uAns !== '') {
                           if ((q.type === 'legacy' || q.type === 'multiple_choice') && !isNaN(uAns)) {
                             displayUserAns = q.options[Number(uAns)] || String(uAns);
                           } else if (q.type === 'enumeration') {
                             displayUserAns = Array.isArray(uAns) ? uAns.join(', ') : String(uAns);
                           } else {
                             displayUserAns = String(uAns);
                           }
                         }

                         const isNoAnswer = displayUserAns === 'No Answer Provided';

                         return (
                           <div key={idx} className="bg-white dark:bg-slate-800 p-6 rounded-[2rem] border border-slate-200 dark:border-slate-700 shadow-sm">
                             <h3 className="font-bold text-slate-800 dark:text-white mb-4"><span className="text-emerald-500 mr-2">{idx + 1}.</span> {q.question}</h3>
                             
                             <div className="space-y-3 bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl">
                               <div>
                                 <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Your Answer:</span>
                                 <p className={`text-sm font-bold ${isNoAnswer ? 'text-slate-400 italic' : 'text-slate-700 dark:text-slate-200'}`}>
                                   {displayUserAns}
                                 </p>
                               </div>
                               <div className="h-px w-full bg-slate-200 dark:bg-slate-700"></div>
                               <div>
                                 <span className="text-[10px] uppercase font-bold text-emerald-600 block mb-1">Correct Answer:</span>
                                 <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                                   {q.type === 'enumeration' ? q.correct_answers.join(', ') : (q.correct_answer || q.options[q.correctIndex])}
                                 </p>
                               </div>
                             </div>
                           </div>
                         );
                       })}
                     </div>
                     <button onClick={() => setActiveMaterial(null)} className="w-full py-4 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-white rounded-full font-bold transition-colors">Return to Curriculum</button>
                   </div>
                 );
              }

              const isLast = currentQIndex === quizData.items.length - 1;
              const q = quizData.items[currentQIndex];

              return (
                <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200 dark:border-slate-800 rounded-[2.5rem] p-6 sm:p-8 shadow-xl">
                  
                  {!quizSubmitted ? (
                    <>
                      <div className="flex justify-between items-center mb-6">
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 text-xs font-bold uppercase tracking-widest"><HelpCircle size={14} /> Knowledge Check</div>
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Q {currentQIndex + 1} of {quizData.items.length}</span>
                      </div>
                      
                      <h2 className="text-2xl font-black text-slate-800 dark:text-white leading-tight mb-8">{q.question}</h2>
                      
                      <div className="space-y-3 mb-8">
                        {(q.type === 'multiple_choice' || q.type === 'legacy') && q.options.map((option, idx) => (
                          <button key={idx} onClick={() => handleMultiAnswer(q.type === 'legacy' ? idx : option)} className={`w-full text-left p-5 rounded-2xl border-2 font-bold text-sm sm:text-base transition-all flex items-center justify-between ${multiAnswers[currentQIndex] === (q.type === 'legacy' ? idx : option) ? "border-purple-500 bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-300 shadow-md" : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-purple-300 dark:hover:border-purple-500/50"}`}>
                            <span>{option}</span>
                          </button>
                        ))}
                        
                        {q.type === 'identification' && (
                          <input type="text" value={multiAnswers[currentQIndex] || ''} onChange={(e) => handleMultiAnswer(e.target.value)} placeholder="Type your precise answer here..." className="w-full p-5 border-2 border-slate-200 rounded-2xl text-slate-800 dark:text-white dark:bg-slate-800 font-bold outline-none focus:border-purple-500 focus:bg-purple-50 dark:focus:bg-purple-500/10 transition-colors" />
                        )}

                        {q.type === 'enumeration' && q.correct_answers.map((_, enumIdx) => (
                          <input key={enumIdx} type="text" value={(multiAnswers[currentQIndex] || [])[enumIdx] || ''} onChange={(e) => handleMultiAnswer(e.target.value, enumIdx)} placeholder={`Item ${enumIdx + 1}...`} className="w-full p-4 border-2 border-slate-200 rounded-xl text-slate-800 dark:text-white dark:bg-slate-800 font-bold outline-none focus:border-purple-500 mb-2 transition-colors" />
                        ))}
                      </div>

                      <div className="flex gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                        <button disabled={currentQIndex === 0} onClick={() => setCurrentQIndex(prev => prev - 1)} className="py-4 px-6 bg-slate-100 dark:bg-slate-800 text-slate-500 font-bold rounded-full disabled:opacity-50">Back</button>
                        {isLast ? (
                          <button onClick={() => submitMultiQuiz(quizData)} disabled={isSaving} className="flex-1 py-4 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-full font-bold shadow-md hover:scale-[1.02] transition-all disabled:opacity-50">
                            {isSaving ? 'Submitting...' : 'Submit Answers'}
                          </button>
                        ) : (
                          <button onClick={() => setCurrentQIndex(prev => prev + 1)} className="flex-1 py-4 bg-slate-800 text-white rounded-full font-bold">Next Question</button>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="animate-in zoom-in-95 duration-500 text-center">
                      <div className={`p-8 rounded-3xl mb-6 ${quizScore === quizTotal ? 'bg-emerald-50 border border-emerald-200' : 'bg-rose-50 border border-rose-200'}`}>
                        {quizScore === quizTotal ? <Award size={48} className="mx-auto text-emerald-500 mb-3" /> : <XCircle size={48} className="mx-auto text-rose-500 mb-3" />}
                        <h3 className={`text-2xl font-black mb-1 ${quizScore === quizTotal ? 'text-emerald-700' : 'text-rose-700'}`}>
                          {quizScore === quizTotal ? 'Excellent!' : 'Quiz Complete'}
                        </h3>
                        <p className="text-xl font-bold opacity-80 mt-4">You scored <strong className="text-black dark:text-white text-2xl">{quizScore} / {quizTotal || 1}</strong></p>
                      </div>
                      
                      <div className="flex flex-col sm:flex-row gap-3">
                        <button onClick={() => setIsReviewMode(true)} className="flex-1 py-4 bg-purple-100 text-purple-700 rounded-full font-bold transition-colors hover:bg-purple-200">Review Answers</button>
                        <button onClick={() => setActiveMaterial(null)} className="flex-1 py-4 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-white rounded-full font-bold transition-colors hover:bg-slate-200">Return to Curriculum</button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}
      </main>

      {isChatOpen && (
        <div className="fixed inset-0 z-[150] flex items-end justify-center bg-slate-900/60 p-3 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="w-full max-w-2xl animate-in slide-in-from-bottom-6 duration-300 sm:zoom-in-95">
            <ClassChat
              supabase={supabase}
              classId={classId}
              currentUser={currentUser}
              viewerRole="student"
              onClose={() => setIsChatOpen(false)}
            />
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