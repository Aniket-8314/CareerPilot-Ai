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
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
      : match_score >= 70
      ? 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30'
      : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30';

  const formatSalary = () => {
    if (!job.salary_min && !job.salary_max) return null;
    const min = job.salary_min ? `$${job.salary_min.toLocaleString()}` : '';
    const max = job.salary_max ? `$${job.salary_max.toLocaleString()}` : '';
    return `${min}${min && max ? '–' : ''}${max}/${job.salary_period}`;
  };

  const salaryText = formatSalary();

  return (
    <div className="bento-card-hover p-5 flex flex-col justify-between gap-3">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold text-base text-slate-900 dark:text-white tracking-tight">
                {job.title}
              </h3>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700/70 text-slate-600 dark:text-slate-300">
                {job.company_type}
              </span>
            </div>
            <p className="text-sm text-indigo-600 dark:text-indigo-300/90 font-semibold mt-0.5">
              {job.company}
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 mt-2 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800">
                <MapPin className="w-3 h-3 text-slate-500 dark:text-slate-400" />
                {job.is_remote ? 'Remote' : job.location}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800">
                {job.experience_level}
              </span>
              {salaryText && (
                <span className="font-mono px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                  {salaryText}
                </span>
              )}
            </div>
          </div>

          <div className={`shrink-0 px-3 py-2 rounded-xl border text-center min-w-[70px] ${scoreColor}`}>
            <div className="text-lg font-bold font-mono leading-none">{match_score}%</div>
            <div className="text-[10px] uppercase tracking-wider mt-1 opacity-80">Match</div>
          </div>
        </div>

        {!compact && (
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-3 line-clamp-2 leading-relaxed">
            {job.description}
          </p>
        )}

        {/* Mini Bento Metric Strip */}
        <div className="mt-3.5 grid grid-cols-3 gap-1.5 text-[11px]">
          <div className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800/80 flex justify-between">
            <span className="text-slate-500">Skills</span>
            <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
              {breakdown.skill_match}%
            </span>
          </div>
          <div className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800/80 flex justify-between">
            <span className="text-slate-500">Semantic</span>
            <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
              {breakdown.semantic_similarity}%
            </span>
          </div>
          <div className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800/80 flex justify-between">
            <span className="text-slate-500">Level</span>
            <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
              {breakdown.experience_match}%
            </span>
          </div>
        </div>

        {/* Matching & Missing Skills */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {breakdown.matching_skills.slice(0, 5).map((skill) => (
            <span
              key={skill}
              className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/20"
            >
              <CheckCircle2 className="w-3 h-3" />
              {skill}
            </span>
          ))}
          {breakdown.missing_skills.slice(0, 2).map((skill) => (
            <span
              key={skill}
              className="text-xs px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-950/70 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800"
            >
              + {skill}
            </span>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <button
            onClick={() => onExplain(ranked)}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            Breakdown
          </button>
          <button
            onClick={() => onPrepare(ranked)}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 transition-colors"
          >
            <FileEdit className="w-3.5 h-3.5" />
            Prep Apply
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
                    ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                    : 'text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <ThumbsUp className="w-4 h-4" />
              </button>
              <button
                onClick={() => onFeedback(job.id, 'disliked')}
                title="Thumbs down"
                className={`p-1.5 rounded-lg transition-colors ${
                  feedback === 'disliked'
                    ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'
                    : 'text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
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
                  ? 'bg-indigo-100 dark:bg-indigo-500/25 text-indigo-700 dark:text-indigo-300'
                  : 'text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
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
