'use client';

import React, { useState, useEffect } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import {
  Search, BookOpen, Target, CheckCircle2, XCircle, BarChart3,
  TrendingUp, Percent,
} from 'lucide-react';
import {
  AdminPageHeader, AdminCard, StatCard, LoadingState, EmptyState, SearchField,
} from '../../../components/admin/AdminUI';
import ExportMenu, { ExportStatus } from '../../../components/admin/ExportMenu';
import useAdminExport from '../../../hooks/useAdminExport';

export default function StudentProgressPage() {
  const [progressData, setProgressData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [scoreFilter, setScoreFilter] = useState('All');
  const [stats, setStats] = useState({ totalCompletions: 0, perfectScores: 0 });
  const { status: exportStatus, run: runExport } = useAdminExport();

  const [supabase] = useState(() =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    )
  );

  useEffect(() => {
    fetchProgressData();
  }, []);

  const fetchProgressData = async () => {
    setLoading(true);

    try {
      // 1. Fetch user progress with material details (lessons/quizzes)
      const { data: progressRecords, error: progressError } = await supabase
        .from('user_progress')
        .select(
          `
          user_id,
          lesson_id,
          is_completed,
          score,
          completed_at,
          saved_answers,
          material_id,
          class_materials (
            title,
            type
          ),
          lessons (
            title
          )
        `
        )
        .order('completed_at', { ascending: false });

      if (progressError) throw progressError;

      // 2. Fetch User Metadata via RPC (same as User Management page)
      const { data: allUsers, error: usersError } = await supabase.rpc('get_all_users');
      if (usersError) throw usersError;

      // 3. Merge the data
      let perfectCount = 0;
      const mergedData = (progressRecords || []).map((record) => {
        const student = allUsers.find((u) => u.id === record.user_id);

        // Calculate Total Questions from saved_answers object keys
        const totalQuestions = record.saved_answers ? Object.keys(record.saved_answers).length : 0;
        const score = record.score || 0;
        const percentage = totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;

        if (percentage === 100) perfectCount++;

        return {
          id: `${record.user_id}-${record.lesson_id}`,
          studentName: student?.metadata?.full_name || student?.email || 'Unknown Student',
          studentEmail: student?.email || 'No email',
          lessonTitle: record.class_materials?.type === 'quiz' && record.class_materials?.title 
          ? record.class_materials.title 
          : (record.lessons?.title || 'Unknown Lesson'),
          moduleTitle: record.class_materials?.type === 'quiz' ? 'Quiz' : 'Module',
          score: score,
          totalQuestions: totalQuestions,
          percentage: percentage,
          dateCompleted: record.completed_at ? new Date(record.completed_at).toLocaleDateString() : 'Unknown Date',
        };
      });

      setProgressData(mergedData);
      setStats({
        totalCompletions: mergedData.length,
        perfectScores: perfectCount,
      });
    } catch (error) {
      console.error('Error fetching progress data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Filter Logic
  const filteredData = progressData.filter((item) => {
    const matchesSearch =
      item.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.lessonTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.moduleTitle.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesScore =
      scoreFilter === 'All' ||
      (scoreFilter === 'Perfect' && item.percentage === 100) ||
      (scoreFilter === 'Strong' && item.percentage >= 80 && item.percentage < 100) ||
      (scoreFilter === 'Needs review' && item.percentage < 80);

    return matchesSearch && matchesScore;
  });

  const averageAccuracy = progressData.length
    ? Math.round(progressData.reduce((sum, item) => sum + item.percentage, 0) / progressData.length)
    : 0;

  const buildExportPayload = () => {
    const uniqueStudents = new Set(filteredData.map((row) => row.studentEmail)).size;

    return {
      filename: 'BioSight_Learning_Analytics',
      title: 'Student Progress',
      subtitle: `Lesson completions and quiz mastery${
        scoreFilter === 'All' ? '' : ` - ${scoreFilter}`
      }${searchTerm ? ` - search "${searchTerm}"` : ''}.`,
      summary: [
        { label: 'Records', value: filteredData.length },
        { label: 'Students', value: uniqueStudents },
        { label: 'Average accuracy', value: `${averageAccuracy}%` },
        {
          label: 'Perfect scores',
          value: filteredData.filter((row) => row.percentage === 100).length,
        },
      ],
      columns: [
        { key: 'studentName', header: 'Student' },
        { key: 'studentEmail', header: 'Email' },
        { key: 'moduleTitle', header: 'Module' },
        { key: 'lessonTitle', header: 'Lesson / quiz' },
        { key: 'score', header: 'Score' },
        { key: 'totalQuestions', header: 'Total' },
        { key: 'percentage', header: 'Accuracy %' },
        { key: 'dateCompleted', header: 'Completed' },
      ],
      rows: filteredData,
    };
  };

  return (
    <div className="space-y-6 pb-10">
      <AdminPageHeader
        icon={BarChart3}
        eyebrow="Learning analytics"
        title="Student Progress"
        description="Track lesson completions and quiz mastery across the BioSight Academy."
        toneName="blue"
        actions={
          <>
            <div className="flex items-center gap-2 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-2.5">
              <TrendingUp size={16} className="text-sky-500" />
              <span className="text-[11px] font-black uppercase tracking-wider text-sky-700">
                {averageAccuracy}% average accuracy
              </span>
            </div>
            <ExportMenu
              onExport={(format) => runExport(format, buildExportPayload())}
              count={filteredData.length}
            />
          </>
        }
      />

      <ExportStatus status={exportStatus} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard icon={BookOpen} label="Completions" value={stats.totalCompletions} toneName="blue" />
        <StatCard icon={Target} label="Perfect scores" value={stats.perfectScores} toneName="emerald" />
        <StatCard icon={Percent} label="Average accuracy" value={`${averageAccuracy}%`} toneName="violet" />
      </div>

      <AdminCard className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
        <SearchField
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by student, lesson, or module..."
          className="flex-1"
        />
        <select
          value={scoreFilter}
          onChange={(e) => setScoreFilter(e.target.value)}
          className="cursor-pointer rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-600 outline-none transition hover:bg-slate-100 focus:border-emerald-300"
        >
          <option value="All">All scores</option>
          <option value="Perfect">Perfect (100%)</option>
          <option value="Strong">Strong (80–99%)</option>
          <option value="Needs review">Needs review (&lt;80%)</option>
        </select>
      </AdminCard>

      <AdminCard className="overflow-hidden">
        {loading ? (
          <LoadingState label="Compiling analytics..." />
        ) : filteredData.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No records found"
            description="Try adjusting your search or score filter."
            action={
              <button
                onClick={() => {
                  setSearchTerm('');
                  setScoreFilter('All');
                }}
                className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700"
              >
                Clear filters
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
                  <th className="px-6 py-3.5">Student</th>
                  <th className="px-6 py-3.5">Module & lesson</th>
                  <th className="px-6 py-3.5">Quiz score</th>
                  <th className="px-6 py-3.5">Completed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredData.map((row) => (
                  <tr key={row.id} className="transition-colors hover:bg-emerald-50/30">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-50 text-sm font-black uppercase text-sky-600 ring-1 ring-sky-100">
                          {row.studentName.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-slate-800">{row.studentName}</p>
                          <p className="truncate text-[10px] uppercase tracking-wider text-slate-400">{row.studentEmail}</p>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <p className="text-sm font-bold text-slate-700">{row.lessonTitle}</p>
                      <span className="mt-1 inline-block rounded-md border border-sky-100 bg-sky-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-600">
                        {row.moduleTitle}
                      </span>
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-10 min-w-[3rem] items-center justify-center rounded-xl border px-2 ${
                            row.percentage >= 80
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-600'
                              : row.percentage >= 50
                              ? 'border-amber-200 bg-amber-50 text-amber-600'
                              : 'border-rose-200 bg-rose-50 text-rose-600'
                          }`}
                        >
                          <span className="text-sm font-black">{row.score}</span>
                          <span className="text-[10px] opacity-70">/{row.totalQuestions}</span>
                        </div>
                        <div className="flex min-w-[5rem] flex-col gap-1">
                          <span
                            className={`flex items-center gap-1 text-xs font-bold ${
                              row.percentage >= 80
                                ? 'text-emerald-600'
                                : row.percentage >= 50
                                ? 'text-amber-600'
                                : 'text-rose-600'
                            }`}
                          >
                            {row.percentage === 100 && <CheckCircle2 size={12} />}
                            {row.percentage < 50 && <XCircle size={12} />}
                            {row.percentage}%
                          </span>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full ${
                                row.percentage >= 80 ? 'bg-emerald-500' : row.percentage >= 50 ? 'bg-amber-400' : 'bg-rose-400'
                              }`}
                              style={{ width: `${Math.min(row.percentage, 100)}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4 text-sm font-medium text-slate-500">{row.dateCompleted}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>
    </div>
  );
}
