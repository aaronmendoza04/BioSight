'use client';

import React, { useState, useEffect } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import {
  Plus, Search, Activity, UserCircle, GraduationCap, Upload, Edit, Trash2, Users,
  CheckCircle, Archive, ImagePlus, Sparkles,
} from 'lucide-react';
import {
  AdminPageHeader, AdminCard, LoadingState, SearchField, Badge, StatCard, Modal,
  Field, inputClass, primaryButtonClass, subtleButtonClass,
} from '../../../components/admin/AdminUI';

export default function StudentDirectoryPage() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null); // Tracks if we are editing
  const [formData, setFormData] = useState({
    full_name: '',
    date_of_birth: '',
    date_joined: '',
    status: 'Active',
    notes: '',
    profile_image_url: '', // Added this to track existing image
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [saving, setSaving] = useState(false);

  const [supabase] = useState(() =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    )
  );

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    const { data, error } = await supabase
      .from('stairway_students')
      .select('*')
      .order('date_joined', { ascending: false });

    if (!error) setStudents(data || []);
    setLoading(false);
  };

  // --- CRUD OPERATIONS ---

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    let finalImageUrl = formData.profile_image_url || null; // Keep existing image by default

    // 1. Upload new image if a file was selected
    if (imageFile) {
      const fileExt = imageFile.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('student_profiles')
        .upload(fileName, imageFile);

      if (uploadError) {
        alert('Failed to upload image. Please ensure you added the Storage Policy in Supabase!');
        setSaving(false);
        return;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from('student_profiles').getPublicUrl(fileName);

      finalImageUrl = publicUrl;
    }

    // Prepare data to save
    const payload = {
      full_name: formData.full_name,
      date_of_birth: formData.date_of_birth || null,
      date_joined: formData.date_joined || null,
      status: formData.status,
      notes: formData.notes,
      profile_image_url: finalImageUrl,
    };

    // 2. Either UPDATE or INSERT
    if (editingStudent) {
      const { data, error } = await supabase
        .from('stairway_students')
        .update(payload)
        .eq('id', editingStudent.id)
        .select();

      if (!error && data) {
        setStudents(students.map((s) => (s.id === editingStudent.id ? data[0] : s)));
        closeModal();
      } else {
        alert('Error updating student.');
      }
    } else {
      const { data, error } = await supabase
        .from('stairway_students')
        .insert([payload])
        .select();

      if (!error && data) {
        setStudents([data[0], ...students]);
        closeModal();
      } else {
        alert('Error adding student.');
      }
    }

    setSaving(false);
  };

  const handleDelete = async (id, name) => {
    if (
      window.confirm(
        `Are you sure you want to completely delete the record for ${name}? This action cannot be undone.`
      )
    ) {
      const { error } = await supabase.from('stairway_students').delete().eq('id', id);

      if (!error) {
        setStudents(students.filter((s) => s.id !== id));
      } else {
        alert('Failed to delete student record.');
      }
    }
  };

  // --- MODAL CONTROLS ---

  const openAddModal = () => {
    setEditingStudent(null);
    setFormData({ full_name: '', date_of_birth: '', date_joined: '', status: 'Active', notes: '', profile_image_url: '' });
    setImageFile(null);
    setImagePreview(null);
    setIsModalOpen(true);
  };

  const openEditModal = (student) => {
    setEditingStudent(student);
    setFormData({
      full_name: student.full_name || '',
      date_of_birth: student.date_of_birth || '',
      date_joined: student.date_joined || '',
      status: student.status || 'Active',
      notes: student.notes || '',
      profile_image_url: student.profile_image_url || '',
    });
    setImageFile(null);
    setImagePreview(student.profile_image_url || null); // Load their existing image if they have one
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingStudent(null);
    setImageFile(null);
    setImagePreview(null);
  };

  // Helper to calculate age from DOB
  const calculateAge = (dobString) => {
    if (!dobString) return 'N/A';
    const today = new Date();
    const birthDate = new Date(dobString);
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const filteredStudents = students.filter((s) =>
    (s.full_name || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const activeCount = students.filter((s) => s.status === 'Active').length;
  const alumniCount = students.filter((s) => s.status === 'Alumni').length;

  if (loading) {
    return <LoadingState label="Loading foundation directory..." />;
  }

  return (
    <div className="space-y-6 pb-10">
      <AdminPageHeader
        icon={GraduationCap}
        eyebrow="Partner foundation"
        title="Foundation Directory"
        description="Manage learner profiles for Stairway Foundation students enrolled in BioSight."
        actions={
          <button onClick={openAddModal} className={primaryButtonClass}>
            <Plus size={18} /> Add student
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard icon={Users} label="Total students" value={students.length} toneName="blue" />
        <StatCard icon={CheckCircle} label="Active learners" value={activeCount} toneName="emerald" />
        <StatCard icon={Archive} label="Alumni" value={alumniCount} toneName="violet" />
      </div>

      <AdminCard className="p-4">
        <SearchField
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search students by name..."
        />
      </AdminCard>

      {/* Table */}
      <AdminCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm text-slate-600">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
              <tr>
                <th className="px-6 py-3.5">Student profile</th>
                <th className="px-6 py-3.5">Age</th>
                <th className="px-6 py-3.5">Date joined</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5">Notes</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.length > 0 ? (
                filteredStudents.map((student) => (
                  <tr key={student.id} className="group transition-colors hover:bg-emerald-50/30">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        {student.profile_image_url ? (
                          <img
                            src={student.profile_image_url}
                            alt={student.full_name}
                            className="h-10 w-10 rounded-full border-2 border-white object-cover shadow-sm ring-1 ring-slate-200"
                          />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-100 text-sm font-black text-sky-600 ring-1 ring-sky-200">
                            {(student.full_name || 'S').charAt(0).toUpperCase()}
                          </div>
                        )}
                        <span className="font-bold text-slate-800">{student.full_name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-medium">{calculateAge(student.date_of_birth)} yrs</td>
                    <td className="px-6 py-4 text-slate-500">
                      {student.date_joined ? new Date(student.date_joined).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="px-6 py-4">
                      <Badge toneName={student.status === 'Active' ? 'emerald' : 'slate'} dot>
                        {student.status}
                      </Badge>
                    </td>
                    <td className="max-w-[180px] truncate px-6 py-4 text-xs italic text-slate-400">
                      {student.notes || 'No notes.'}
                    </td>

                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5 opacity-0 transition-opacity group-hover:opacity-100">
                        <button
                          onClick={() => openEditModal(student)}
                          className="rounded-lg p-2 text-sky-500 transition hover:bg-sky-50"
                          title="Edit student"
                        >
                          <Edit size={16} strokeWidth={2.5} />
                        </button>
                        <button
                          onClick={() => handleDelete(student.id, student.full_name)}
                          className="rounded-lg p-2 text-rose-500 transition hover:bg-rose-50"
                          title="Delete student"
                        >
                          <Trash2 size={16} strokeWidth={2.5} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center text-sm text-slate-400">
                    No students found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </AdminCard>

      {/* Add / Edit student modal */}
      <Modal
        open={isModalOpen}
        onClose={closeModal}
        icon={UserCircle}
        title={editingStudent ? 'Edit student record' : 'Enroll new student'}
        subtitle={editingStudent ? 'Update this learner’s profile details' : 'Create a profile for a Stairway Foundation learner'}
        size="md"
        footer={
          <div className="flex gap-3">
            <button type="button" onClick={closeModal} className="flex-1 rounded-2xl py-3 text-sm font-bold text-slate-500 transition hover:bg-slate-100">
              Cancel
            </button>
            <button
              type="submit"
              form="student-form"
              disabled={saving}
              className="flex-1 rounded-2xl bg-gradient-to-r from-emerald-600 to-green-600 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-500/20 transition hover:from-emerald-500 hover:to-green-500 disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingStudent ? 'Update record' : 'Save record'}
            </button>
          </div>
        }
      >
        <form id="student-form" onSubmit={handleSubmit} className="space-y-4">
          {/* Image upload */}
          <div className="flex flex-col items-center justify-center">
            <div className="group relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-dashed border-slate-200 bg-slate-50 transition-colors hover:border-emerald-300 hover:bg-emerald-50/50">
              {imagePreview ? (
                <img src={imagePreview} alt="Preview" className="h-full w-full object-cover" />
              ) : (
                <div className="flex flex-col items-center text-center text-slate-400">
                  <ImagePlus size={24} className="mb-1 transition-colors group-hover:text-emerald-500" />
                  <span className="text-[9px] font-black uppercase tracking-wider">Upload</span>
                </div>
              )}
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
            </div>
            <p className="mt-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Profile picture
            </p>
          </div>

          <Field label="Full name *">
            <input
              required
              type="text"
              value={formData.full_name}
              onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
              className={inputClass}
              placeholder="e.g. Juan Dela Cruz"
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Date of birth">
              <input
                type="date"
                value={formData.date_of_birth}
                onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Date joined">
              <input
                type="date"
                value={formData.date_joined}
                onChange={(e) => setFormData({ ...formData, date_joined: e.target.value })}
                className={inputClass}
              />
            </Field>
          </div>

          <Field label="Current status">
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className={inputClass}
            >
              <option value="Active">Active</option>
              <option value="Alumni">Alumni</option>
            </select>
          </Field>

          <Field label="Important notes">
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows="3"
              className={`${inputClass} resize-none`}
              placeholder="Any background information..."
            />
          </Field>
        </form>
      </Modal>
    </div>
  );
}
