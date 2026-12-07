'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import Link from 'next/link';
import {
  Search, MoreVertical, Shield, Ban, CheckCircle, Mail, Loader2, Filter,
  Eye, Key, X, UserCheck, Users, UserRound, Crown, Send,
  GraduationCap, ShieldOff, AlertTriangle, CheckCircle2, MailCheck,
  RefreshCw, Info,
} from 'lucide-react';
import {
  AdminPageHeader, AdminCard, LoadingState, SearchField, Badge, StatCard, Modal,
  Field, inputClass, subtleButtonClass, primaryButtonClass,
} from '../../../components/admin/AdminUI';
import ExportMenu from '../../../components/admin/ExportMenu';
import { exportCsv, exportPdf, exportDocx } from '../../../utils/adminExport';
import { getPasswordResetUrl } from '../../../utils/authRedirect';

const ROLE_TONE = { Admin: 'violet', Educator: 'blue', Student: 'slate' };
const STATUS_TONE = { Active: 'emerald', Suspended: 'rose', Inactive: 'slate' };

const TOAST_TONE = {
  success: { ring: 'border-emerald-200', icon: CheckCircle2, iconTone: 'text-emerald-500', bar: 'bg-emerald-500' },
  error: { ring: 'border-rose-200', icon: AlertTriangle, iconTone: 'text-rose-500', bar: 'bg-rose-500' },
  info: { ring: 'border-sky-200', icon: Info, iconTone: 'text-sky-500', bar: 'bg-sky-500' },
};

function friendlyDbError(error) {
  const message = error?.message || 'Unexpected error.';
  if (
    error?.code === 'PGRST202' ||
    /admin_set_role|admin_set_banned|admin_audit_log/i.test(message)
  ) {
    return 'Admin actions are not installed yet. Run supabase/admin_console.sql in the Supabase SQL Editor, then refresh this page.';
  }
  if (error?.code === '42501') {
    return 'Only administrators can perform this action.';
  }
  return message;
}

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [me, setMe] = useState(null);
  const [mailStatus, setMailStatus] = useState(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');

  const [activeMenu, setActiveMenu] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);

  const [emailUser, setEmailUser] = useState(null);
  const [emailSubject, setEmailSubject] = useState('A message from the BioSight team');
  const [emailMessage, setEmailMessage] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);

  const [pending, setPending] = useState(null);
  const [toast, setToast] = useState(null);

  const [supabase] = useState(() =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    )
  );

  const notify = (tone, title, message) => {
    setToast({ tone, title, message, id: Date.now() });
  };

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 6500);
    return () => clearTimeout(timer);
  }, [toast]);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setLoadError('');

    const { data, error } = await supabase.rpc('get_all_users');

    if (error) {
      console.error('Error fetching users:', error);
      setLoadError(friendlyDbError(error));
      setLoading(false);
      return;
    }

    const now = Date.now();
    const formatted = (data || []).map((user) => {
      const roleKey = String(user.role || 'explorer').toLowerCase();
      const banned = user.banned_until
        ? new Date(user.banned_until).getTime() > now
        : false;
      const role =
        roleKey === 'admin' ? 'Admin' : roleKey === 'educator' ? 'Educator' : 'Student';

      return {
        id: user.id,
        name:
          user.metadata?.full_name ||
          user.metadata?.name ||
          (user.email ? user.email.split('@')[0] : 'Unnamed user'),
        email: user.email || '',
        role,
        roleKey,
        banned,
        status: banned ? 'Suspended' : user.last_sign_in_at ? 'Active' : 'Inactive',
        lastActive: user.last_sign_in_at
          ? new Date(user.last_sign_in_at).toLocaleDateString()
          : 'Never',
        joinDate: user.created_at
          ? new Date(user.created_at).toLocaleDateString()
          : 'Unknown',
        joinedRaw: user.created_at || '',
        verified: Boolean(user.email_confirmed_at),
        bannedUntil: user.banned_until || null,
      };
    });

    formatted.sort((a, b) => {
      if (a.role === 'Admin' && b.role !== 'Admin') return -1;
      if (b.role === 'Admin' && a.role !== 'Admin') return 1;
      return a.name.localeCompare(b.name);
    });

    setUsers(formatted);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setMe(data.user || null));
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

  const notificationsEnabled = me?.user_metadata?.notifications ?? true;

  const toggleMenu = (id) => {
    if (activeMenu === id) setActiveMenu(null);
    else setActiveMenu(id);
  };

  useEffect(() => {
    const handleClickOutside = () => setActiveMenu(null);
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, []);

  const sendTemplateEmail = async (user, template, extra = {}) => {
    if (!mailStatus?.configured || !notificationsEnabled) return null;

    try {
      const response = await fetch('/api/admin/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: user.email, template, ...extra }),
      });
      return response.ok ? await response.json() : null;
    } catch {
      return null;
    }
  };

  const changeRole = async (user) => {
    if (!user || user.id === me?.id) return;

    const promote = user.roleKey !== 'admin';
    const nextRole = promote ? 'admin' : 'explorer';
    const question = promote
      ? `Grant full administrator access to ${user.name}?`
      : `Remove administrator access from ${user.name}?`;

    if (!confirm(question)) return;

    setPending({ id: user.id, action: 'role' });
    setActiveMenu(null);

    try {
      const { error } = await supabase.rpc('admin_set_role', {
        p_user_id: user.id,
        p_role: nextRole,
      });

      if (error) throw error;

      await fetchUsers();
      const emailed = await sendTemplateEmail(user, 'role', { role: nextRole });

      notify(
        'success',
        promote ? 'Administrator access granted' : 'Administrator access removed',
        `${user.name}${emailed ? ' - a notification email was delivered.' : '.'}`
      );
    } catch (error) {
      notify('error', 'Role change failed', friendlyDbError(error));
    } finally {
      setPending(null);
    }
  };

  const toggleBan = async (user) => {
    if (!user || user.id === me?.id) return;

    const suspending = !user.banned;
    const question = suspending
      ? `Suspend ${user.name}? They will be blocked from signing in again, and active sessions expire within the hour.`
      : `Restore access for ${user.name}?`;

    if (!confirm(question)) return;

    setPending({ id: user.id, action: 'ban' });
    setActiveMenu(null);

    try {
      const { error } = await supabase.rpc('admin_set_banned', {
        p_user_id: user.id,
        p_banned: suspending,
      });

      if (error) throw error;

      await fetchUsers();
      const emailed = await sendTemplateEmail(
        user,
        suspending ? 'suspended' : 'restored'
      );

      notify(
        'success',
        suspending ? 'Account suspended' : 'Account restored',
        `${user.name}${emailed ? ' - a notification email was delivered.' : '.'}`
      );
    } catch (error) {
      notify('error', 'Account update failed', friendlyDbError(error));
    } finally {
      setPending(null);
    }
  };

  const resetPassword = async (user) => {
    if (!user) return;

    setPending({ id: user.id, action: 'reset' });
    setActiveMenu(null);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
        redirectTo: getPasswordResetUrl(),
      });

      if (error) throw error;

      notify(
        'success',
        'Password reset sent',
        `A secure reset link was sent to ${user.email}. It expires after one use.`
      );
    } catch (error) {
      notify('error', 'Reset email failed', error.message || 'Supabase rejected the request.');
    } finally {
      setPending(null);
    }
  };

  const openEmail = (user) => {
    setActiveMenu(null);
    setEmailUser(user);
    setEmailSubject('A message from the BioSight team');
    setEmailMessage('');
  };

  const sendCustomEmail = async () => {
    if (!emailUser || sendingEmail) return;

    if (!emailSubject.trim() || !emailMessage.trim()) {
      notify('error', 'Missing content', 'Add a subject and a message before sending.');
      return;
    }

    setSendingEmail(true);

    try {
      const response = await fetch('/api/admin/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: emailUser.email,
          subject: emailSubject,
          message: emailMessage,
          template: 'custom',
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.error === 'EMAIL_NOT_CONFIGURED'
            ? data.message
            : data.message || data.error || 'The message could not be sent.'
        );
      }

      notify('success', 'Email sent', `Delivered to ${emailUser.email}.`);
      setEmailUser(null);
    } catch (error) {
      notify('error', 'Email failed', error.message);
    } finally {
      setSendingEmail(false);
    }
  };

  const filteredUsers = users.filter((user) => {
    const needle = searchTerm.toLowerCase();
    const matchesSearch =
      user.name.toLowerCase().includes(needle) ||
      user.email.toLowerCase().includes(needle);
    const matchesRole = roleFilter === 'All' || user.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const adminCount = users.filter((user) => user.role === 'Admin').length;
  const activeCount = users.filter((user) => user.status === 'Active').length;
  const suspendedCount = users.filter((user) => user.banned).length;

  const runExport = async (format) => {
    const columns = [
      { key: 'name', header: 'Name' },
      { key: 'email', header: 'Email' },
      { key: 'role', header: 'Role' },
      { key: 'status', header: 'Status' },
      { key: 'lastActive', header: 'Last active' },
      { key: 'joinDate', header: 'Joined' },
    ];

    const rows = filteredUsers.map((user) => ({
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      lastActive: user.lastActive,
      joinDate: user.joinDate,
    }));

    const payload = {
      filename: 'BioSight_User_Directory',
      title: 'User Directory',
      subtitle: `Account roster exported from the BioSight Admin Console${
        roleFilter === 'All' ? '' : ` - ${roleFilter} accounts only`
      }${searchTerm ? ` - search "${searchTerm}"` : ''}`,
      columns,
      rows,
      summary: [
        { label: 'Accounts', value: rows.length },
        { label: 'Admins', value: rows.filter((row) => row.role === 'Admin').length },
        { label: 'Active', value: rows.filter((row) => row.status === 'Active').length },
        { label: 'Suspended', value: rows.filter((row) => row.status === 'Suspended').length },
      ],
    };

    try {
      if (format === 'csv') {
        exportCsv(payload);
      } else if (format === 'pdf') {
        await exportPdf(payload);
      } else {
        await exportDocx(payload);
      }

      notify(
        'success',
        'Export ready',
        `${rows.length} account${rows.length === 1 ? '' : 's'} exported as ${format.toUpperCase()}.`
      );
    } catch (error) {
      console.error('Export failed:', error);
      notify('error', 'Export failed', error.message || 'The file could not be generated.');
    }
  };

  const isSelf = (user) => user.id === me?.id;
  const isBusy = (user) => pending?.id === user.id;

  return (
    <div className="space-y-6 pb-10">
      <AdminPageHeader
        icon={Users}
        eyebrow="People"
        title="User Management"
        description="Manage every BioSight account, role, and access state from one directory."
        toneName="blue"
        actions={
          <>
            <button onClick={fetchUsers} className={subtleButtonClass}>
              <RefreshCw size={16} /> Refresh list
            </button>
            <ExportMenu onExport={runExport} count={filteredUsers.length} />
            <Link href="/admin/login" className={primaryButtonClass}>
              <Shield size={16} /> Add admin
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Users} label="Total accounts" value={users.length} toneName="blue" />
        <StatCard icon={Crown} label="Administrators" value={adminCount} toneName="violet" />
        <StatCard icon={CheckCircle} label="Active accounts" value={activeCount} toneName="emerald" />
        <StatCard
          icon={ShieldOff}
          label="Suspended"
          value={suspendedCount}
          toneName="rose"
          hint={suspendedCount ? 'Blocked from signing in' : 'No active suspensions'}
        />
      </div>

      {loadError && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-bold">The user directory could not be loaded.</p>
            <p className="mt-0.5 text-rose-600">{loadError}</p>
          </div>
        </div>
      )}

      <AdminCard className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
        <SearchField
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by name or email..."
          className="flex-1"
        />
        <div className="flex items-center gap-2">
          <Filter size={16} className="text-slate-400" />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="w-full cursor-pointer rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-600 outline-none transition hover:bg-slate-100 focus:border-emerald-300 md:w-auto"
          >
            <option value="All">All roles</option>
            <option value="Student">Students</option>
            <option value="Educator">Educators</option>
            <option value="Admin">Admins</option>
          </select>
        </div>
      </AdminCard>

      <AdminCard className="overflow-visible">
        {loading ? (
          <LoadingState label="Fetching master user list..." />
        ) : filteredUsers.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center px-6 text-center text-slate-400">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 text-slate-300">
              <Search size={24} />
            </div>
            <p className="font-bold text-slate-600">No users found</p>
            <p className="text-sm">Nothing matches &ldquo;{searchTerm || roleFilter}&rdquo;.</p>
          </div>
        ) : (
          <div className="overflow-visible">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
                  <th className="px-6 py-3.5">User</th>
                  <th className="px-6 py-3.5">Role</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Last active</th>
                  <th className="px-6 py-3.5">Joined</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((user) => (
                  <tr
                    key={user.id}
                    className={`group transition-colors hover:bg-emerald-50/30 ${
                      user.banned ? 'bg-rose-50/30' : ''
                    }`}
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-black uppercase ${
                            user.role === 'Admin'
                              ? 'bg-violet-100 text-violet-600'
                              : user.role === 'Educator'
                                ? 'bg-sky-100 text-sky-600'
                                : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {user.email?.[0] || 'U'}
                        </div>
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 truncate text-sm font-bold text-slate-800">
                            {user.name}
                            {isSelf(user) && (
                              <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-slate-400">
                                You
                              </span>
                            )}
                          </p>
                          <p className="flex items-center gap-1 truncate text-xs text-slate-400">
                            <Mail size={10} /> {user.email}
                            {user.verified && (
                              <CheckCircle2
                                size={11}
                                className="ml-0.5 shrink-0 text-emerald-400"
                                title="Email verified"
                              />
                            )}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <Badge toneName={ROLE_TONE[user.role] || 'slate'}>
                        {user.role === 'Admin' && <Crown size={10} />}
                        {user.role === 'Educator' && <GraduationCap size={10} />}
                        {user.role}
                      </Badge>
                    </td>

                    <td className="px-6 py-4">
                      <Badge toneName={STATUS_TONE[user.status] || 'slate'} dot={!user.banned}>
                        {user.status}
                      </Badge>
                    </td>

                    <td className="px-6 py-4 text-sm font-medium text-slate-600">
                      {user.lastActive}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-400">{user.joinDate}</td>

                    <td className="relative px-6 py-4 text-right">
                      {isBusy(user) ? (
                        <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-400">
                          <Loader2 size={15} className="animate-spin" />
                          Working
                        </span>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleMenu(user.id);
                          }}
                          className="rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus:outline-none"
                          aria-label={`Actions for ${user.name}`}
                        >
                          <MoreVertical size={18} />
                        </button>
                      )}

                      {activeMenu === user.id && (
                        <div className="absolute right-10 top-2 z-50 w-52 origin-top-right overflow-hidden rounded-2xl border border-slate-100 bg-white p-1 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
                          <button
                            onClick={() => {
                              setActiveMenu(null);
                              setSelectedUser(user);
                            }}
                            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-slate-600 transition hover:bg-slate-50 hover:text-emerald-600"
                          >
                            <Eye size={14} /> View details
                          </button>
                          <button
                            onClick={() => openEmail(user)}
                            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-slate-600 transition hover:bg-slate-50 hover:text-sky-600"
                          >
                            <Send size={14} /> Send email
                          </button>
                          <button
                            onClick={() => {
                              setActiveMenu(null);
                              resetPassword(user);
                            }}
                            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-slate-600 transition hover:bg-slate-50 hover:text-sky-600"
                          >
                            <Key size={14} /> Reset password
                          </button>

                          {!isSelf(user) && (
                            <>
                              <div className="my-1 h-px bg-slate-100" />
                              <button
                                onClick={() => changeRole(user)}
                                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-slate-600 transition hover:bg-slate-50 hover:text-violet-600"
                              >
                                {user.role === 'Admin' ? (
                                  <>
                                    <ShieldOff size={14} /> Remove admin
                                  </>
                                ) : (
                                  <>
                                    <UserCheck size={14} /> Make admin
                                  </>
                                )}
                              </button>
                              <button
                                onClick={() => toggleBan(user)}
                                className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium transition hover:bg-rose-50 ${
                                  user.banned ? 'text-emerald-600' : 'text-rose-500'
                                }`}
                              >
                                {user.banned ? (
                                  <>
                                    <CheckCircle size={14} /> Restore access
                                  </>
                                ) : (
                                  <>
                                    <Ban size={14} /> Suspend user
                                  </>
                                )}
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap justify-between gap-2 border-t border-slate-100 px-5 py-3.5 text-xs text-slate-400">
          <span>
            Showing <span className="font-bold text-slate-600">{filteredUsers.length}</span> of{' '}
            {users.length} accounts
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Supabase connected
          </span>
        </div>
      </AdminCard>

      {/* Details modal */}
      <Modal
        open={!!selectedUser}
        onClose={() => setSelectedUser(null)}
        icon={UserRound}
        title="Account details"
        subtitle="Administrative snapshot of this BioSight account"
        size="md"
      >
        {selectedUser && (
          <div>
            <div className="mb-6 flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 text-2xl font-black uppercase text-white shadow-lg shadow-emerald-500/25">
                {selectedUser.name?.[0] || 'U'}
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-xl font-black text-slate-900">{selectedUser.name}</h2>
                <p className="flex items-center gap-1 truncate text-sm text-slate-500">
                  <Mail size={14} /> {selectedUser.email}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Badge toneName={ROLE_TONE[selectedUser.role] || 'slate'}>
                    {selectedUser.role}
                  </Badge>
                  <Badge toneName={STATUS_TONE[selectedUser.status] || 'slate'}>
                    {selectedUser.status}
                  </Badge>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Joined', value: selectedUser.joinDate },
                { label: 'Last active', value: selectedUser.lastActive },
                { label: 'Email verified', value: selectedUser.verified ? 'Yes' : 'Pending' },
                {
                  label: 'Suspension',
                  value: selectedUser.banned ? 'Active' : 'None',
                },
              ].map(({ label, value }) => (
                <div key={label} className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                  <span className="mb-1 block text-[10px] font-black uppercase tracking-wider text-slate-400">
                    {label}
                  </span>
                  <span className="font-bold text-slate-700">{value}</span>
                </div>
              ))}
            </div>

            <div className="mt-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
              <span className="mb-1 block text-[10px] font-black uppercase tracking-wider text-slate-400">
                User ID
              </span>
              <span className="break-all font-mono text-[11px] text-slate-500">
                {selectedUser.id}
              </span>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                onClick={() => {
                  const user = selectedUser;
                  setSelectedUser(null);
                  openEmail(user);
                }}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-slate-200 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
              >
                <Send size={15} /> Send email
              </button>
              <button
                onClick={() => resetPassword(selectedUser)}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-slate-200 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
              >
                <Key size={15} /> Reset link
              </button>
              <button
                onClick={() => setSelectedUser(null)}
                className="flex flex-1 items-center justify-center rounded-2xl bg-slate-900 py-3 text-sm font-bold text-white transition hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Email composer */}
      <Modal
        open={!!emailUser}
        onClose={() => (sendingEmail ? null : setEmailUser(null))}
        icon={Mail}
        title="Send email"
        subtitle={emailUser ? `To ${emailUser.name} - ${emailUser.email}` : ''}
        size="md"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setEmailUser(null)}
              disabled={sendingEmail}
              className={subtleButtonClass}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={sendCustomEmail}
              disabled={sendingEmail || !mailStatus?.configured}
              className={primaryButtonClass}
            >
              {sendingEmail ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              {sendingEmail ? 'Sending...' : 'Send message'}
            </button>
          </div>
        }
      >
        {!mailStatus?.configured && (
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-500" />
            <div>
              <p className="font-bold">Email delivery is not configured yet.</p>
              <p className="mt-0.5 text-amber-700">
                Add <code className="rounded bg-white/70 px-1">SMTP_HOST</code>,{' '}
                <code className="rounded bg-white/70 px-1">SMTP_USER</code> and{' '}
                <code className="rounded bg-white/70 px-1">SMTP_PASS</code> (or a{' '}
                <code className="rounded bg-white/70 px-1">RESEND_API_KEY</code>) to the server
                environment, then reload. See{' '}
                <Link href="/admin/settings" className="font-bold underline">
                  Admin settings
                </Link>
                .
              </p>
            </div>
          </div>
        )}

        <div className="space-y-4">
          <Field label="Subject">
            <input
              type="text"
              value={emailSubject}
              onChange={(event) => setEmailSubject(event.target.value)}
              maxLength={160}
              className={inputClass}
              placeholder="A message from the BioSight team"
            />
          </Field>

          <Field
            label="Message"
            hint="Sent inside the branded BioSight email shell. Replies go to your admin address."
          >
            <textarea
              value={emailMessage}
              onChange={(event) => setEmailMessage(event.target.value)}
              rows={7}
              maxLength={5000}
              className={`${inputClass} resize-y`}
              placeholder={`Hello ${emailUser?.name || 'explorer'},\n\n`}
            />
          </Field>

          <div className="flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-[11px] text-slate-400">
            <MailCheck size={14} className="mt-0.5 shrink-0 text-emerald-400" />
            <span>
              {mailStatus?.configured
                ? `Sending via ${mailStatus.provider} from ${mailStatus.from}.`
                : 'Configure a sender to enable delivery.'}
            </span>
          </div>
        </div>
      </Modal>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-6 right-6 z-[200] w-[min(92vw,380px)] overflow-hidden rounded-2xl border bg-white shadow-2xl shadow-slate-900/15 animate-slide-up ${
            (TOAST_TONE[toast.tone] || TOAST_TONE.info).ring
          }`}
        >
          <div className="flex items-start gap-3 px-4 py-3.5">
            {(() => {
              const Icon = (TOAST_TONE[toast.tone] || TOAST_TONE.info).icon;
              return (
                <Icon
                  size={18}
                  className={`mt-0.5 shrink-0 ${(TOAST_TONE[toast.tone] || TOAST_TONE.info).iconTone}`}
                />
              );
            })()}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-800">{toast.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{toast.message}</p>
            </div>
            <button
              onClick={() => setToast(null)}
              className="rounded-full p-1 text-slate-300 transition hover:bg-slate-100 hover:text-slate-500"
              aria-label="Dismiss"
            >
              <X size={14} />
            </button>
          </div>
          <div className={`h-1 w-full ${(TOAST_TONE[toast.tone] || TOAST_TONE.info).bar}`} />
        </div>
      )}
    </div>
  );
}
