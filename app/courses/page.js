'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Monitor, Download, UserCheck } from 'lucide-react';

export default function CoursesPage() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchCourses() {
      const { data } = await supabase
        .from('documents')
        .select('*')
        .eq('section', 'computer-course')
        .eq('status', 'approved')
        .order('created_at', { ascending: false });
      setCourses(data || []);
      setLoading(false);
    }
    fetchCourses();
  }, []);

  const getPublicUrl = (path) => {
    const { data } = supabase.storage.from('study-materials').getPublicUrl(path);
    return data.publicUrl;
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Computer & Tech Courses</h1>
        <p className="text-slate-600 mt-1">Structured guides, handouts, and practical modules for learners worldwide.</p>
      </div>

      {loading ? (
        <p className="text-slate-500">Loading courses...</p>
      ) : courses.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-slate-500">
          Course modules are being uploaded soon. Log into Admin to publish your first computer course handout!
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {courses.map((item) => (
            <div key={item.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between shadow-sm">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold mb-3">
                  <span className="bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-md flex items-center gap-1">
                    <Monitor className="w-3.5 h-3.5" /> {item.subject}
                  </span>
                  {item.class_level && (
                    <span className="bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-md">{item.class_level}</span>
                  )}
                </div>

                <h3 className="font-bold text-lg text-slate-900 mb-2">{item.title}</h3>
                {item.description && <p className="text-sm text-slate-600 mb-4">{item.description}</p>}
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                  {item.contributor_name || 'Admin'}
                </span>
                <a
                  href={getPublicUrl(item.file_path)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition"
                >
                  <Download className="w-3.5 h-3.5" /> Access Material
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
