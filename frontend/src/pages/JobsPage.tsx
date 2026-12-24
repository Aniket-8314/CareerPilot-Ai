import React, { useEffect, useState } from 'react';
import { Briefcase, Search, SlidersHorizontal, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import { JobCard } from '../components/JobCard';
import { MatchBreakdownModal } from '../components/MatchBreakdownModal';
import { ApplicationPrepModal } from '../components/ApplicationPrepModal';
import type { ApplicationPrep, RankedJob, RankingWeights } from '../types';

const DEFAULT_WEIGHTS: RankingWeights = {
  skill_match: 0.35,
  semantic_similarity: 0.3,
  experience_match: 0.15,
  location_preference: 0.1,
  education_eligibility: 0.1,
};

export function JobsPage() {
  const [query, setQuery] = useState(
    'I want a backend internship involving Python and AI, preferably at a startup.'
  );
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [experienceLevel, setExperienceLevel] = useState('');
  const [companyType, setCompanyType] = useState('');
  const [showWeights, setShowWeights] = useState(false);
  const [weights, setWeights] = useState<RankingWeights>(DEFAULT_WEIGHTS);

  const [results, setResults] = useState<RankedJob[]>([]);
  const [loading, setLoading] = useState(false);
  const [savedIds, setSavedIds] = useState<Set<number>>(new Set());
  const [feedbackMap, setFeedbackMap] = useState<Record<number, 'liked' | 'disliked'>>({});

  const [selectedExplain, setSelectedExplain] = useState<RankedJob | null>(null);
  const [prepData, setPrepData] = useState<ApplicationPrep | null>(null);
  const [prepLoading, setPrepLoading] = useState(false);

  const runSearch = async () => {
    setLoading(true);
    try {
      const data = await api.searchJobs({
        query,
        remote_only: remoteOnly ? true : null,
        experience_level: experienceLevel || null,
        company_type: companyType || null,
        limit: 20,
        weights,
      });
      setResults(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runSearch();
    api.listInteractions().then((items) => {
      const saved = new Set<number>();
      const fb: Record<number, 'liked' | 'disliked'> = {};
      items.forEach((it) => {
        if (it.saved) saved.add(it.job_id);
        if (it.feedback) fb[it.job_id] = it.feedback;
      });
      setSavedIds(saved);
      setFeedbackMap(fb);
    });
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch();
  };

  const handleSave = async (jobId: number) => {
    const nextSaved = !savedIds.has(jobId);
    await api.interactJob(jobId, { saved: nextSaved, viewed: true });
    setSavedIds((prev) => {
      const copy = new Set(prev);
      if (nextSaved) copy.add(jobId);
      else copy.delete(jobId);
      return copy;
    });
  };

  const handleFeedback = async (jobId: number, fb: 'liked' | 'disliked') => {
    await api.interactJob(jobId, { feedback: fb, viewed: true });
    setFeedbackMap((prev) => ({ ...prev, [jobId]: fb }));
  };

  const handlePrepare = async (ranked: RankedJob) => {
    setPrepLoading(true);
    setPrepData(null);
    await api.interactJob(ranked.job.id, { viewed: true });
    try {
      const data = await api.prepareApplication(ranked.job.id);
      setPrepData(data);
    } finally {
      setPrepLoading(false);
    }
  };

  const topScore = results.length > 0 ? results[0].match_score : 0;

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto w-full space-y-6">
      {/* Bento Header Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-8 bento-hero p-5">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-300 mb-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            pgvector Cosine Retrieval + 5-Factor Ranker
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Semantic Job Search &amp; Ranking
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Natural-language search encoded with Sentence Transformers and ranked across skills, semantics, experience, location, and education.
          </p>
        </div>

        <div className="md:col-span-4 grid grid-cols-2 gap-3">
          <div className="bento-card p-4 flex flex-col justify-between">
            <Briefcase className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <div>
              <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white">
                {results.length}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Ranked Matches</div>
            </div>
          </div>
          <div className="bento-card p-4 flex flex-col justify-between">
            <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <div>
              <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-300">
                {topScore}%
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Top Match Score</div>
            </div>
          </div>
        </div>
      </div>

      {/* Search Form */}
      <form onSubmit={handleSearchSubmit} className="bento-card p-4 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Describe your ideal role (e.g. remote Python & AI internship at a startup)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm bento-input"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-sm font-semibold transition-all shrink-0 shadow-md shadow-indigo-500/15"
          >
            {loading ? 'Searching...' : 'Search & Rank'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={remoteOnly}
              onChange={(e) => setRemoteOnly(e.target.checked)}
              className="rounded border-slate-300 dark:border-slate-700 accent-indigo-600"
            />
            <span className="text-slate-700 dark:text-slate-300 font-medium">Remote Only</span>
          </label>

          <select
            value={experienceLevel}
            onChange={(e) => setExperienceLevel(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
          >
            <option value="">All Levels</option>
            <option value="Internship">Internship</option>
            <option value="Entry-Level">Entry-Level</option>
            <option value="Mid-Level">Mid-Level</option>
            <option value="Senior">Senior</option>
          </select>

          <select
            value={companyType}
            onChange={(e) => setCompanyType(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
          >
            <option value="">All Company Types</option>
            <option value="Startup">Startup</option>
            <option value="Enterprise">Enterprise</option>
            <option value="Lab">Research Lab</option>
          </select>

          <button
            type="button"
            onClick={() => setShowWeights(!showWeights)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-medium ml-auto"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Ranking Weights
          </button>
        </div>

        {showWeights && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-3 border-t border-slate-200/80 dark:border-slate-800/80 text-xs">
            {(
              [
                ['skill_match', 'Skill Match'],
                ['semantic_similarity', 'Semantic Sim'],
                ['experience_match', 'Experience'],
                ['location_preference', 'Location'],
                ['education_eligibility', 'Education'],
              ] as const
            ).map(([key, label]) => (
              <div
                key={key}
                className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800/80"
              >
                <div className="flex justify-between text-slate-600 dark:text-slate-400 mb-1.5">
                  <span>{label}</span>
                  <span className="font-mono text-indigo-600 dark:text-indigo-300 font-semibold">
                    {Math.round(weights[key] * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={weights[key]}
                  onChange={(e) =>
                    setWeights((prev) => ({ ...prev, [key]: parseFloat(e.target.value) }))
                  }
                  className="w-full accent-indigo-600"
                />
              </div>
            ))}
          </div>
        )}
      </form>

      {/* Bento Job Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {results.map((r) => (
          <JobCard
            key={r.job.id}
            ranked={r}
            saved={savedIds.has(r.job.id)}
            feedback={feedbackMap[r.job.id] ?? null}
            onExplain={setSelectedExplain}
            onPrepare={handlePrepare}
            onSave={handleSave}
            onFeedback={handleFeedback}
          />
        ))}
      </div>

      <MatchBreakdownModal ranked={selectedExplain} onClose={() => setSelectedExplain(null)} />
      <ApplicationPrepModal
        prep={prepData}
        loading={prepLoading}
        onClose={() => {
          setPrepData(null);
          setPrepLoading(false);
        }}
      />
    </div>
  );
}
