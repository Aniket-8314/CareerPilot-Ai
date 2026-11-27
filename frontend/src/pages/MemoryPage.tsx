import React, { useEffect, useState } from 'react';
import { CheckCircle2, Save } from 'lucide-react';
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

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto w-full space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Persistent Agent Memory</h2>
        <p className="text-sm text-slate-400 mt-1">
          CareerPilot AI remembers your preferred roles, locations, salary expectations, and job interactions across sessions.
        </p>
      </div>

      {savedMsg && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {savedMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Preferred Roles (comma-separated)
            </label>
            <input
              type="text"
              value={rolesText}
              onChange={(e) => setRolesText(e.target.value)}
              placeholder="Python Backend Intern, AI Engineer Intern"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-brand-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Location Preferences (comma-separated)
            </label>
            <input
              type="text"
              value={locationsText}
              onChange={(e) => setLocationsText(e.target.value)}
              placeholder="Remote, San Francisco, Bengaluru"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-brand-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Salary Expectation</label>
            <input
              type="text"
              value={salaryExp}
              onChange={(e) => setSalaryExp(e.target.value)}
              placeholder="$5,000/month or $120,000/year"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-brand-500"
            />
          </div>

          <div className="flex items-end pb-2">
            <label className="inline-flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={remoteOnly}
                onChange={(e) => setRemoteOnly(e.target.checked)}
                className="rounded border-slate-700"
              />
              Remote-only constraint active
            </label>
          </div>
        </div>

        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium inline-flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          Save Memory
        </button>
      </form>

      {/* Viewed / Saved / Feedback History */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <h3 className="text-base font-semibold text-white">
          Viewed Jobs &amp; Feedback History ({interactions.length})
        </h3>
        {interactions.length === 0 ? (
          <p className="text-sm text-slate-400">No job interactions recorded yet.</p>
        ) : (
          <div className="space-y-2.5">
            {interactions.map((it) => (
              <div
                key={it.id}
                className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3 flex-wrap"
              >
                <div>
                  <div className="text-sm font-medium text-white">
                    {it.job?.title || `Job #${it.job_id}`}
                  </div>
                  <div className="text-xs text-slate-400">
                    {it.job?.company} • {it.job?.location}
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  {it.match_score_snapshot != null && (
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-200">
                      {it.match_score_snapshot}% match
                    </span>
                  )}
                  {it.saved && (
                    <span className="px-2 py-0.5 rounded bg-brand-600/20 text-indigo-300">Saved</span>
                  )}
                  {it.feedback && (
                    <span
                      className={`px-2 py-0.5 rounded ${
                        it.feedback === 'liked'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-rose-500/20 text-rose-300'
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

      {memory && memory.feedback_notes.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-2">
          <h3 className="text-base font-semibold text-white">Remembered Feedback Notes</h3>
          <ul className="list-disc list-inside text-sm text-slate-300 space-y-1">
            {memory.feedback_notes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
