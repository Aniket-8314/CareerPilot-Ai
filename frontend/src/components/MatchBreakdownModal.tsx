import { X } from 'lucide-react';
import type { RankedJob } from '../types';

interface Props {
  ranked: RankedJob | null;
  onClose: () => void;
}

export function MatchBreakdownModal({ ranked, onClose }: Props) {
  if (!ranked) return null;
  const { job, match_score, breakdown } = ranked;

  const factors = [
    { label: 'Skill Match', weight: '35%', value: breakdown.skill_match },
    { label: 'Semantic Similarity', weight: '30%', value: breakdown.semantic_similarity },
    { label: 'Experience Match', weight: '15%', value: breakdown.experience_match },
    { label: 'Location Preference', weight: '10%', value: breakdown.location_preference },
    { label: 'Education Eligibility', weight: '10%', value: breakdown.education_eligibility },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">{job.title}</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {job.company} • Overall Match:{' '}
              <span className="font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                {match_score}%
              </span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 space-y-3">
          {factors.map((f) => (
            <div key={f.label}>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-700 dark:text-slate-300 font-medium">
                  {f.label} <span className="font-mono text-slate-400 dark:text-slate-500">({f.weight})</span>
                </span>
                <span className="font-mono text-slate-900 dark:text-slate-200 font-semibold">{f.value}%</span>
              </div>
              <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-600 to-violet-500 rounded-full transition-all"
                  style={{ width: `${Math.min(100, Math.max(0, f.value))}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 space-y-2.5 text-sm">
          <div>
            <span className="text-slate-500 dark:text-slate-400">Matching Skills: </span>
            <span className="text-emerald-700 dark:text-emerald-300 font-medium">
              {breakdown.matching_skills.length > 0 ? breakdown.matching_skills.join(', ') : 'None detected'}
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400">Missing / Growth Skills: </span>
            <span className="text-amber-700 dark:text-amber-300 font-medium">
              {breakdown.missing_skills.length > 0 ? breakdown.missing_skills.join(', ') : 'None! Full coverage'}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/60 text-slate-700 dark:text-slate-300 text-xs">
            {breakdown.eligibility_note}
          </div>
        </div>
      </div>
    </div>
  );
}
