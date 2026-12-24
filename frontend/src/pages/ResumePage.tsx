import React, { useEffect, useState } from 'react';
import { Upload, Sparkles, CheckCircle2, Code2, GraduationCap, Award, Compass } from 'lucide-react';
import { api } from '../api/client';
import type { CandidateProfile } from '../types';

const SAMPLE_RESUME = `Aniket
B.Tech in Computer Science & Engineering (2023 - 2027)

Technical Skills:
Python, C++, Machine Learning, FastAPI, SQL, PostgreSQL, pgvector, Docker, Sentence Transformers, React

Projects:
- CareerPilot AI: Built an autonomous AI career assistant with semantic job search and weighted ranking.
- Neural Code Search: Implemented transformer embeddings for semantic code retrieval.

Experience:
- Software Engineering Intern at TechNova: Built REST APIs with FastAPI and optimized SQL queries.

Achievements:
- Finalist, National AI Hackathon 2025

Interests:
Software Engineering, AI/ML`;

export function ResumePage() {
  const [profile, setProfile] = useState<CandidateProfile | null>(null);
  const [resumeText, setResumeText] = useState('');
  const [loading, setLoading] = useState(true);
  const [parsing, setParsing] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getProfile()
      .then((p) => {
        setProfile(p);
        if (p?.raw_resume_text) setResumeText(p.raw_resume_text);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParsing(true);
    setError('');
    setStatusMsg('');
    try {
      const updated = await api.uploadResume(file);
      setProfile(updated);
      if (updated.raw_resume_text) setResumeText(updated.raw_resume_text);
      setStatusMsg('Resume parsed and structured profile saved!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setParsing(false);
    }
  };

  const handleParseText = async () => {
    if (resumeText.trim().length < 20) {
      setError('Please enter at least 20 characters of resume text.');
      return;
    }
    setParsing(true);
    setError('');
    setStatusMsg('');
    try {
      const updated = await api.parseResumeText(resumeText);
      setProfile(updated);
      setStatusMsg('Resume parsed into structured JSON & embedded for semantic matching!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Parsing failed');
    } finally {
      setParsing(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-slate-500 dark:text-slate-400 text-sm">Loading candidate profile...</div>;
  }

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto w-full space-y-6">
      <div className="bento-hero p-5">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          Intelligent Resume Understanding
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Upload a PDF, DOCX, or TXT resume (or paste text) to extract structured JSON skills, projects, education, and 384-dim semantic embeddings.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-sm">
          {error}
        </div>
      )}
      {statusMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Upload & Text Input */}
        <div className="lg:col-span-5 bento-card p-5 space-y-4">
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700/80 hover:border-indigo-500 rounded-xl p-6 cursor-pointer transition-colors bg-slate-50/80 dark:bg-slate-950/50">
            <Upload className="w-7 h-7 text-indigo-600 dark:text-indigo-400 mb-2" />
            <span className="text-sm font-semibold text-slate-900 dark:text-white">
              Upload Resume (PDF, DOCX, TXT)
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 mt-1">Click to browse files</span>
            <input type="file" accept=".pdf,.docx,.txt" onChange={handleFileUpload} className="hidden" />
          </label>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Or Paste Resume Text
              </label>
              <button
                type="button"
                onClick={() => setResumeText(SAMPLE_RESUME)}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Load Sample Resume
              </button>
            </div>
            <textarea
              rows={10}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste your resume content here..."
              className="w-full rounded-xl p-3 text-xs font-mono bento-input"
            />
          </div>

          <button
            onClick={handleParseText}
            disabled={parsing}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all shadow-md shadow-indigo-500/15"
          >
            <Sparkles className="w-4 h-4" />
            {parsing ? 'Extracting Structured Profile...' : 'Extract Structured Profile'}
          </button>
        </div>

        {/* Structured Profile Bento Grid */}
        <div className="lg:col-span-7">
          {!profile ? (
            <div className="bento-card p-12 flex flex-col items-center justify-center text-center text-slate-500 dark:text-slate-400 text-sm">
              No profile extracted yet. Upload a resume or load the sample to get started.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Hero Tile */}
              <div className="sm:col-span-2 bento-card p-5 flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {profile.name || 'Candidate'}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    {profile.summary}
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 text-xs font-semibold shrink-0">
                  {profile.experience_level}
                </span>
              </div>

              {/* Skills Tile */}
              <div className="sm:col-span-2 bento-card p-5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-1.5">
                  <Code2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" /> Skills &amp; Languages
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {profile.skills.map((s) => (
                    <span
                      key={s}
                      className="text-xs px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-950/80 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              {/* Interests Tile */}
              <div className="bento-card p-5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" /> Career Interests
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {profile.interests.length > 0 ? (
                    profile.interests.map((int) => (
                      <span
                        key={int}
                        className="text-xs px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/20"
                      >
                        {int}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400">None detected</span>
                  )}
                </div>
              </div>

              {/* Education Tile */}
              <div className="bento-card p-5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-1.5">
                  <GraduationCap className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Education
                </h4>
                <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                  {profile.education.length > 0 ? (
                    profile.education.map((edu, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800"
                      >
                        <div className="font-semibold text-slate-900 dark:text-white">{edu.degree}</div>
                        {edu.institution && (
                          <div className="text-slate-500 dark:text-slate-400 mt-0.5">{edu.institution}</div>
                        )}
                      </div>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400">None detected</span>
                  )}
                </div>
              </div>

              {/* Achievements Tile */}
              {profile.achievements.length > 0 && (
                <div className="sm:col-span-2 bento-card p-5">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5 flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" /> Achievements
                  </h4>
                  <ul className="list-disc list-inside text-xs text-slate-700 dark:text-slate-300 space-y-1">
                    {profile.achievements.map((a, idx) => (
                      <li key={idx}>{a}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
