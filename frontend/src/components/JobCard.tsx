import { Bookmark, CheckCircle2, MapPin, Sparkles, ThumbsDown, ThumbsUp, FileEdit } from 'lucide-react';
import type { RankedJob } from '../types';

interface JobCardProps {
  ranked: RankedJob;
  saved?: boolean;
  feedback?: 'liked' | 'disliked' | null;
  onExplain: (ranked: RankedJob) => void;
  onPrepare: (ranked: RankedJob) => void;
  onSave?: (jobId: number) => void;
  onFeedback?: (jobId: number, fb: 'liked' | 'disliked') => void;
  compact?: boolean;
}

export function JobCard({
  ranked,
  saved,
  feedback,
  onExplain,
  onPrepare,
  onSave,
  onFeedback,
  compact = false,
}: JobCardProps) {
  const { job, match_score, breakdown } = ranked;

  const scoreColor =
    match_score >= 85
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
      : match_score >= 70
      ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
      : 'bg-amber-500/15 text-amber-300 border-amber-500/30';

  const formatSalary = () => {
    if (!job.salary_min && !job.salary_max) return null;
    const min = job.salary_min ? `$${job.salary_min.toLocaleString()}` : '';
    const max = job.salary_max ? `$${job.salary_max.toLocaleString()}` : '';
    return `${min}${min && max ? '–' : ''}${max}/${job.salary_period}`;
  };

  const salaryText = formatSalary();

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 hover:border-slate-700 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-semibold text-base text-white">{job.title}</h3>
            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
              {job.company_type}
            </span>
          </div>
          <p className="text-sm text-slate-300 mt-0.5">{job.company}</p>
          <div className="flex items-center gap-3 text-xs text-slate-400 mt-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" />
              {job.is_remote ? 'Remote' : job.location}
            </span>
            <span>• {job.experience_level}</span>
            {salaryText && <span>• {salaryText}</span>}
          </div>
        </div>

        <div className={`shrink-0 px-3 py-1.5 rounded-lg border text-center ${scoreColor}`}>
          <div className="text-lg font-bold leading-none">{match_score}%</div>
          <div className="text-[10px] uppercase tracking-wider mt-0.5 opacity-80">Match</div>
        </div>
      </div>

      {!compact && <p className="text-sm text-slate-400 mt-3 line-clamp-2">{job.description}</p>}

      {/* Matching & Missing Skills */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {breakdown.matching_skills.slice(0, 5).map((skill) => (
          <span
            key={skill}
            className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-300 border border-emerald-500/20"
          >
            <CheckCircle2 className="w-3 h-3" />
            {skill}
          </span>
        ))}
        {breakdown.missing_skills.slice(0, 3).map((skill) => (
          <span
            key={skill}
            className="text-xs px-2 py-0.5 rounded-md bg-slate-800 text-slate-400 border border-slate-700"
          >
            Missing: {skill}
          </span>
        ))}
      </div>

      {/* Actions */}
      <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <button
            onClick={() => onExplain(ranked)}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-brand-500" />
            Why this matches
          </button>
          <button
            onClick={() => onPrepare(ranked)}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-brand-600/20 hover:bg-brand-600/30 text-indigo-300 border border-brand-500/30 transition-colors"
          >
            <FileEdit className="w-3.5 h-3.5" />
            Prepare Application
          </button>
        </div>

        <div className="flex items-center gap-1">
          {onFeedback && (
            <>
              <button
                onClick={() => onFeedback(job.id, 'liked')}
                title="Thumbs up"
                className={`p-1.5 rounded-lg transition-colors ${
                  feedback === 'liked'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <ThumbsUp className="w-4 h-4" />
              </button>
              <button
                onClick={() => onFeedback(job.id, 'disliked')}
                title="Thumbs down"
                className={`p-1.5 rounded-lg transition-colors ${
                  feedback === 'disliked'
                    ? 'bg-rose-500/20 text-rose-300'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <ThumbsDown className="w-4 h-4" />
              </button>
            </>
          )}
          {onSave && (
            <button
              onClick={() => onSave(job.id)}
              title="Save job"
              className={`p-1.5 rounded-lg transition-colors ${
                saved
                  ? 'bg-brand-600/25 text-indigo-300'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Bookmark className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
