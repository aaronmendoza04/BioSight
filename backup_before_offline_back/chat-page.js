'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Send, ArrowLeft, Sparkles, Bot, Activity, Map, MessageSquare, User } from 'lucide-react';

export default function AIChatPage() {
  const [input, setInput] = useState('');

  const [messages, setMessages] = useState([
    { 
      role: 'model', 
      parts: [{ text: "Hello Explorer! I'm BioBot! Ask me anything about Mindoro's wildlife, conservation, or the amazing animals you've scanned!" }] 
    }
  ]);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput('');
    setLoading(true);

    const newHistory = [...messages, { role: 'user', parts: [{ text: userMessage }] }];
    setMessages(newHistory);

    try {
      let baseUrl = '';
      if (typeof window !== 'undefined') {
        if (window.location.hostname === 'localhost' && window.location.port === '') {
          baseUrl = 'https://biosight-psi-beryl.vercel.app'; 
        }
      }

      const response = await fetch(`${baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: userMessage,
          history: messages.slice(1).map(m => ({ 
            role: m.role,
            parts: m.parts 
          }))
        }),
      });

      const data = await response.json();
      
      if (data.reply) {
        setMessages([...newHistory, { role: 'model', parts: [{ text: data.reply }] }]);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 dark:bg-slate-950 transition-colors duration-500 font-sans relative selection:bg-emerald-500/30 overflow-x-hidden">
      
      <div className="fixed top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-emerald-400/10 dark:bg-emerald-500/5 blur-[120px] pointer-events-none"></div>
      <div className="fixed bottom-[20%] right-[-5%] w-[60%] h-[40%] rounded-full bg-green-500/10 dark:bg-lime-500/5 blur-[120px] pointer-events-none"></div>

      <header className="fixed top-0 left-0 w-full z-50 px-6 py-4 flex items-center bg-emerald-50/70 dark:bg-emerald-950/60 backdrop-blur-xl border-b border-emerald-200/60 dark:border-emerald-800/50 transition-colors duration-500">
        <div className="flex items-center gap-4">
          <Link href="/dashboard">
            <button className="w-10 h-10 bg-emerald-50 dark:bg-emerald-500/10 rounded-full flex items-center justify-center border border-emerald-200 dark:border-emerald-500/30 shadow-sm hover:scale-105 transition-all text-emerald-700 dark:text-emerald-400">
              <ArrowLeft size={20} strokeWidth={2.5} />
            </button>
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-500 to-green-600 flex items-center justify-center text-white shadow-md shadow-emerald-500/20">
              <Bot size={22} strokeWidth={2} />
            </div>
            <div className="flex flex-col">
              <h1 className="text-lg font-black tracking-tight text-slate-800 dark:text-white leading-none">
                BioBot
              </h1>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest leading-none">Online</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-6 pt-28 pb-48 space-y-6 scrollbar-hide z-10 relative">
        {messages.map((msg, index) => {
          const isAI = msg.role === 'model';
          return (
            <div key={index} className={`flex w-full ${isAI ? 'justify-start' : 'justify-end'} animate-in fade-in slide-in-from-bottom-4 duration-500 ease-out`}>
              <div className={`relative max-w-[85%] p-4 sm:p-5 rounded-[2rem] shadow-sm ${
                !isAI 
                  ? 'bg-gradient-to-r from-emerald-600 to-green-600 text-white rounded-br-sm shadow-emerald-500/20' 
                  : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-100 border border-emerald-200/60 dark:border-emerald-800/60 rounded-bl-sm shadow-emerald-100/50 dark:shadow-black/10'
              }`}>
                
                {isAI && (
                  <Sparkles className="absolute -top-2 -left-2 text-emerald-400/50" size={20} />
                )}

                <div className="font-medium text-sm sm:text-base leading-relaxed whitespace-pre-wrap">
                  {msg.parts[0].text.split('**').map((part, i) => 
                    i % 2 === 1 ? <strong key={i} className={`font-black ${isAI ? 'text-emerald-600 dark:text-emerald-400' : 'text-emerald-100'}`}>{part}</strong> : part
                  )}
                </div>
              </div>
            </div>
          );
        })}
        
        {loading && (
          <div className="flex w-full justify-start animate-in fade-in">
            <div className="p-5 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/60 dark:border-emerald-800/60 rounded-[2rem] rounded-bl-sm shadow-emerald-100/50 dark:shadow-black/10 flex items-center gap-2">
              <div className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
              <div className="w-2 h-2 bg-green-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
              <div className="w-2 h-2 bg-lime-400 rounded-full animate-bounce"></div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} className="h-4" />
      </div>

      <div className="fixed bottom-[90px] left-0 w-full px-6 z-40">
        <form 
          onSubmit={handleSend}
          className="max-w-md mx-auto bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-2 rounded-full border border-emerald-200/60 dark:border-emerald-800/60 shadow-lg shadow-slate-200/40 dark:shadow-black/20 flex items-center gap-2 transition-all duration-300 focus-within:shadow-xl focus-within:shadow-emerald-500/10 focus-within:border-emerald-500/30"
        >
          <input 
            type="text" 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about Mindoro's wildlife..."
            className="flex-1 bg-transparent px-4 py-2 font-medium text-sm text-slate-800 dark:text-white placeholder-slate-400 outline-none"
          />
          <button 
            type="submit"
            disabled={!input.trim() || loading}
            className="w-12 h-12 bg-gradient-to-tr from-emerald-600 to-green-600 text-white rounded-full flex items-center justify-center shadow-md shadow-emerald-500/20 active:scale-95 transition-all duration-300 disabled:opacity-50 shrink-0"
          >
            <Send size={18} strokeWidth={2.5} className="ml-1" />
          </button>
        </form>
      </div>

      <div className="pointer-events-none fixed bottom-0 left-0 z-50 w-full px-4 pb-5 sm:px-6">
        <nav className="pointer-events-auto mx-auto flex max-w-md items-center justify-between rounded-full border border-white/40 bg-white/90 p-2 shadow-2xl shadow-slate-900/10 backdrop-blur-xl transition-all duration-300 dark:border-slate-800/80 dark:bg-slate-900/90">
          <NavPill href="/dashboard" icon={Activity} label="Home" />
          <NavPill href="/map" icon={Map} label="Map" />
          <NavPill href="/chat" icon={MessageSquare} label="Chat" active />
          <NavPill href="/profile" icon={User} label="Profile" />
        </nav>
      </div>
    </div>
  );
}

function NavPill({ href, icon: Icon, label, active }) {
  return (
    <Link href={href} className={`flex items-center gap-2 rounded-full px-4 py-3 outline-none transition-all duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] ${
      active 
        ? 'bg-gradient-to-r from-emerald-600 to-green-600 text-white shadow-md shadow-emerald-500/25'
        : 'text-slate-400 hover:bg-slate-50 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300'
    }`}>
      <Icon size={20} strokeWidth={active ? 2.5 : 2} className={active ? "animate-in zoom-in duration-300" : ""} />
      {active && <span className="text-sm font-bold tracking-wide animate-in fade-in slide-in-from-left-2 duration-300">{label}</span>}
    </Link>
  );
}
