'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Loader2,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import ProfileAvatar from './ProfileAvatar';
import { fetchProfileAvatars } from '../utils/avatar';

function formatMessageTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export default function ClassChat({
  supabase,
  classId,
  currentUser,
  memberCount = null,
  viewerRole = 'student',
  onClose = null,
}) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [live, setLive] = useState(false);
  const [avatars, setAvatars] = useState({});
  const listRef = useRef(null);

  const loadMessages = async (silent = false) => {
    if (!classId) return;

    if (!silent) setLoading(true);

    const { data, error: loadError } = await supabase
      .from('class_chat_messages')
      .select('*')
      .eq('class_id', classId)
      .order('created_at', { ascending: true })
      .limit(200);

    if (loadError) {
      if (!silent) {
        setError(
          'Class chat is not ready yet. Run the class chat SQL in Supabase, then refresh this page.'
        );
      }
    } else {
      const rows = data || [];
      setMessages(rows);
      setError('');

      const senderIds = [...new Set(rows.map((message) => message.sender_id).filter(Boolean))];
      if (senderIds.length) {
        fetchProfileAvatars(supabase, senderIds).then((map) => {
          if (map.size) {
            setAvatars((previous) => ({ ...previous, ...Object.fromEntries(map) }));
          }
        });
      }
    }

    if (!silent) setLoading(false);
  };

  useEffect(() => {
    if (!classId) return undefined;

    let active = true;
    // Defer the initial fetch so the effect stays free of synchronous state
    // updates (React lint rule) while still loading as soon as possible.
    const initialLoad = setTimeout(() => {
      if (active) loadMessages();
    }, 0);

    const interval = setInterval(() => {
      if (active) loadMessages(true);
    }, 12000);

    const channel = supabase
      .channel(`class-chat-${classId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'class_chat_messages',
          filter: `class_id=eq.${classId}`,
        },
        (payload) => {
          if (!active || !payload?.new?.id) return;
          setMessages((previous) => {
            if (previous.some((message) => message.id === payload.new.id)) {
              return previous;
            }
            return [...previous, payload.new];
          });

          if (payload.new.sender_id) {
            fetchProfileAvatars(supabase, [payload.new.sender_id]).then((map) => {
              if (active && map.size) {
                setAvatars((previous) => ({ ...previous, ...Object.fromEntries(map) }));
              }
            });
          }
        }
      )
      .subscribe((status) => {
        if (active) setLive(status === 'SUBSCRIBED');
      });

    return () => {
      active = false;
      clearTimeout(initialLoad);
      clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [classId, supabase]);

  const lastMessageId = messages[messages.length - 1]?.id;

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [lastMessageId]);

  const handleSend = async (event) => {
    event.preventDefault();
    const content = draft.trim();

    if (!content || sending || !currentUser?.id) return;

    setSending(true);
    setError('');

    const { data, error: sendError } = await supabase
      .from('class_chat_messages')
      .insert({
        class_id: classId,
        sender_id: currentUser.id,
        content,
      })
      .select('*')
      .single();

    if (sendError) {
      console.error('Class chat send failed:', sendError);
      setError('Your message could not be sent. Please try again.');
    } else {
      setDraft('');
      setMessages((previous) => {
        if (!data?.id || previous.some((message) => message.id === data.id)) {
          return previous;
        }
        return [...previous, data];
      });
    }

    setSending(false);
  };

  return (
    <div className="flex h-[min(72vh,680px)] min-h-[420px] w-full flex-col overflow-hidden rounded-[2rem] border border-white/80 bg-white/95 shadow-xl shadow-slate-200/50 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/95 dark:shadow-black/20">
      <div className="relative overflow-hidden border-b border-emerald-100/70 bg-gradient-to-br from-emerald-950 via-emerald-800 to-green-600 px-4 py-4 text-white dark:border-emerald-500/20 sm:px-5">
        <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-lime-300/20 blur-3xl" />
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/10 backdrop-blur-md">
              <MessageCircle size={22} strokeWidth={2.5} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-[9px] font-black uppercase tracking-[0.18em] text-emerald-100/80">
                  {viewerRole === 'educator' ? 'Teacher lounge' : 'Class space'}
                </p>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[8px] font-black uppercase tracking-wider ${
                    live
                      ? 'bg-lime-300 text-emerald-950'
                      : 'bg-white/15 text-emerald-50'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      live ? 'animate-pulse bg-emerald-900' : 'bg-emerald-200'
                    }`}
                  />
                  {live ? 'Live' : 'Syncing'}
                </span>
              </div>
              <h3 className="mt-0.5 truncate text-lg font-black tracking-tight">
                Class Group Chat
              </h3>
              <p className="mt-0.5 flex items-center gap-1.5 text-[10px] font-semibold text-emerald-100/80">
                <Users size={11} />
                {typeof memberCount === 'number'
                  ? `${memberCount} member${memberCount === 1 ? '' : 's'} · everyone added automatically`
                  : 'Every enrolled student is added automatically'}
              </p>
            </div>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close class chat"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20"
            >
              <X size={17} strokeWidth={2.5} />
            </button>
          )}
        </div>
      </div>

      <div
        ref={listRef}
        className="flex-1 space-y-3 overflow-y-auto bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.08),transparent_35%),linear-gradient(180deg,#f8fafc_0%,#ffffff_100%)] px-3 py-4 dark:bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.08),transparent_35%),linear-gradient(180deg,#0f172a_0%,#020617_100%)] sm:px-4"
      >
        {loading ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <Loader2 className="h-7 w-7 animate-spin text-emerald-500" />
            <p className="mt-3 text-xs font-bold text-slate-400">
              Opening the class conversation...
            </p>
          </div>
        ) : error ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-500 dark:bg-amber-500/10">
              <AlertTriangle size={26} />
            </div>
            <p className="mt-3 max-w-sm text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
              {error}
            </p>
            <button
              type="button"
              onClick={() => loadMessages()}
              className="mt-4 rounded-full bg-emerald-600 px-4 py-2 text-[11px] font-bold text-white shadow-sm transition hover:bg-emerald-700"
            >
              Try again
            </button>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-[1.5rem] bg-emerald-50 text-emerald-500 dark:bg-emerald-500/10 dark:text-emerald-400">
              <Sparkles size={30} />
            </div>
            <h4 className="mt-4 text-base font-black text-slate-800 dark:text-white">
              Start the class conversation
            </h4>
            <p className="mt-1 max-w-xs text-xs font-medium leading-relaxed text-slate-500 dark:text-slate-400">
              Say hello, share a field observation, or ask a question. Everyone in
              this classroom can see it.
            </p>
          </div>
        ) : (
          messages.map((message, index) => {
            const isMine = message.sender_id === currentUser?.id;
            const isTeacher = message.sender_role === 'educator';
            const previous = messages[index - 1];
            const showDate =
              !previous ||
              new Date(previous.created_at).toDateString() !==
                new Date(message.created_at).toDateString();

            return (
              <React.Fragment key={message.id || `${message.created_at}-${index}`}>
                {showDate && (
                  <div className="flex items-center gap-2 py-1">
                    <div className="h-px flex-1 bg-slate-200/80 dark:bg-slate-700/60" />
                    <span className="rounded-full bg-white px-2.5 py-1 text-[8px] font-black uppercase tracking-wider text-slate-400 shadow-sm dark:bg-slate-800">
                      {new Date(message.created_at).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                    <div className="h-px flex-1 bg-slate-200/80 dark:bg-slate-700/60" />
                  </div>
                )}

                <div className={`flex items-end gap-2 ${isMine ? 'justify-end' : 'justify-start'}`}>
                  {!isMine && (
                    <ProfileAvatar
                      name={message.sender_name || 'Classmate'}
                      url={avatars[message.sender_id]?.avatarUrl}
                      emoji={avatars[message.sender_id]?.avatarEmoji}
                      className="h-8 w-8 text-[11px]"
                    />
                  )}

                  <div
                    className={`max-w-[82%] rounded-2xl px-3 py-2.5 shadow-sm ${
                      isMine
                        ? 'rounded-br-md bg-gradient-to-br from-emerald-600 to-green-600 text-white'
                        : 'rounded-bl-md border border-slate-100 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {!isMine && (
                      <div className="mb-1 flex items-center gap-1.5">
                        <span className="text-[10px] font-black text-slate-700 dark:text-white">
                          {message.sender_name || 'Classmate'}
                        </span>
                        {isTeacher && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[7px] font-black uppercase tracking-wider text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                            <ShieldCheck size={8} /> Teacher
                          </span>
                        )}
                      </div>
                    )}

                    <p className="whitespace-pre-wrap break-words text-[13px] font-medium leading-relaxed">
                      {message.content}
                    </p>

                    <p
                      className={`mt-1 text-right text-[8px] font-bold ${
                        isMine
                          ? 'text-emerald-100/80'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {formatMessageTime(message.created_at)}
                    </p>
                  </div>
                </div>
              </React.Fragment>
            );
          })
        )}
      </div>

      <form
        onSubmit={handleSend}
        className="border-t border-slate-100 bg-white/95 p-3 dark:border-slate-800 dark:bg-slate-900/95 sm:p-4"
      >
        {error && !loading && (
          <p className="mb-2 rounded-xl bg-rose-50 px-3 py-2 text-[10px] font-semibold leading-relaxed text-rose-600 dark:bg-rose-500/10 dark:text-rose-300">
            {error}
          </p>
        )}

        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <MessageCircle
              size={16}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-emerald-500"
            />
            <input
              type="text"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Message your class..."
              maxLength={2000}
              disabled={!currentUser?.id}
              className="w-full rounded-full border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm font-medium text-slate-800 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
            />
          </div>
          <button
            type="submit"
            disabled={!draft.trim() || sending || !currentUser?.id}
            aria-label="Send message"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-600 to-green-600 text-white shadow-lg shadow-emerald-500/20 transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
          >
            {sending ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Send size={17} strokeWidth={2.5} />
            )}
          </button>
        </div>
        <p className="mt-2 flex items-center justify-center gap-1 text-center text-[8px] font-bold uppercase tracking-wider text-slate-400">
          <Users size={9} /> Visible only to this classroom
        </p>
      </form>
    </div>
  );
}
