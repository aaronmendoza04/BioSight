'use client';

import React from 'react';
import { Loader2, Search } from 'lucide-react';

/* ---------------------------------------------------------------
   Shared visual primitives for the BioSight Admin Panel.
   These are presentation-only: no data or business logic lives here.
   --------------------------------------------------------------- */

const TONES = {
  emerald: {
    soft: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    solid: 'bg-emerald-600 text-white',
    ring: 'ring-emerald-500/30',
    glow: 'shadow-emerald-500/20',
    icon: 'bg-emerald-100 text-emerald-600',
    dot: 'bg-emerald-500',
  },
  blue: {
    soft: 'bg-sky-50 text-sky-700 border-sky-100',
    solid: 'bg-sky-600 text-white',
    ring: 'ring-sky-500/30',
    glow: 'shadow-sky-500/20',
    icon: 'bg-sky-100 text-sky-600',
    dot: 'bg-sky-500',
  },
  amber: {
    soft: 'bg-amber-50 text-amber-700 border-amber-100',
    solid: 'bg-amber-500 text-white',
    ring: 'ring-amber-500/30',
    glow: 'shadow-amber-500/20',
    icon: 'bg-amber-100 text-amber-600',
    dot: 'bg-amber-500',
  },
  rose: {
    soft: 'bg-rose-50 text-rose-700 border-rose-100',
    solid: 'bg-rose-500 text-white',
    ring: 'ring-rose-500/30',
    glow: 'shadow-rose-500/20',
    icon: 'bg-rose-100 text-rose-600',
    dot: 'bg-rose-500',
  },
  violet: {
    soft: 'bg-violet-50 text-violet-700 border-violet-100',
    solid: 'bg-violet-600 text-white',
    ring: 'ring-violet-500/30',
    glow: 'shadow-violet-500/20',
    icon: 'bg-violet-100 text-violet-600',
    dot: 'bg-violet-500',
  },
  slate: {
    soft: 'bg-slate-100 text-slate-600 border-slate-200',
    solid: 'bg-slate-800 text-white',
    ring: 'ring-slate-400/30',
    glow: 'shadow-slate-500/20',
    icon: 'bg-slate-100 text-slate-500',
    dot: 'bg-slate-400',
  },
};

export function tone(name) {
  return TONES[name] || TONES.slate;
}

export function Badge({ children, toneName = 'slate', dot = false, className = '' }) {
  const t = tone(toneName);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${t.soft} ${className}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${t.dot} animate-pulse`} />}
      {children}
    </span>
  );
}

export function AdminPageHeader({ icon: Icon, eyebrow, title, description, actions, toneName = 'emerald' }) {
  const t = tone(toneName);
  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/60 bg-white/80 p-5 shadow-[0_18px_40px_-28px_rgba(15,23,42,0.35)] backdrop-blur-xl sm:p-6">
      <div className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-emerald-400/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 right-24 h-40 w-40 rounded-full bg-lime-400/10 blur-3xl" />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          {Icon && (
            <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 text-white shadow-lg shadow-emerald-500/25`}>
              <Icon size={24} strokeWidth={2.2} />
            </div>
          )}
          <div>
            {eyebrow && (
              <p className="mb-1 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600">
                {eyebrow}
              </p>
            )}
            <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
            {description && <p className="mt-1 max-w-2xl text-sm text-slate-500">{description}</p>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 sm:justify-end">{actions}</div>}
      </div>
    </div>
  );
}

export function AdminCard({ children, className = '', hover = false, ...rest }) {
  return (
    <div
      className={`rounded-3xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_18px_44px_-32px_rgba(15,23,42,0.35)] ${
        hover ? 'transition-all duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-[0_26px_60px_-30px_rgba(16,185,129,0.45)]' : ''
      } ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, hint, toneName = 'emerald', trend }) {
  const t = tone(toneName);
  return (
    <AdminCard hover className="group relative overflow-hidden p-5">
      <div className={`pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full opacity-60 blur-2xl ${t.icon}`} />
      <div className="relative flex items-start justify-between">
        <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${t.icon} transition-transform duration-300 group-hover:scale-110`}>
          <Icon size={21} strokeWidth={2.2} />
        </div>
        {trend && (
          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-emerald-600">
            {trend}
          </span>
        )}
      </div>
      <p className="relative mt-4 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">{label}</p>
      <p className="relative mt-1 text-3xl font-black tracking-tight text-slate-900">{value}</p>
      {hint && <p className="relative mt-1 text-xs text-slate-400">{hint}</p>}
    </AdminCard>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-slate-200 bg-white/60 px-6 py-16 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-50 to-lime-50 text-emerald-500 ring-1 ring-emerald-100">
        {Icon ? <Icon size={30} /> : <span className="text-2xl">🌿</span>}
      </div>
      <h3 className="text-lg font-black text-slate-800">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-400">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function LoadingState({ label = 'Loading data...' }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 rounded-3xl border border-slate-200/70 bg-white/70">
      <div className="relative flex h-14 w-14 items-center justify-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400/20" />
        <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-green-600 text-white shadow-lg shadow-emerald-500/30">
          <Loader2 size={22} className="animate-spin" />
        </span>
      </div>
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-400">{label}</p>
    </div>
  );
}

export function SearchField({ value, onChange, placeholder = 'Search...', className = '', icon: Icon = Search }) {
  return (
    <div className={`relative ${className}`}>
      <Icon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
      <input
        type="text"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm font-medium text-slate-700 outline-none transition focus:border-emerald-300 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
      />
    </div>
  );
}

export function Toggle({ checked, onChange, toneName = 'emerald', label }) {
  const t = tone(toneName);
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={checked}
      onClick={onChange}
      className={`relative h-7 w-12 shrink-0 rounded-full p-1 transition-colors duration-300 ${
        checked ? t.solid : 'bg-slate-300'
      }`}
    >
      <span
        className={`block h-5 w-5 rounded-full bg-white shadow-md transition-transform duration-300 ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

export function Modal({ open, onClose, icon: Icon, title, subtitle, children, footer, size = 'md' }) {
  if (!open) return null;

  const sizes = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onMouseDown={onClose}
    >
      <div
        className={`w-full ${sizes[size]} overflow-hidden rounded-t-3xl border border-white/50 bg-white shadow-2xl animate-slide-up sm:rounded-3xl`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="relative overflow-hidden border-b border-slate-100 bg-gradient-to-r from-emerald-50 via-white to-lime-50 px-6 py-5">
          <div className="pointer-events-none absolute -right-10 -top-14 h-32 w-32 rounded-full bg-emerald-400/10 blur-2xl" />
          <div className="relative flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              {Icon && (
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 text-white shadow-md shadow-emerald-500/25">
                  <Icon size={19} />
                </div>
              )}
              <div>
                <h3 className="text-base font-black text-slate-900">{title}</h3>
                {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-2 text-slate-400 transition hover:bg-white hover:text-slate-700"
              aria-label="Close"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
        <div className="max-h-[70vh] overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="border-t border-slate-100 bg-slate-50/60 px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
}

export function Field({ label, children, hint }) {
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-[11px] font-black uppercase tracking-wider text-slate-500">{label}</span>}
      {children}
      {hint && <span className="mt-1 block text-[11px] text-slate-400">{hint}</span>}
    </label>
  );
}

export const inputClass =
  'w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-emerald-300 focus:bg-white focus:ring-4 focus:ring-emerald-500/10';

export const primaryButtonClass =
  'inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-green-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/25 transition-all hover:from-emerald-500 hover:to-green-500 hover:shadow-emerald-500/40 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60';

export const subtleButtonClass =
  'inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 transition-all hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60';
