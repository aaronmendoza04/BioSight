'use client';

import React, { useState, useEffect } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import {
  AlertTriangle, Trash2, CheckCircle, Activity, ShieldAlert, MessageSquareWarning, Clock, UserRound,
} from 'lucide-react';
import { AdminPageHeader, AdminCard, LoadingState, EmptyState, Badge } from '../../../components/admin/AdminUI';
import useRealtimeRefresh from '../../../hooks/useRealtimeRefresh';

export default function AdminReportsPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);

  const [supabase] = useState(() =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    )
  );

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    const { data, error } = await supabase
      .from('reported_comments')
      .select(
        `
        id,
        reason,
        status,
        created_at,
        post_comments (
          id,
          content,
          user_name
        )
      `
      )
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching reports:', error);
    } else {
      const validReports = data.filter((report) => report.post_comments !== null);
      setReports(validReports);
    }
    setLoading(false);
  };

  useRealtimeRefresh({
    supabase,
    channelName: 'admin-reports-live',
    tables: ['reported_comments', 'post_comments'],
    onChange: fetchReports,
  });

  const handleDeleteComment = async (commentId, reportId) => {
    if (!window.confirm('Are you sure you want to permanently delete this comment?')) return;
    setActionLoading(reportId);

    const { error } = await supabase.from('post_comments').delete().eq('id', commentId);

    if (!error) {
      setReports(reports.filter((r) => r.id !== reportId));
    } else {
      alert('Failed to delete comment.');
    }
    setActionLoading(null);
  };

  const handleDismissReport = async (reportId) => {
    setActionLoading(reportId);

    const { error } = await supabase
      .from('reported_comments')
      .update({ status: 'reviewed' })
      .eq('id', reportId);

    if (!error) {
      setReports(reports.filter((r) => r.id !== reportId));
    } else {
      alert('Failed to dismiss report.');
    }
    setActionLoading(null);
  };

  const timeAgo = (dateString) => {
    const diffInSeconds = Math.floor((new Date() - new Date(dateString)) / 1000);
    if (diffInSeconds < 60) return `${diffInSeconds} secs ago`;
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} mins ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
    return `${Math.floor(diffInSeconds / 86400)} days ago`;
  };

  if (loading) {
    return <LoadingState label="Loading moderation queue..." />;
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={ShieldAlert}
        eyebrow="Community safety"
        title="Moderation Center"
        description="Keep the discovery feed welcoming by reviewing flagged community comments."
        toneName="rose"
        actions={
          <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5">
            <AlertTriangle size={16} className="text-rose-500" />
            <span className="text-[11px] font-black uppercase tracking-wider text-rose-700">
              {reports.length} pending
            </span>
          </div>
        }
      />

      {reports.length === 0 ? (
        <EmptyState
          icon={CheckCircle}
          title="Queue is clear"
          description="No pending reports right now. The community is in good shape."
          action={
            <button
              onClick={fetchReports}
              className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700"
            >
              <Activity size={16} /> Refresh queue
            </button>
          }
        />
      ) : (
        <AdminCard className="overflow-hidden">
          <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-500">
              <MessageSquareWarning size={17} />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-800">Action required</h3>
              <p className="text-xs text-slate-400">Flagged comments waiting for a decision</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm text-slate-600">
              <thead className="bg-slate-50/70 text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
                <tr>
                  <th className="px-6 py-3.5">Reported</th>
                  <th className="px-6 py-3.5">Reason</th>
                  <th className="px-6 py-3.5">Author</th>
                  <th className="w-1/3 px-6 py-3.5">Comment</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reports.map((report) => (
                  <tr key={report.id} className="transition-colors hover:bg-rose-50/30">
                    <td className="whitespace-nowrap px-6 py-4">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400">
                        <Clock size={12} /> {timeAgo(report.created_at)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <Badge toneName="rose">{report.reason}</Badge>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-xs font-black uppercase text-slate-500">
                          {report.post_comments.user_name?.charAt(0) || <UserRound size={14} />}
                        </div>
                        <span className="font-bold text-slate-700">@{report.post_comments.user_name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-sm font-medium text-slate-700">
                        “{report.post_comments.content}”
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleDismissReport(report.id)}
                          disabled={actionLoading === report.id}
                          className="flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-200 hover:text-slate-800 disabled:opacity-50"
                        >
                          <CheckCircle size={14} /> Dismiss
                        </button>
                        <button
                          onClick={() => handleDeleteComment(report.post_comments.id, report.id)}
                          disabled={actionLoading === report.id}
                          className="flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-100 disabled:opacity-50"
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AdminCard>
      )}
    </div>
  );
}
