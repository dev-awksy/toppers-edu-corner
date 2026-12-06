'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Download, Search, UserCheck } from 'lucide-react';

export default function NotesPage() {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sectionFilter, setSectionFilter] = useState('all');
  const [classFilter, setClassFilter] = useState('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    async function fetchNotes() {
      const { data } = await supabase
        .from('documents')
        .select('*')
        .in('section', ['matric', 'fsc'])
        .eq('status', 'approved')
        .order('created_at', { ascending: false });
      setDocs(data || []);
      setLoading(false);
    }
    fetchNotes();
  }, []);

  const filtered = docs.filter((doc) => {
    const matchesSection = sectionFilter === 'all' || doc.section === sectionFilter;
    const matchesClass = classFilter === 'all' || doc.class_level === classFilter;
    const matchesSearch =
      doc.title.toLowerCase().includes(search.toLowerCase()) ||
      doc.subject.toLowerCase().includes(search.toLowerCase());
    return matchesSection && matchesClass && matchesSearch;
  });

  const getPublicUrl = (path) => {
    const { data } = supabase.storage.from('study-materials').getPublicUrl(path);
    return data.publicUrl;
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Matric & FSc Study Library</h1>
        <p className="text-slate-600 mt-1">Filter verified notes, past papers, and guess papers by class and subject.</p>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 mb-8 grid sm:grid-cols-4 gap-3">
        <div className="sm:col-span-2 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search by title or subject (e.g. Physics, Math)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-emerald-500"
          />
        </div>

        <select
          value={sectionFilter}
          onChange={(e) => setSectionFilter(e.target.value)}
          className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="all">All Levels (Matric & FSc)</option>
          <option value="matric">Matric (9th & 10th)</option>
          <option value="fsc">FSc / ICS (11th & 12th)</option>
        </select>

        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="all">All Classes</option>
          <option value="9th">9th Class</option>
          <option value="10th">10th Class</option>
          <option value="11th">11th Class</option>
          <option value="12th">12th Class</option>
        </select>
      </div>

      {loading ? (
        <p className="text-slate-500">Loading study materials...</p>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-slate-500">
          No documents found matching your filter yet. Check back soon or upload your own notes!
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((doc) => (
            <div key={doc.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between shadow-sm">
              <div>
                <div className="flex flex-wrap gap-2 text-xs font-semibold mb-3">
                  <span className="bg-blue-50 text-blue-700 px-2.5 py-0.5 rounded-md uppercase">{doc.section}</span>
                  {doc.class_level && (
                    <span className="bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-md">{doc.class_level}</span>
                  )}
                  {doc.board && (
                    <span className="bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-md">{doc.board}</span>
                  )}
                </div>

                <h3 className="font-bold text-lg text-slate-900 mb-1">{doc.title}</h3>
                <p className="text-xs font-medium text-slate-500 mb-2">
                  {doc.subject} • {doc.resource_type || 'Notes'}
                </p>
                {doc.description && <p className="text-sm text-slate-600 mb-4">{doc.description}</p>}
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                  {doc.contributor_name || 'Admin'}
                </span>
                <a
                  href={getPublicUrl(doc.file_path)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition"
                >
                  <Download className="w-3.5 h-3.5" /> Open PDF
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
