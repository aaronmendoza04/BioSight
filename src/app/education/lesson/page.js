'use client';

import { useEffect, useState, Suspense } from 'react';
import { createAppSupabaseClient } from '../../../utils/supabaseClient';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, BookOpen, BrainCircuit, Trophy, CheckCircle2, XCircle, Sparkles, Award } from 'lucide-react';

function LessonContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  const router = useRouter();

  const [lesson, setLesson] = useState(null);
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showQuiz, setShowQuiz] = useState(false);

  // Progress & Quiz State
  const [userAnswers, setUserAnswers] = useState({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [quizResults, setQuizResults] = useState({ score: 0, total: 0, xpEarned: 0 });

  // States for One-Time Take & Review
  const [hasCompleted, setHasCompleted] = useState(false);
  const [isReviewMode, setIsReviewMode] = useState(false);
  const [previousScore, setPreviousScore] = useState(0);

  const [supabase] = useState(() => createAppSupabaseClient());

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;
      const { data: { user } } = await supabase.auth.getUser();
      
      const { data: lessonData } = await supabase.from('lessons').select('*').eq('id', id).single();
      setLesson(lessonData);
      
      const { data: quizData } = await supabase.from('quizzes').select('*').eq('lesson_id', id);
      setQuizzes(quizData || []);
      
      // Check if user already took the quiz
      if (user) {
        const { data: progress } = await supabase.from('user_progress').select('*').eq('lesson_id', id).eq('user_id', user.id).single();
        if (progress?.is_completed) {
          setHasCompleted(true);
          setPreviousScore(progress.high_score || 0);
          if (progress.saved_answers) {
            setUserAnswers(progress.saved_answers);
          }
        }
      }
      
      setLoading(false);
    };

    fetchData();
  }, [id]);

  const handleSelectAnswer = (quizId, choice) => {
    if (hasCompleted || isReviewMode) return; // Lock answers if already completed
    setUserAnswers({ ...userAnswers, [quizId]: choice });
  };

  const handleSubmitQuiz = async () => {
    if (Object.keys(userAnswers).length < quizzes.length) {
      alert("Please answer all questions before submitting!");
      return;
    }
    
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return alert("You must be logged in to save progress.");
    
    let score = 0;
    quizzes.forEach((q) => {
      if (userAnswers[q.id] === q.correct_answer) score++;
    });
    
    // Save one-time score and the user's specific answers
    await supabase.from('user_progress').upsert({ 
      user_id: user.id, 
      lesson_id: id, 
      is_completed: true,
      high_score: score, 
      saved_answers: userAnswers,
      completed_at: new Date().toISOString()
    });
    
    setQuizResults({ score, total: quizzes.length, xpEarned: score * 10 }); 
    setHasCompleted(true);
    setIsSubmitted(true);
  };

  if (loading) return (
    <div className="min-h-screen bg-stone-50 dark:bg-slate-950 flex flex-col items-center justify-center transition-colors duration-500">
       <div className="w-16 h-16 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin mb-4"></div>
       <p className="font-bold text-slate-500 dark:text-slate-400 animate-pulse tracking-widest text-sm uppercase">Opening Field Guide...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-slate-950 pb-20 transition-colors duration-500 font-sans text-slate-800 dark:text-white relative selection:bg-emerald-500/30 overflow-x-hidden">
      
      {/* AMBIENT BACKGROUND */}
      <div className="fixed top-[10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-emerald-400/10 dark:bg-emerald-500/5 blur-[120px] pointer-events-none z-0"></div>
      <div className="fixed bottom-[20%] right-[-5%] w-[60%] h-[40%] rounded-full bg-green-500/10 dark:bg-lime-500/5 blur-[120px] pointer-events-none z-0"></div>

      {/* 1. FLUID HEADER */}
      <div className="sticky top-0 z-40 px-6 py-4 flex items-center gap-4 bg-white/70 dark:bg-slate-950/70 backdrop-blur-xl border-b border-white/20 dark:border-slate-800/50 transition-colors duration-500">
        <button 
          onClick={() => router.back()} 
          className="w-10 h-10 bg-white/50 dark:bg-slate-800/50 rounded-full flex items-center justify-center border border-slate-200 dark:border-slate-700 shadow-sm hover:scale-105 transition-all text-slate-600 dark:text-slate-300 shrink-0"
        >
          <ArrowLeft size={20} strokeWidth={2.5} />
        </button>
        <h1 className="text-lg font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-green-600 truncate">
          {lesson?.title}
        </h1>
      </div>

      <div className="max-w-2xl mx-auto p-6 space-y-8 animate-in fade-in duration-700 relative z-10">
        
        {/* --- LESSON CONTENT UI --- */}
        {!showQuiz && (
          <div className="space-y-6">
            <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl rounded-[2.5rem] p-6 sm:p-8 border border-white dark:border-slate-800 shadow-xl shadow-slate-200/40 dark:shadow-black/20 transition-all duration-300">
              
              <div className="flex items-center gap-3 text-emerald-600 dark:text-emerald-400 mb-6 font-bold uppercase tracking-widest border-b border-slate-100 dark:border-slate-800/50 pb-4">
                <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-500/10 rounded-full flex items-center justify-center">
                  <BookOpen size={20} strokeWidth={2.5} />
                </div>
                Notes
              </div>
              
              <p className="text-slate-700 dark:text-slate-300 font-medium leading-relaxed whitespace-pre-wrap break-words text-[15px] sm:text-base">
                {lesson?.content}
              </p>
            </div>

            {/* ACTION BUTTON (Take/Review Quiz) */}
            {quizzes.length > 0 && (
              <button 
                onClick={() => {
                  setShowQuiz(true);
                  if (hasCompleted) setIsReviewMode(true);
                }} 
                className={`w-full py-4 rounded-full font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-all duration-300 hover:scale-[1.02] shadow-lg ${
                  hasCompleted 
                    ? 'bg-gradient-to-r from-emerald-500 to-green-600 text-white shadow-emerald-500/20 hover:shadow-emerald-500/40' 
                    : 'bg-gradient-to-r from-emerald-600 to-green-600 text-white shadow-emerald-500/20 hover:shadow-emerald-500/40'
                }`}
              >
                <BrainCircuit size={20} strokeWidth={2.5} /> 
                {hasCompleted ? "Review Results" : `Take Knowledge Check (${quizzes.length} Qs)`}
              </button>
            )}
          </div>
        )}

        {/* --- QUIZ UI --- */}
        {showQuiz && (
          <div className="space-y-6">
            
            {/* REVIEW MODE UI */}
            {isReviewMode ? (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
                
                {/* Review Header Banner */}
                <div className="bg-gradient-to-br from-emerald-600 to-green-700 text-white p-6 rounded-[2rem] shadow-lg shadow-emerald-500/20 flex justify-between items-center relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2"></div>
                  <div className="relative z-10">
                    <h2 className="text-2xl font-black tracking-tight">Quiz Review</h2>
                    <p className="text-emerald-100 font-medium text-sm mt-1">
                      Final Score: <span className="font-bold text-white">{previousScore || quizResults.score} / {quizzes.length}</span>
                    </p>
                  </div>
                  <div className="relative z-10 w-12 h-12 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center">
                    <Trophy size={24} strokeWidth={2} className="text-yellow-300" />
                  </div>
                </div>

                {/* Review Questions Grid */}
                <div className="space-y-4">
                  {quizzes.map((q, index) => (
                    <div key={q.id} className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md p-5 sm:p-6 rounded-[2rem] shadow-sm border border-white dark:border-slate-800">
                      <h3 className="font-bold text-slate-800 dark:text-white text-base sm:text-lg mb-4">
                        <span className="text-emerald-500 mr-2">{index + 1}.</span> 
                        {q.question}
                      </h3>
                      
                      <div className="space-y-2.5">
                        {q.options.map((opt, i) => {
                          const isCorrect = opt === q.correct_answer;
                          const isUserChoice = userAnswers[q.id] === opt;
                          const isWrongChoice = isUserChoice && !isCorrect;

                          let styleClass = "bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50 text-slate-500 dark:text-slate-400 opacity-60"; 
                          let Icon = null;

                          if (isCorrect) {
                            styleClass = "bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-400 font-bold shadow-sm ring-1 ring-emerald-500/20";
                            Icon = <CheckCircle2 size={18} strokeWidth={2.5} className="text-emerald-500 dark:text-emerald-400" />;
                          } else if (isWrongChoice) {
                            styleClass = "bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-400 font-bold";
                            Icon = <XCircle size={18} strokeWidth={2.5} className="text-rose-500 dark:text-rose-400" />;
                          }

                          return (
                            <div key={i} className={`w-full p-4 rounded-xl flex justify-between items-center transition-all ${styleClass}`}>
                              <span className="text-sm">{opt}</span>
                              {Icon}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                <button 
                  onClick={() => setShowQuiz(false)}
                  className="w-full mt-6 py-4 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-full font-bold text-sm shadow-sm border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                >
                  Return to Lesson
                </button>
              </div>

            // TAKING QUIZ UI
            ) : !isSubmitted ? (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
                
                {/* Active Quiz Banner */}
                <div className="bg-gradient-to-br from-emerald-600 to-green-600 text-white p-6 rounded-[2rem] shadow-lg shadow-emerald-500/20 flex justify-between items-center relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2"></div>
                  <div className="relative z-10">
                    <h2 className="text-2xl font-black tracking-tight">Knowledge Check</h2>
                    <p className="text-emerald-100 font-medium text-sm mt-1 flex items-center gap-1">
                      <Sparkles size={14} /> One Shot Only
                    </p>
                  </div>
                  <div className="relative z-10 w-12 h-12 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center">
                    <BrainCircuit size={24} strokeWidth={2} className="text-emerald-50" />
                  </div>
                </div>

                {/* Active Questions Grid */}
                <div className="space-y-4">
                  {quizzes.map((q, index) => (
                    <div key={q.id} className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md p-5 sm:p-6 rounded-[2rem] shadow-sm border border-white dark:border-slate-800">
                      <h3 className="font-bold text-slate-800 dark:text-white text-base sm:text-lg mb-4">
                        <span className="text-emerald-600 mr-2">{index + 1}.</span> 
                        {q.question}
                      </h3>
                      
                      <div className="space-y-2.5">
                        {q.options.map((opt, i) => {
                          const isSelected = userAnswers[q.id] === opt;
                          return (
                            <button 
                              key={i} 
                              onClick={() => handleSelectAnswer(q.id, opt)}
                              className={`w-full p-4 rounded-xl text-left font-medium text-sm transition-all duration-300 active:scale-[0.98] ${
                                isSelected 
                                  ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-300 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 shadow-sm ring-1 ring-emerald-500/20' 
                                  : 'bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700/50 text-slate-700 dark:text-slate-300'
                              } border`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                <button 
                  onClick={handleSubmitQuiz}
                  className="w-full mt-6 py-4 bg-gradient-to-r from-emerald-500 to-green-600 text-white rounded-full font-bold text-sm shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/40 hover:scale-[1.02] transition-all flex items-center justify-center gap-2"
                >
                  Submit Answers <CheckCircle2 size={18} />
                </button>
              </div>

            // RESULTS UI
            ) : (
              <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-8 rounded-[2.5rem] text-center shadow-xl shadow-slate-200/40 dark:shadow-black/20 border border-white dark:border-slate-800 space-y-6 animate-in zoom-in-95 duration-500 relative overflow-hidden">
                
                {/* Background Decor */}
                <div className="absolute -top-10 -left-10 w-40 h-40 bg-yellow-300/20 rounded-full blur-3xl pointer-events-none"></div>
                <div className="absolute top-0 -right-4 w-40 h-40 bg-emerald-300/20 rounded-full blur-3xl pointer-events-none"></div>
                
                <div className="relative z-10 flex flex-col items-center">
                  <div className="w-20 h-20 bg-gradient-to-tr from-yellow-300 to-amber-500 rounded-full flex items-center justify-center shadow-lg shadow-yellow-500/30 mb-6 animate-bounce" style={{ animationDuration: '2s' }}>
                    <Trophy className="text-white" size={32} strokeWidth={2.5} />
                  </div>
                  
                  <h2 className="text-2xl font-black text-slate-800 dark:text-white tracking-tight">Quiz Complete!</h2>
                  
                  <div className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-green-600 py-4 drop-shadow-sm">
                    {quizResults.score} <span className="text-2xl text-slate-400 dark:text-slate-500">/ {quizResults.total}</span>
                  </div>
                  
                  <div className="bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-6 py-3 rounded-full border border-emerald-200 dark:border-emerald-500/20 font-bold text-sm uppercase tracking-widest shadow-sm flex items-center gap-2">
                      <Award size={16} /> Earned +{quizResults.xpEarned} XP
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 mt-8 w-full">
                    <button 
                      onClick={() => setIsReviewMode(true)}
                      className="flex-1 py-3.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-full font-bold text-sm border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                    >
                      Review Answers
                    </button>
                    <button 
                      onClick={() => router.push('/education')}
                      className="flex-1 py-3.5 bg-gradient-to-r from-emerald-600 to-green-600 text-white rounded-full font-bold text-sm shadow-md shadow-emerald-500/20 hover:scale-[1.02] transition-all"
                    >
                      Return to Academy
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <LessonContent />
    </Suspense>
  );
}