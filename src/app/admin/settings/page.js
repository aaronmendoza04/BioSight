'use client';

import React, { useState, useEffect } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import {
  Save, User, Bell, Shield, Power, Activity, AlertTriangle, Settings2,
  Database, Cpu, BadgeCheck, KeyRound, Mail, Send, Loader2,
  CheckCircle2, XCircle,
} from 'lucide-react';
import {
  AdminPageHeader, AdminCard, LoadingState, Field, inputClass, Toggle, Badge,
} from '../../../components/admin/AdminUI';

export default function AdminSettings() {
  const [pageLoading, setPageLoading] = useState(true);
  const [loading, setLoading] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [notifications, setNotifications] = useState(true);

  const [mailStatus, setMailStatus] = useState(null);
  const [testingMail, setTestingMail] = useState(false);
  const [mailTest, setMailTest] = useState(null);

  const [supabase] = useState(() =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    )
  );

  useEffect(() => {
    const fetchUserAndSettings = async () => {
      // 1. Fetch User Data
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setEmail(user.email);
        setFullName(user.user_metadata?.full_name || 'Admin User');
        setNotifications(user.user_metadata?.notifications ?? true);
      }

      // 2. Fetch Global System Settings
      const { data: settings } = await supabase.from('system_settings').select('maintenance_mode').eq('id', 1).single();
      if (settings) {
        setMaintenanceMode(settings.maintenance_mode);
      }

      setPageLoading(false);
    };

    fetchUserAndSettings();
  }, [supabase]);

  useEffect(() => {
    let active = true;

    fetch('/api/admin/email')
      .then(async (response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (active && data) setMailStatus(data);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const sendTestEmail = async () => {
    if (testingMail) return;

    setTestingMail(true);
    setMailTest(null);

    try {
      const response = await fetch('/api/admin/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ template: 'test' }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || data.error || 'The test message could not be sent.');
      }

      setMailTest({
        tone: 'success',
        message: `Test message delivered to ${data.to} via ${data.provider}.`,
      });
    } catch (error) {
      setMailTest({ tone: 'error', message: error.message });
    } finally {
      setTestingMail(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);

    // 1. Update Personal User Metadata
    const updates = {
      data: {
        full_name: fullName,
        notifications: notifications,
      },
    };
    if (newPassword.trim() !== '') updates.password = newPassword;

    await supabase.auth.updateUser(updates);

    // 2. Update Global System Settings (Maintenance Mode)
    const { error: settingsError } = await supabase
      .from('system_settings')
      .update({ maintenance_mode: maintenanceMode })
      .eq('id', 1);

    setLoading(false);

    if (settingsError) {
      alert('Error saving system settings: ' + settingsError.message);
    } else {
      alert('Settings Saved Successfully! ✅');
      setNewPassword('');
    }
  };

  if (pageLoading) {
    return <LoadingState label="Loading admin preferences..." />;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      <AdminPageHeader
        icon={Settings2}
        eyebrow="Configuration"
        title="Admin Settings"
        description="Manage your administrator profile, security, and global platform behavior."
        toneName="slate"
        actions={
          <Badge toneName={maintenanceMode ? 'rose' : 'emerald'} dot>
            {maintenanceMode ? 'Maintenance mode' : 'All systems operational'}
          </Badge>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Identity / status column */}
        <div className="space-y-5">
          <AdminCard className="relative overflow-hidden p-6 text-center">
            <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-emerald-300/10 blur-2xl" />
            <div className="relative mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 via-green-500 to-lime-400 text-4xl font-black uppercase text-white shadow-xl shadow-emerald-500/25 ring-4 ring-white">
              {(fullName || 'A').charAt(0)}
            </div>
            <h2 className="relative text-lg font-black text-slate-900">{fullName || 'Head Researcher'}</h2>
            <p className="relative truncate text-sm text-slate-500">{email}</p>
            <div className="relative mt-4 flex justify-center">
              <Badge toneName="violet">
                <BadgeCheck size={11} /> Super admin
              </Badge>
            </div>
          </AdminCard>

          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-800 via-emerald-900 to-green-950 p-6 text-white shadow-xl shadow-emerald-900/20">
            <div className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-lime-300/10 blur-2xl" />
            <div className="relative">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-black uppercase tracking-[0.14em] text-emerald-200">
                <Shield size={16} className="text-lime-300" /> System status
              </h3>
              <div className="mb-5 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-3.5 py-3">
                <span className={`h-2.5 w-2.5 rounded-full ${maintenanceMode ? 'bg-rose-400' : 'bg-lime-300'} animate-pulse`} />
                <span className="text-sm font-bold text-emerald-50">
                  {maintenanceMode ? 'Maintenance mode active' : 'All systems operational'}
                </span>
              </div>
              <div className="space-y-2.5 text-xs">
                {[
                  { icon: Database, label: 'Database', value: 'Connected' },
                  { icon: Cpu, label: 'AI model', value: 'Gemini 2.5 (Active)' },
                  { icon: BadgeCheck, label: 'Role', value: 'Administrator' },
                ].map(({ icon: Icon, label, value }) => (
                  <div key={label} className="flex items-center gap-2 text-emerald-100/60">
                    <Icon size={13} className="text-emerald-300/70" />
                    <span className="uppercase tracking-wider">{label}</span>
                    <span className="ml-auto font-bold text-emerald-50">{value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Form column */}
        <div className="lg:col-span-2">
          <form onSubmit={handleSave} className="space-y-5">
            <AdminCard className="p-5 sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                  <User size={17} />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-800">Personal information</h3>
                  <p className="text-xs text-slate-400">How your administrator account appears</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field label="Full name">
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className={inputClass}
                    required
                  />
                </Field>
                <Field label="Email address" hint="Contact support to change your login email">
                  <input
                    type="email"
                    value={email}
                    disabled
                    className="w-full cursor-not-allowed rounded-2xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm font-medium text-slate-400 outline-none"
                  />
                </Field>
              </div>
            </AdminCard>

            <AdminCard className="p-5 sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                  <KeyRound size={17} />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-800">Security</h3>
                  <p className="text-xs text-slate-400">Rotate your password regularly</p>
                </div>
              </div>

              <Field label="New password" hint="Leave blank to keep your current password">
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className={inputClass}
                />
              </Field>
            </AdminCard>

            <AdminCard className="p-5 sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-500">
                  <Power size={17} />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-800">System control</h3>
                  <p className="text-xs text-slate-400">Global switches that affect every explorer</p>
                </div>
              </div>

              <div
                className={`flex items-center justify-between gap-4 rounded-2xl border p-4 transition-colors ${
                  maintenanceMode ? 'border-rose-200 bg-rose-50/60' : 'border-slate-200 bg-slate-50/70'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-100 bg-white text-rose-500 shadow-sm">
                    <AlertTriangle size={18} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-800">Maintenance mode</h4>
                    <p className="text-xs text-slate-500">Temporarily disable app access for students.</p>
                  </div>
                </div>
                <Toggle
                  checked={maintenanceMode}
                  onChange={() => setMaintenanceMode(!maintenanceMode)}
                  toneName="rose"
                  label="Toggle maintenance mode"
                />
              </div>

              <div className="mt-3 flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-100 bg-white text-slate-500 shadow-sm">
                    <Bell size={18} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-800">Email notifications</h4>
                    <p className="text-xs text-slate-500">
                      Email explorers when their role changes or their account is suspended.
                    </p>
                  </div>
                </div>
                <Toggle
                  checked={notifications}
                  onChange={() => setNotifications(!notifications)}
                  toneName="emerald"
                  label="Toggle email notifications"
                />
              </div>
            </AdminCard>

            <AdminCard className="p-5 sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                  <Mail size={17} />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-800">Email delivery</h3>
                  <p className="text-xs text-slate-400">
                    Account notifications sent from the admin console
                  </p>
                </div>
                <div className="ml-auto">
                  {mailStatus ? (
                    <Badge toneName={mailStatus.configured ? 'emerald' : 'amber'} dot>
                      {mailStatus.configured ? 'Connected' : 'Not configured'}
                    </Badge>
                  ) : (
                    <Badge toneName="slate">Checking...</Badge>
                  )}
                </div>
              </div>

              {mailStatus?.configured ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                    <span className="mb-1 block text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Provider
                    </span>
                    <span className="font-bold capitalize text-slate-700">
                      {mailStatus.provider}
                    </span>
                  </div>
                  <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                    <span className="mb-1 block text-[10px] font-black uppercase tracking-wider text-slate-400">
                      From address
                    </span>
                    <span className="break-all font-bold text-slate-700">
                      {mailStatus.from}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-500" />
                  <div>
                    <p className="font-bold">No sender is connected yet.</p>
                    <p className="mt-1 text-xs leading-relaxed text-amber-700">
                      Add <code className="rounded bg-white/70 px-1">SMTP_HOST</code>,{' '}
                      <code className="rounded bg-white/70 px-1">SMTP_PORT</code>,{' '}
                      <code className="rounded bg-white/70 px-1">SMTP_USER</code>,{' '}
                      <code className="rounded bg-white/70 px-1">SMTP_PASS</code> and{' '}
                      <code className="rounded bg-white/70 px-1">EMAIL_FROM</code> to the server
                      environment - or a <code className="rounded bg-white/70 px-1">RESEND_API_KEY</code>{' '}
                      if you have a verified sending domain. Restart the app after saving.
                    </p>
                  </div>
                </div>
              )}

              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={sendTestEmail}
                  disabled={testingMail || !mailStatus?.configured}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {testingMail ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Send size={16} />
                  )}
                  {testingMail ? 'Sending test...' : 'Send test email'}
                </button>

                {mailTest && (
                  <p
                    className={`flex items-center gap-1.5 text-xs font-bold ${
                      mailTest.tone === 'success' ? 'text-emerald-600' : 'text-rose-500'
                    }`}
                  >
                    {mailTest.tone === 'success' ? (
                      <CheckCircle2 size={14} />
                    ) : (
                      <XCircle size={14} />
                    )}
                    {mailTest.message}
                  </p>
                )}
              </div>
            </AdminCard>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-green-600 px-8 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-500/25 transition hover:from-emerald-500 hover:to-green-500 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loading ? <Activity size={18} className="animate-spin" /> : <Save size={18} />}
                {loading ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
