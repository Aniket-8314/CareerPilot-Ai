import React, { useEffect, useState } from 'react';
import { Bookmark, CheckCircle2, Save, ThumbsUp } from 'lucide-react';
import { api } from '../api/client';
import type { JobInteraction, UserMemory } from '../types';

export function MemoryPage() {
  const [memory, setMemory] = useState<UserMemory | null>(null);
  const [interactions, setInteractions] = useState<JobInteraction[]>([]);
  const [rolesText, setRolesText] = useState('');
  const [locationsText, setLocationsText] = useState('');
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [salaryExp, setSalaryExp] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    api.getMemory().then((m) => {
      setMemory(m);
      setRolesText(m.preferred_roles.join(', '));
      setLocationsText(m.location_preferences.join(', '));
      setRemoteOnly(m.remote_only);
      setSalaryExp(m.salary_expectation);
    });
    api.listInteractions().then(setInteractions);
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg('');
    const updated = await api.updateMemory({
      preferred_roles: rolesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      location_preferences: locationsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      remote_only: remoteOnly,
      salary_expectation: salaryExp,
    });
    setMemory(updated);
    setSavedMsg('Persistent memory updated in PostgreSQL.');
  };

  const savedCount = interactions.filter((i) => i.saved).length;
  const likedCount = interactions.filter((i) => i.feedback === 'liked').length;

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto w-full space-y-6">
      {/* Bento Header + Stats */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-8 bento-hero p-5">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Persistent Agent Memory
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            CareerPilot AI remembers your preferred roles, locations, salary expectations, and job interactions across sessions.
          </p>
        </div>

        <div className="md:col-span-4 grid grid-cols-2 gap-3">
          <div className="bento-card p-4 flex flex-col justify-between">
            <Bookmark className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <div>
              <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white">
                {savedCount}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Saved Roles</div>
            </div>
          </div>
          <div className="bento-card p-4 flex flex-col justify-between">
            <ThumbsUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <div>
              <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-300">
                {likedCount}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Liked Roles</div>
            </div>
          </div>
        </div>
      </div>

      {savedMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {savedMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form onSubmit={handleSave} className="lg:col-span-6 bento-card p-6 space-y-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Remembered Preferences</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Preferred Roles (comma-separated)
              </label>
              <input
                type="text"
                value={rolesText}
                onChange={(e) => setRolesText(e.target.value)}
                placeholder="Python Backend Intern, AI Engineer Intern"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bento-input"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Location Preferences (comma-separated)
              </label>
              <input
                type="text"
                value={locationsText}
                onChange={(e) => setLocationsText(e.target.value)}
                placeholder="Remote, San Francisco, Bengaluru"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bento-input"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Salary Expectation
              </label>
              <input
                type="text"
                value={salaryExp}
                onChange={(e) => setSalaryExp(e.target.value)}
                placeholder="$5,000/month or $120,000/year"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bento-input"
              />
            </div>

            <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={remoteOnly}
                onChange={(e) => setRemoteOnly(e.target.checked)}
                className="rounded border-slate-300 dark:border-slate-700 accent-indigo-600"
              />
              Remote-only constraint active
            </label>
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-sm font-semibold inline-flex items-center gap-2 shadow-md shadow-indigo-500/15"
          >
            <Save className="w-4 h-4" />
            Save Memory
          </button>
        </form>

        {/* Viewed / Saved / Feedback History */}
        <div className="lg:col-span-6 bento-card p-6 space-y-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Job Interactions ({interactions.length})
          </h3>
          {interactions.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">No job interactions recorded yet.</p>
          ) : (
            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {interactions.map((it) => (
                <div
                  key={it.id}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800/80 flex items-center justify-between gap-3 flex-wrap"
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {it.job?.title || `Job #${it.job_id}`}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {it.job?.company} • {it.job?.location}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    {it.match_score_snapshot != null && (
                      <span className="font-mono px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                        {it.match_score_snapshot}% match
                      </span>
                    )}
                    {it.saved && (
                      <span className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/20">
                        Saved
                      </span>
                    )}
                    {it.feedback && (
                      <span
                        className={`px-2 py-0.5 rounded-md ${
                          it.feedback === 'liked'
                            ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                            : 'bg-rose-50 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {it.feedback}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {memory && memory.feedback_notes.length > 0 && (
        <div className="bento-card p-6 space-y-2">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Remembered Feedback Notes
          </h3>
          <ul className="list-disc list-inside text-sm text-slate-700 dark:text-slate-300 space-y-1">
            {memory.feedback_notes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
