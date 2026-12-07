'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Download,
  FileSpreadsheet,
  FileText,
  FileType2,
  Loader2,
} from 'lucide-react';

const FORMATS = [
  {
    id: 'pdf',
    label: 'PDF document',
    hint: 'Print-ready, branded',
    icon: FileText,
    tone: 'bg-rose-50 text-rose-500',
  },
  {
    id: 'docx',
    label: 'Word document',
    hint: 'Editable .docx file',
    icon: FileType2,
    tone: 'bg-sky-50 text-sky-600',
  },
  {
    id: 'csv',
    label: 'CSV spreadsheet',
    hint: 'Raw rows for Excel',
    icon: FileSpreadsheet,
    tone: 'bg-emerald-50 text-emerald-600',
  },
];

export default function ExportMenu({ onExport, disabled = false, count }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(null);
  const [position, setPosition] = useState({ top: 0, right: 16 });
  const buttonRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const close = () => setOpen(false);
    const onScroll = () => close();

    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', close);

    return () => {
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', close);
    };
  }, [open]);

  const toggle = () => {
    if (disabled || busy) return;

    const rect = buttonRef.current?.getBoundingClientRect();
    if (rect) {
      setPosition({
        top: rect.bottom + 8,
        right: Math.max(12, window.innerWidth - rect.right),
      });
    }
    setOpen((value) => !value);
  };

  const run = async (format) => {
    if (busy) return;
    setBusy(format);
    try {
      await onExport(format);
      setOpen(false);
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        disabled={disabled}
        className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 transition-all hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {busy ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
        Export
        <ChevronDown
          size={14}
          className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <>
            <div
              className="fixed inset-0 z-[70]"
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />
            <div
              className="fixed z-[80] w-72 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xl shadow-slate-900/15 animate-in fade-in zoom-in-95 duration-150"
              style={{ top: position.top, right: position.right }}
              role="menu"
            >
              <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-3">
                <p className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">
                  Export current view
                </p>
                <p className="mt-0.5 text-xs font-medium text-slate-500">
                  {typeof count === 'number'
                    ? `${count} record${count === 1 ? '' : 's'} with the active filters`
                    : 'Includes the active filters'}
                </p>
              </div>

              <div className="p-1.5">
                {FORMATS.map(({ id, label, hint, icon: Icon, tone }) => (
                  <button
                    key={id}
                    type="button"
                    role="menuitem"
                    onClick={() => run(id)}
                    disabled={Boolean(busy)}
                    className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
                  >
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tone}`}>
                      {busy === id ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Icon size={16} />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-slate-700">{label}</span>
                      <span className="block text-[11px] text-slate-400">{hint}</span>
                    </span>
                  </button>
                ))}
              </div>

              <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-2.5">
                <p className="text-[10px] text-slate-400">
                  Branded with the BioSight logo and marked confidential.
                </p>
              </div>
            </div>
          </>,
          document.body
        )}
    </>
  );
}

export function ExportStatus({ status }) {
  if (!status) return null;

  const isError = status.tone === 'error';

  return (
    <div
      role="status"
      className={`flex items-start gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold ${
        isError
          ? 'border-rose-200 bg-rose-50 text-rose-700'
          : 'border-emerald-200 bg-emerald-50 text-emerald-700'
      }`}
    >
      {isError ? (
        <AlertTriangle size={16} className="mt-0.5 shrink-0" />
      ) : (
        <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
      )}
      <span>{status.message}</span>
    </div>
  );
}
