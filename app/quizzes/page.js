'use client';

import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { CheckCircle2, XCircle, Clock, RotateCcw, Play, Award, HelpCircle } from 'lucide-react';

export default function QuizzesPage() {
  const [allMcqs, setAllMcqs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [sectionFilter, setSectionFilter] = useState('all');
  const [classFilter, setClassFilter] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [chapterFilter, setChapterFilter] = useState('all');
  const [questionLimit, setQuestionLimit] = useState(10);
  const [timerEnabled, setTimerEnabled] = useState(true);

  // Active Quiz State
  const [stage, setStage] = useState('lobby'); // 'lobby' | 'playing' | 'results'
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [timeLeft, setTimeLeft] = useState(0);

  useEffect(() => {
    async function loadMcqs() {
      const { data } = await supabase
        .from('mcqs')
        .select('*')
        .order('created_at', { ascending: false });
      setAllMcqs(data || []);
      setLoading(false);
    }
    loadMcqs();
  }, []);

  // Dynamically derive available subjects and chapters from filtered questions
  const baseFiltered = useMemo(() => {
    return allMcqs.filter((q) => {
      const matchSection = sectionFilter === 'all' || q.section === sectionFilter;
      const matchClass = classFilter === 'all' || q.class_level === classFilter;
      return matchSection && matchClass;
    });
  }, [allMcqs, sectionFilter, classFilter]);

  const availableSubjects = useMemo(() => {
    return [...new Set(baseFiltered.map((q) => q.subject))];
  }, [baseFiltered]);

  const subjectFiltered = useMemo(() => {
    return baseFiltered.filter(
      (q) => subjectFilter === 'all' || q.subject === subjectFilter
    );
  }, [baseFiltered, subjectFilter]);

  const availableChapters = useMemo(() => {
    return [...new Set(subjectFiltered.map((q) => q.chapter))];
  }, [subjectFiltered]);

  const matchingMcqs = useMemo(() => {
    return subjectFiltered.filter(
      (q) => chapterFilter === 'all' || q.chapter === chapterFilter
    );
  }, [subjectFiltered, chapterFilter]);

  // Countdown Timer
  useEffect(() => {
    if (stage !== 'playing' || !timerEnabled) return;
    if (timeLeft <= 0) {
      setStage('results');
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [stage, timerEnabled, timeLeft]);

  function startQuiz() {
    if (matchingMcqs.length === 0) return;
    const shuffled = [...matchingMcqs].sort(() => Math.random() - 0.5);
    const chosen = shuffled.slice(0, questionLimit);
    setQuizQuestions(chosen);
    setCurrentIndex(0);
    setSelectedOption(null);
    setAnswers([]);
    setTimeLeft(chosen.length * 60); // 1 minute per MCQ
    setStage('playing');
  }

  function handleSelectOption(optKey) {
    if (selectedOption) return; // lock answer once selected
    const currentQ = quizQuestions[currentIndex];
    const isCorrect = optKey === currentQ.correct_option;
    setSelectedOption(optKey);
    setAnswers((prev) => [...prev, { mcq: currentQ, chosen: optKey, isCorrect }]);
  }

  function handleNext() {
    if (currentIndex + 1 < quizQuestions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
    } else {
      setStage('results');
    }
  }

  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
  };

  const correctCount = answers.filter((a) => a.isCorrect).length;
  const percentage =
    quizQuestions.length > 0 ? Math.round((correctCount / quizQuestions.length) * 100) : 0;

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      {/* STAGE 1: QUIZ SETUP LOBBY */}
      {stage === 'lobby' && (
        <div>
          <div className="mb-8">
            <span className="inline-block bg-emerald-500/10 text-emerald-700 text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full mb-2">
              SLO Exam Practice & Skill Tests
            </span>
            <h1 className="text-3xl font-bold text-slate-900">MCQ Practice Quiz Engine</h1>
            <p className="text-slate-600 mt-1">
              Select your class, subject, and chapter to test your preparation with instant explanations.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-1.5">Program / Section</label>
                <select
                  value={sectionFilter}
                  onChange={(e) => {
                    setSectionFilter(e.target.value);
                    setSubjectFilter('all');
                    setChapterFilter('all');
                  }}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white"
                >
                  <option value="all">All Sections</option>
                  <option value="matric">Matric (9th & 10th)</option>
                  <option value="fsc">FSc / ICS (11th & 12th)</option>
                  <option value="computer-course">Computer Courses</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5">Class / Level</label>
                <select
                  value={classFilter}
                  onChange={(e) => {
                    setClassFilter(e.target.value);
                    setSubjectFilter('all');
                    setChapterFilter('all');
                  }}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white"
                >
                  <option value="all">All Classes</option>
                  <option value="9th">9th Class</option>
                  <option value="10th">10th Class</option>
                  <option value="11th">11th Class</option>
                  <option value="12th">12th Class</option>
                  <option value="Beginner">Beginner (Course)</option>
                  <option value="Intermediate">Intermediate (Course)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5">Subject / Course</label>
                <select
                  value={subjectFilter}
                  onChange={(e) => {
                    setSubjectFilter(e.target.value);
                    setChapterFilter('all');
                  }}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white"
                >
                  <option value="all">All Subjects ({availableSubjects.length})</option>
                  {availableSubjects.map((subj) => (
                    <option key={subj} value={subj}>{subj}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5">Chapter / Module</label>
                <select
                  value={chapterFilter}
                  onChange={(e) => setChapterFilter(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white"
                >
                  <option value="all">All Chapters ({availableChapters.length})</option>
                  {availableChapters.map((chap) => (
                    <option key={chap} value={chap}>{chap}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-sm font-semibold mb-1.5">Number of Questions</label>
                <select
                  value={questionLimit}
                  onChange={(e) => setQuestionLimit(Number(e.target.value))}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white"
                >
                  <option value={5}>5 Questions (Quick Drill)</option>
                  <option value={10}>10 Questions (Standard)</option>
                  <option value={20}>20 Questions (Board Practice)</option>
                  <option value={100}>All Matching Questions</option>
                </select>
              </div>

              <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 mt-1 sm:mt-6">
                <div>
                  <p className="text-sm font-semibold text-slate-900">Exam Timer</p>
                  <p className="text-xs text-slate-500">1 minute per question</p>
                </div>
                <input
                  type="checkbox"
                  checked={timerEnabled}
                  onChange={(e) => setTimerEnabled(e.target.checked)}
                  className="w-5 h-5 accent-emerald-600 cursor-pointer"
                />
              </div>
            </div>

            <div className="bg-slate-900 text-white rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <p className="text-sm text-slate-300">
                  {loading
                    ? 'Loading question bank...'
                    : `${matchingMcqs.length} verified MCQ(s) available for this selection`}
                </p>
              </div>
              <button
                onClick={startQuiz}
                disabled={loading || matchingMcqs.length === 0}
                className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-bold px-6 py-3 rounded-xl flex items-center justify-center gap-2 transition"
              >
                <Play className="w-4 h-4" /> Start Practice Quiz
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 2: ACTIVE QUIZ RUNNER */}
      {stage === 'playing' && quizQuestions[currentIndex] && (() => {
        const currentQ = quizQuestions[currentIndex];
        const options = [
          { key: 'A', text: currentQ.option_a },
          { key: 'B', text: currentQ.option_b },
          { key: 'C', text: currentQ.option_c },
          { key: 'D', text: currentQ.option_d },
        ];

        return (
          <div className="space-y-6">
            {/* Top Bar */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between shadow-sm">
              <div>
                <span className="text-xs font-semibold text-emerald-700 uppercase">
                  {currentQ.subject} • {currentQ.class_level}
                </span>
                <p className="text-sm font-bold text-slate-900">
                  Question {currentIndex + 1} of {quizQuestions.length}
                </p>
              </div>

              <div className="flex items-center gap-4">
                <span className="text-xs font-semibold bg-slate-100 px-3 py-1.5 rounded-lg">
                  Score: {correctCount}/{answers.length}
                </span>
                {timerEnabled && (
                  <span className="text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 px-3 py-1.5 rounded-lg flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" /> {formatTime(timeLeft)}
                  </span>
                )}
              </div>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
              <div
                className="bg-emerald-500 h-full transition-all duration-300"
                style={{ width: `${((currentIndex + 1) / quizQuestions.length) * 100}%` }}
              />
            </div>

            {/* Question Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
              <div>
                <p className="text-xs text-slate-500 mb-2">{currentQ.chapter}</p>
                <h2 className="text-xl font-bold text-slate-900 leading-snug">{currentQ.question}</h2>
              </div>

              <div className="space-y-3">
                {options.map((opt) => {
                  const isChosen = selectedOption === opt.key;
                  const isCorrect = currentQ.correct_option === opt.key;

                  let style = 'border-slate-200 hover:border-slate-400 bg-white';
                  if (selectedOption) {
                    if (isCorrect) {
                      style = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold';
                    } else if (isChosen) {
                      style = 'border-red-500 bg-red-50 text-red-950';
                    } else {
                      style = 'border-slate-200 opacity-60';
                    }
                  }

                  return (
                    <button
                      key={opt.key}
                      onClick={() => handleSelectOption(opt.key)}
                      disabled={Boolean(selectedOption)}
                      className={`w-full text-left border-2 rounded-xl p-4 flex items-center justify-between transition ${style}`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-800 font-bold text-xs flex items-center justify-center">
                          {opt.key}
                        </span>
                        <span className="text-sm sm:text-base">{opt.text}</span>
                      </div>
                      {selectedOption && isCorrect && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />}
                      {selectedOption && isChosen && !isCorrect && <XCircle className="w-5 h-5 text-red-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {/* Instant Explanation Box */}
              {selectedOption && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-start gap-2">
                    <HelpCircle className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {selectedOption === currentQ.correct_option
                          ? 'Correct Answer!'
                          : `Incorrect — Correct Option is ${currentQ.correct_option}`}
                      </p>
                      <p className="text-sm text-slate-600 mt-1">
                        {currentQ.explanation || 'Review this concept in your chapter notes.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      onClick={handleNext}
                      className="bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition"
                    >
                      {currentIndex + 1 < quizQuestions.length ? 'Next Question →' : 'View Final Score'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* STAGE 3: FINAL SCORECARD & REVIEW */}
      {stage === 'results' && (
        <div className="space-y-8">
          <div className="bg-slate-900 text-white rounded-2xl p-8 text-center shadow-sm">
            <Award className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
            <h1 className="text-3xl font-extrabold mb-1">Quiz Completed!</h1>
            <p className="text-slate-300 text-sm mb-6">
              {percentage >= 80
                ? 'Outstanding performance! Topper-level mastery.'
                : percentage >= 50
                ? 'Good job! Review the missed explanations below to hit 100%.'
                : 'Keep practicing! Revisit the chapter notes and try again.'}
            </p>

            <div className="inline-flex items-center gap-6 bg-slate-800 border border-slate-700 rounded-2xl px-8 py-4 mb-6">
              <div>
                <p className="text-3xl font-extrabold text-emerald-400">{percentage}%</p>
                <p className="text-xs text-slate-400 uppercase">Score</p>
              </div>
              <div className="h-8 w-px bg-slate-700" />
              <div>
                <p className="text-3xl font-extrabold">{correctCount}/{quizQuestions.length}</p>
                <p className="text-xs text-slate-400 uppercase">Correct</p>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              <button
                onClick={startQuiz}
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold px-5 py-2.5 rounded-xl flex items-center gap-2 text-sm"
              >
                <RotateCcw className="w-4 h-4" /> Retry Same Quiz
              </button>
              <button
                onClick={() => setStage('lobby')}
                className="bg-slate-800 hover:bg-slate-700 text-white font-semibold px-5 py-2.5 rounded-xl text-sm border border-slate-700"
              >
                Choose Another Topic
              </button>
            </div>
          </div>

          {/* Question-by-Question Review */}
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900">Answer Review</h2>
            {answers.map((item, idx) => (
              <div key={idx} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <p className="font-bold text-slate-900 text-sm sm:text-base">
                    {idx + 1}. {item.mcq.question}
                  </p>
                  {item.isCorrect ? (
                    <span className="bg-emerald-50 text-emerald-700 text-xs font-bold px-2.5 py-1 rounded-md shrink-0">
                      Correct
                    </span>
                  ) : (
                    <span className="bg-red-50 text-red-700 text-xs font-bold px-2.5 py-1 rounded-md shrink-0">
                      Wrong (Your choice: {item.chosen})
                    </span>
                  )}
                </div>
                <p className="text-xs text-emerald-700 font-semibold mb-1">
                  Correct Answer: Option {item.mcq.correct_option} ({item.mcq[`option_${item.mcq.correct_option.toLowerCase()}`]})
                </p>
                {item.mcq.explanation && (
                  <p className="text-xs text-slate-600">{item.mcq.explanation}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
