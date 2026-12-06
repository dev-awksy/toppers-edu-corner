'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { UploadCloud, CheckCircle2 } from 'lucide-react';

export default function ContributePage() {
  const [form, setForm] = useState({
    contributor_name: '',
    title: '',
    section: 'matric',
    class_level: '9th',
    board: 'FBISE',
    subject: '',
    resource_type: 'Notes',
    description: '',
  });
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!file) {
      setError('Please select a PDF document to upload.');
      return;
    }

    setSubmitting(true);
    try {
      const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const filePath = `pending/${Date.now()}-${cleanName}`;

      const { error: uploadError } = await supabase.storage
        .from('study-materials')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { error: dbError } = await supabase.from('documents').insert([
        {
          ...form,
          contributor_name: form.contributor_name.trim() || 'Student Contributor',
          file_path: filePath,
          status: 'pending',
        },
      ]);

      if (dbError) throw dbError;
      setSubmitted(true);
    } catch (err) {
      setError(err.message || 'Upload failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">Submission Received!</h2>
          <p className="text-slate-600 text-sm mb-6">
            Thank you! Your document has been sent to the Admin review queue. Once verified, it will be published on Toppers Study Corner with your name credited.
          </p>
          <button
            onClick={() => {
              setSubmitted(false);
              setFile(null);
              setForm({ ...form, title: '', subject: '', description: '' });
            }}
            className="bg-slate-900 text-white text-sm font-semibold px-5 py-2.5 rounded-xl"
          >
            Submit Another Document
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Contribute Study Material</h1>
        <p className="text-slate-600 mt-1">
          Share your notes or solved papers. Every upload is verified by the Admin before going live.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
        {error && <div className="bg-red-50 text-red-700 text-sm p-3 rounded-lg">{error}</div>}

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold mb-1">Your Name (for Credit)</label>
            <input
              type="text"
              required
              placeholder="e.g. Ayesha Khan"
              value={form.contributor_name}
              onChange={(e) => setForm({ ...form, contributor_name: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1">Category</label>
            <select
              value={form.section}
              onChange={(e) => setForm({ ...form, section: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
            >
              <option value="matric">Matric (9th / 10th)</option>
              <option value="fsc">FSc / ICS (11th / 12th)</option>
              <option value="computer-course">Computer Course</option>
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-semibold mb-1">Class / Level</label>
            <select
              value={form.class_level}
              onChange={(e) => setForm({ ...form, class_level: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
            >
              <option value="9th">9th Class</option>
              <option value="10th">10th Class</option>
              <option value="11th">11th Class</option>
              <option value="12th">12th Class</option>
              <option value="Beginner">Beginner (Course)</option>
              <option value="Intermediate">Intermediate (Course)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1">Board</label>
            <select
              value={form.board}
              onChange={(e) => setForm({ ...form, board: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
            >
              <option value="FBISE">FBISE (Federal)</option>
              <option value="Punjab Board">Punjab Board</option>
              <option value="Sindh Board">Sindh Board</option>
              <option value="KPK Board">KPK Board</option>
              <option value="General">General / Global</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1">Material Type</label>
            <select
              value={form.resource_type}
              onChange={(e) => setForm({ ...form, resource_type: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
            >
              <option value="Notes">Chapter Notes</option>
              <option value="Past Paper">Past Paper</option>
              <option value="Guess Paper">Guess Paper</option>
              <option value="Course Handout">Course Handout</option>
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold mb-1">Subject / Course Track</label>
            <input
              type="text"
              required
              placeholder="e.g. Physics, Chemistry, C++ Basics"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1">Document Title</label>
            <input
              type="text"
              required
              placeholder="e.g. Chapter 1 Kinematics Complete Notes"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold mb-1">Short Description (Optional)</label>
          <textarea
            rows={2}
            placeholder="Briefly describe what is covered in this PDF..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold mb-1">Attach PDF File (Max 20 MB)</label>
          <input
            type="file"
            accept=".pdf"
            required
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition"
        >
          <UploadCloud className="w-5 h-5" />
          {submitting ? 'Uploading for Review...' : 'Submit Document for Verification'}
        </button>
      </form>
    </div>
  );
}
