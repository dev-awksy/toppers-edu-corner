import './globals.css';
import Link from 'next/link';
import { GraduationCap } from 'lucide-react';

export const metadata = {
  title: 'Toppers Study Corner | Matric, FSc Notes & Computer Courses',
  description: 'Verified Matric & FSc study notes, past papers, MCQ practice quizzes, and practical computer courses.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <header className="sticky top-0 z-50 bg-slate-900 text-white border-b border-slate-800">
          <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2.5 font-bold text-lg tracking-tight">
              <div className="bg-emerald-500 text-slate-950 p-1.5 rounded-lg">
                <GraduationCap className="w-5 h-5" />
              </div>
              <span>Toppers Study Corner</span>
            </Link>

            <nav className="flex items-center gap-5 text-sm font-medium">
              <Link href="/" className="hover:text-emerald-400 transition">Home</Link>
              <Link href="/notes" className="hover:text-emerald-400 transition">Matric & FSc</Link>
              <Link href="/quizzes" className="hover:text-emerald-400 transition">MCQ Quizzes</Link>
              <Link href="/courses" className="hover:text-emerald-400 transition">Computer Courses</Link>
              <Link
                href="/contribute"
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold px-3.5 py-1.5 rounded-lg transition"
              >
                Upload Notes
              </Link>
              <Link href="/admin" className="text-slate-400 hover:text-white transition">Admin</Link>
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="bg-slate-900 text-slate-400 text-sm py-8 border-t border-slate-800 mt-16">
          <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-4">
            <p className="font-semibold text-white">Toppers Study Corner</p>
            <p>© 2026 Toppers Study Corner. Built for Students Worldwide.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
