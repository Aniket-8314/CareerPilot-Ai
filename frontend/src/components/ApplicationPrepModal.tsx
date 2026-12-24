import { Copy, Check, X } from 'lucide-react';
import { useState } from 'react';
import type { ApplicationPrep } from '../types';

interface Props {
  prep: ApplicationPrep | null;
  loading: boolean;
  onClose: () => void;
}

export function ApplicationPrepModal({ prep, loading, onClose }: Props) {
  const [copied, setCopied] = useState(false);

  if (!prep && !loading) return null;

  const copyCoverLetter = () => {
    if (!prep) return;
    navigator.clipboard.writeText(prep.cover_letter);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {loading ? 'Preparing Application...' : `Application Prep: ${prep?.job_title}`}
            </h2>
            {prep && <p className="text-sm text-indigo-600 dark:text-indigo-400 font-medium">{prep.company}</p>}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center text-slate-500 dark:text-slate-400 text-sm">
            Tailoring your cover letter, resume bullets, and interview prep...
          </div>
        ) : (
          prep && (
            <div className="mt-5 space-y-5 text-sm">
              <div className="p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/30 text-indigo-900 dark:text-indigo-200">
                <div className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-1">
                  Tailored Positioning
                </div>
                {prep.tailored_summary}
              </div>

              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white mb-2">Resume Bullet Suggestions</h3>
                <ul className="space-y-1.5 list-disc list-inside text-slate-700 dark:text-slate-300">
                  {prep.resume_bullet_suggestions.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white mb-2">Key Interview Topics</h3>
                <div className="flex flex-wrap gap-2">
                  {prep.interview_topics.map((t, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold text-slate-900 dark:text-white">Draft Cover Letter</h3>
                  <button
                    onClick={copyCoverLetter}
                    className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <pre className="whitespace-pre-wrap font-sans bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-4 text-slate-700 dark:text-slate-300 text-xs leading-relaxed">
                  {prep.cover_letter}
                </pre>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}
