import React, { useEffect, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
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

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto w-full space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Semantic Job Search & Ranking</h2>
        <p className="text-sm text-slate-400 mt-1">
          Natural-language search powered by Sentence Transformers + pgvector, ranked across 5 weighted dimensions.
        </p>
      </div>

      {/* Search Form */}
      <form onSubmit={handleSearchSubmit} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Describe your ideal role (e.g. remote Python & AI internship at a startup)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-brand-500"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium transition-colors shrink-0"
          >
            {loading ? 'Searching...' : 'Search & Rank'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={remoteOnly}
              onChange={(e) => setRemoteOnly(e.target.checked)}
              className="rounded border-slate-700"
            />
            <span className="text-slate-300">Remote Only</span>
          </label>

          <select
            value={experienceLevel}
            onChange={(e) => setExperienceLevel(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300"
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
            className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300"
          >
            <option value="">All Company Types</option>
            <option value="Startup">Startup</option>
            <option value="Enterprise">Enterprise</option>
            <option value="Lab">Research Lab</option>
          </select>

          <button
            type="button"
            onClick={() => setShowWeights(!showWeights)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 ml-auto"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Ranking Weights
          </button>
        </div>

        {showWeights && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-3 border-t border-slate-800 text-xs">
            {(
              [
                ['skill_match', 'Skill Match'],
                ['semantic_similarity', 'Semantic Sim'],
                ['experience_match', 'Experience'],
                ['location_preference', 'Location'],
                ['education_eligibility', 'Education'],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <div className="flex justify-between text-slate-400 mb-1">
                  <span>{label}</span>
                  <span>{Math.round(weights[key] * 100)}%</span>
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
                  className="w-full accent-brand-500"
                />
              </div>
            ))}
          </div>
        )}
      </form>

      {/* Results */}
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
