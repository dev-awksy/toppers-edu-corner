'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Check, Trash2, ExternalLink, UploadCloud, LogOut, Shield, Plus } from 'lucide-react';

export default function AdminPage() {
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState('documents'); // 'documents' | 'mcqs'

  // Documents state
  const [pendingDocs, setPendingDocs] = useState([]);
  const [approvedDocs, setApprovedDocs] = useState([]);
  const [loading, setLoading] = useState(false);

  const [newDoc, setNewDoc] = useState({
    title: '',
    section: 'matric',
    class_level: '9th',
    board: 'FBISE',
    subject: '',
    resource_type: 'Notes',
    description: '',
  });
  const [adminFile, setAdminFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  // MCQs state
  const [mcqs, setMcqs] = useState([]);
  const [newMcq, setNewMcq] = useState({
    section: 'matric',
    class_level: '9th',
    board: 'FBISE',
    subject: '',
    chapter: '',
    question: '',
    option_a: '',
    option_b: '',
    option_c: '',
    option_d: '',
    correct_option: 'A',
    explanation: '',
  });
  const [savingMcq, setSavingMcq] = useState(false);
  const [bulkJson, setBulkJson] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) {
        loadDocuments();
        loadMcqs();
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) {
        loadDocuments();
        loadMcqs();
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  async function loadDocuments() {
    setLoading(true);
    const { data } = await supabase
      .from('documents')
      .select('*')
      .order('created_at', { ascending: false });

    const all = data || [];
    setPendingDocs(all.filter((d) => d.status === 'pending'));
    setApprovedDocs(all.filter((d) => d.status === 'approved'));
    setLoading(false);
  }

  async function loadMcqs() {
    const { data } = await supabase
      .from('mcqs')
      .select('*')
      .order('created_at', { ascending: false });
    setMcqs(data || []);
  }

  async function handleLogin(e) {
    e.preventDefault();
    setAuthError('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthError(error.message);
  }

  async function handleApprove(doc) {
    await supabase.from('documents').update({ status: 'approved' }).eq('id', doc.id);
    loadDocuments();
  }

  async function handleRejectAndDelete(doc) {
    await supabase.storage.from('study-materials').remove([doc.file_path]);
    await supabase.from('documents').delete().eq('id', doc.id);
    loadDocuments();
  }

  async function handleAdminDirectUpload(e) {
    e.preventDefault();
    if (!adminFile) return;
    setUploading(true);

    try {
      const cleanName = adminFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const filePath = `approved/${Date.now()}-${cleanName}`;

      const { error: upErr } = await supabase.storage
        .from('study-materials')
        .upload(filePath, adminFile);
      if (upErr) throw upErr;

      const { error: dbErr } = await supabase.from('documents').insert([
        {
          ...newDoc,
          contributor_name: 'Toppers Study Corner (Official)',
          file_path: filePath,
          status: 'approved',
        },
      ]);
      if (dbErr) throw dbErr;

      setNewDoc({ ...newDoc, title: '', subject: '', description: '' });
      setAdminFile(null);
      loadDocuments();
    } catch (err) {
      alert(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleAddMcq(e) {
    e.preventDefault();
    setSavingMcq(true);
    const { error } = await supabase.from('mcqs').insert([newMcq]);
    setSavingMcq(false);
    if (error) {
      alert(error.message);
      return;
    }
    setNewMcq({
      ...newMcq,
      question: '',
      option_a: '',
      option_b: '',
      option_c: '',
      option_d: '',
      correct_option: 'A',
      explanation: '',
    });
    loadMcqs();
  }

  async function handleBulkImport() {
    try {
      const parsed = JSON.parse(bulkJson);
      if (!Array.isArray(parsed)) throw new Error('JSON must be an array [...] of MCQ objects.');
      const { error } = await supabase.from('mcqs').insert(parsed);
      if (error) throw error;
      setBulkJson('');
      loadMcqs();
      alert(`Imported ${parsed.length} MCQs successfully!`);
    } catch (err) {
      alert('Bulk Import Error: ' + err.message);
    }
  }

  async function handleDeleteMcq(id) {
    await supabase.from('mcqs').delete().eq('id', id);
    loadMcqs();
  }

  const getPublicUrl = (path) => {
    const { data } = supabase.storage.from('study-materials').getPublicUrl(path);
    return data.publicUrl;
  };

  if (!session) {
    return (
      <div className="max-w-md mx-auto px-4 py-20">
        <form onSubmit={handleLogin} className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-xl">
            <Shield className="w-6 h-6 text-emerald-600" />
            <span>Admin Portal Login</span>
          </div>
          {authError && <p className="text-sm text-red-600 bg-red-50 p-2.5 rounded-lg">{authError}</p>}
          <div>
            <label className="block text-sm font-medium mb-1">Admin Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <button type="submit" className="w-full bg-slate-900 text-white font-semibold py-2.5 rounded-xl">
            Sign In
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Admin Control Center</h1>
          <p className="text-slate-600 text-sm">Logged in as {session.user.email}</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-slate-200 p-1 rounded-xl flex text-sm font-semibold">
            <button
              onClick={() => setActiveTab('documents')}
              className={`px-4 py-1.5 rounded-lg transition ${
                activeTab === 'documents' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Documents ({pendingDocs.length} Pending)
            </button>
            <button
              onClick={() => setActiveTab('mcqs')}
              className={`px-4 py-1.5 rounded-lg transition ${
                activeTab === 'mcqs' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              MCQ Quiz Bank ({mcqs.length})
            </button>
          </div>

          <button
            onClick={() => supabase.auth.signOut()}
            className="text-sm font-semibold text-slate-600 hover:text-red-600 flex items-center gap-1.5 ml-2"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </div>

      {/* TAB 1: DOCUMENTS & APPROVALS */}
      {activeTab === 'documents' && (
        <div className="space-y-8">
          <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h2 className="text-xl font-bold mb-4">
              Pending Student Submissions ({pendingDocs.length})
            </h2>
            {loading ? (
              <p className="text-sm text-slate-500">Loading queue...</p>
            ) : pendingDocs.length === 0 ? (
              <p className="text-sm text-slate-500">No pending student uploads waiting for review.</p>
            ) : (
              <div className="space-y-3">
                {pendingDocs.map((doc) => (
                  <div key={doc.id} className="border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="font-bold text-slate-900">{doc.title}</p>
                      <p className="text-xs text-slate-600">
                        {doc.section.toUpperCase()} • {doc.class_level} • {doc.board} • {doc.subject} • Submitted by{' '}
                        <strong>{doc.contributor_name}</strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={getPublicUrl(doc.file_path)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="border border-slate-300 hover:bg-slate-50 text-xs font-semibold px-3 py-2 rounded-lg flex items-center gap-1"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> Inspect PDF
                      </a>
                      <button
                        onClick={() => handleApprove(doc)}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-3 py-2 rounded-lg flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" /> Approve & Publish
                      </button>
                      <button
                        onClick={() => handleRejectAndDelete(doc)}
                        className="bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold px-3 py-2 rounded-lg flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h2 className="text-xl font-bold mb-4">Upload Official Document Directly (Auto-Published)</h2>
            <form onSubmit={handleAdminDirectUpload} className="grid sm:grid-cols-3 gap-4">
              <select
                value={newDoc.section}
                onChange={(e) => setNewDoc({ ...newDoc, section: e.target.value })}
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="matric">Matric</option>
                <option value="fsc">FSc / ICS</option>
                <option value="computer-course">Computer Course</option>
              </select>

              <select
                value={newDoc.class_level}
                onChange={(e) => setNewDoc({ ...newDoc, class_level: e.target.value })}
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="9th">9th Class</option>
                <option value="10th">10th Class</option>
                <option value="11th">11th Class</option>
                <option value="12th">12th Class</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
              </select>

              <select
                value={newDoc.board}
                onChange={(e) => setNewDoc({ ...newDoc, board: e.target.value })}
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="FBISE">FBISE</option>
                <option value="Punjab Board">Punjab Board</option>
                <option value="General">General / Global</option>
              </select>

              <input
                type="text"
                required
                placeholder="Subject / Course (e.g. Physics, Web Dev)"
                value={newDoc.subject}
                onChange={(e) => setNewDoc({ ...newDoc, subject: e.target.value })}
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />

              <input
                type="text"
                required
                placeholder="Document Title"
                value={newDoc.title}
                onChange={(e) => setNewDoc({ ...newDoc, title: e.target.value })}
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm sm:col-span-2"
              />

              <input
                type="file"
                accept=".pdf"
                required
                onChange={(e) => setAdminFile(e.target.files?.[0] || null)}
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm sm:col-span-2"
              />

              <button
                type="submit"
                disabled={uploading}
                className="bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2 px-4 rounded-lg text-sm flex items-center justify-center gap-2"
              >
                <UploadCloud className="w-4 h-4" />
                {uploading ? 'Publishing...' : 'Upload & Publish'}
              </button>
            </form>
          </section>

          <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h2 className="text-xl font-bold mb-4">Published Documents ({approvedDocs.length})</h2>
            <div className="space-y-2">
              {approvedDocs.map((doc) => (
                <div key={doc.id} className="flex items-center justify-between text-sm py-2 border-b border-slate-100">
                  <span>
                    <strong>{doc.title}</strong> — <span className="text-slate-500">{doc.subject} ({doc.section})</span>
                  </span>
                  <button
                    onClick={() => handleRejectAndDelete(doc)}
                    className="text-red-600 hover:underline text-xs font-semibold"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: MCQ QUIZ BANK MANAGER */}
      {activeTab === 'mcqs' && (
        <div className="space-y-8">
          <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h2 className="text-xl font-bold mb-4">Add New MCQ Question</h2>
            <form onSubmit={handleAddMcq} className="space-y-4">
              <div className="grid sm:grid-cols-4 gap-3">
                <select
                  value={newMcq.section}
                  onChange={(e) => setNewMcq({ ...newMcq, section: e.target.value })}
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value="matric">Matric</option>
                  <option value="fsc">FSc / ICS</option>
                  <option value="computer-course">Computer Course</option>
                </select>

                <select
                  value={newMcq.class_level}
                  onChange={(e) => setNewMcq({ ...newMcq, class_level: e.target.value })}
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value="9th">9th Class</option>
                  <option value="10th">10th Class</option>
                  <option value="11th">11th Class</option>
                  <option value="12th">12th Class</option>
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                </select>

                <input
                  type="text"
                  required
                  placeholder="Subject (e.g. Physics, C++)"
                  value={newMcq.subject}
                  onChange={(e) => setNewMcq({ ...newMcq, subject: e.target.value })}
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />

                <input
                  type="text"
                  required
                  placeholder="Chapter (e.g. Chapter 1: Kinematics)"
                  value={newMcq.chapter}
                  onChange={(e) => setNewMcq({ ...newMcq, chapter: e.target.value })}
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <input
                type="text"
                required
                placeholder="Enter the MCQ Question statement..."
                value={newMcq.question}
                onChange={(e) => setNewMcq({ ...newMcq, question: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />

              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Option A"
                  value={newMcq.option_a}
                  onChange={(e) => setNewMcq({ ...newMcq, option_a: e.target.value })}
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Option B"
                  value={newMcq.option_b}
                  onChange={(e) => setNewMcq({ ...newMcq, option_b: e.target.value })}
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Option C"
                  value={newMcq.option_c}
                  onChange={(e) => setNewMcq({ ...newMcq, option_c: e.target.value })}
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Option D"
                  value={newMcq.option_d}
                  onChange={(e) => setNewMcq({ ...newMcq, option_d: e.target.value })}
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div className="grid sm:grid-cols-4 gap-3">
                <select
                  value={newMcq.correct_option}
                  onChange={(e) => setNewMcq({ ...newMcq, correct_option: e.target.value })}
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white font-semibold"
                >
                  <option value="A">Correct: Option A</option>
                  <option value="B">Correct: Option B</option>
                  <option value="C">Correct: Option C</option>
                  <option value="D">Correct: Option D</option>
                </select>

                <input
                  type="text"
                  placeholder="Short explanation (shown after answering)"
                  value={newMcq.explanation}
                  onChange={(e) => setNewMcq({ ...newMcq, explanation: e.target.value })}
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm sm:col-span-2"
                />

                <button
                  type="submit"
                  disabled={savingMcq}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2 px-4 rounded-lg text-sm flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  {savingMcq ? 'Saving...' : 'Save MCQ'}
                </button>
              </div>
            </form>
          </section>

          {/* Bulk JSON Import */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-3">
            <h2 className="text-lg font-bold">Bulk Import MCQs (JSON Array)</h2>
            <p className="text-xs text-slate-500">
              Paste a JSON array of MCQs to upload dozens of chapter questions at once.
            </p>
            <textarea
              rows={3}
              placeholder='[{"section":"matric","class_level":"9th","board":"FBISE","subject":"Chemistry","chapter":"Chapter 1","question":"...","option_a":"...","option_b":"...","option_c":"...","option_d":"...","correct_option":"A","explanation":"..."}]'
              value={bulkJson}
              onChange={(e) => setBulkJson(e.target.value)}
              className="w-full border border-slate-300 rounded-lg p-3 text-xs font-mono"
            />
            <button
              onClick={handleBulkImport}
              disabled={!bulkJson.trim()}
              className="bg-slate-900 disabled:opacity-40 text-white text-xs font-semibold px-4 py-2 rounded-lg"
            >
              Import JSON Questions
            </button>
          </section>

          {/* Existing Question Bank */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h2 className="text-xl font-bold mb-4">Question Bank ({mcqs.length})</h2>
            <div className="space-y-3">
              {mcqs.map((q) => (
                <div key={q.id} className="border border-slate-200 rounded-xl p-4 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-emerald-700">
                      {q.section.toUpperCase()} • {q.class_level} • {q.subject} • {q.chapter}
                    </p>
                    <p className="font-bold text-slate-900 text-sm mt-1">{q.question}</p>
                    <p className="text-xs text-slate-600 mt-1">
                      Correct: <strong>Option {q.correct_option}</strong> ({q[`option_${q.correct_option.toLowerCase()}`]})
                    </p>
                  </div>
                  <button
                    onClick={() => handleDeleteMcq(q.id)}
                    className="text-red-600 hover:underline text-xs font-semibold shrink-0"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
