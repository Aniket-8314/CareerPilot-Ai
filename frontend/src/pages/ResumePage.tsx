import React, { useEffect, useState } from 'react';
import { Upload, Sparkles, CheckCircle2, Code2, GraduationCap, Award } from 'lucide-react';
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
    return <div className="p-8 text-slate-400 text-sm">Loading candidate profile...</div>;
  }

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto w-full space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Intelligent Resume Understanding</h2>
        <p className="text-sm text-slate-400 mt-1">
          Upload a PDF, DOCX, or TXT resume (or paste text) to extract structured skills, projects, education, and semantic embeddings.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          {error}
        </div>
      )}
      {statusMsg && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upload & Text Input */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-700 hover:border-brand-500 rounded-xl p-6 cursor-pointer transition-colors">
            <Upload className="w-7 h-7 text-brand-500 mb-2" />
            <span className="text-sm font-medium text-white">Upload Resume (PDF, DOCX, TXT)</span>
            <span className="text-xs text-slate-400 mt-1">Click to browse files</span>
            <input type="file" accept=".pdf,.docx,.txt" onChange={handleFileUpload} className="hidden" />
          </label>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-slate-300">Or Paste Resume Text</label>
              <button
                type="button"
                onClick={() => setResumeText(SAMPLE_RESUME)}
                className="text-xs text-brand-500 hover:text-indigo-400"
              >
                Load Sample Resume
              </button>
            </div>
            <textarea
              rows={10}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste your resume content here..."
              className="w-full rounded-xl bg-slate-950 border border-slate-800 p-3 text-xs text-slate-200 focus:outline-none focus:border-brand-500"
            />
          </div>

          <button
            onClick={handleParseText}
            disabled={parsing}
            className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            {parsing ? 'Extracting Structured Profile...' : 'Extract Structured Profile'}
          </button>
        </div>

        {/* Structured Profile Output */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-5">
          {!profile ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 text-slate-400 text-sm">
              No profile extracted yet. Upload a resume or load the sample to get started.
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-white">{profile.name || 'Candidate'}</h3>
                  <p className="text-xs text-slate-400 mt-1">{profile.summary}</p>
                </div>
                <span className="px-3 py-1 rounded-full bg-brand-600/20 text-indigo-300 border border-brand-500/30 text-xs font-medium shrink-0">
                  {profile.experience_level}
                </span>
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                  <Code2 className="w-3.5 h-3.5" /> Skills & Languages
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {profile.skills.map((s) => (
                    <span
                      key={s}
                      className="text-xs px-2.5 py-1 rounded-md bg-slate-800 text-slate-200 border border-slate-700"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              {profile.interests.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Career Interests
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.interests.map((int) => (
                      <span
                        key={int}
                        className="text-xs px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-300 border border-indigo-500/20"
                      >
                        {int}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {profile.education.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5" /> Education
                  </h4>
                  <div className="space-y-1.5 text-xs text-slate-300">
                    {profile.education.map((edu, idx) => (
                      <div key={idx} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                        <span className="font-medium text-white">{edu.degree}</span>
                        {edu.institution && ` — ${edu.institution}`}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {profile.achievements.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5" /> Achievements
                  </h4>
                  <ul className="list-disc list-inside text-xs text-slate-300 space-y-1">
                    {profile.achievements.map((a, idx) => (
                      <li key={idx}>{a}</li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
