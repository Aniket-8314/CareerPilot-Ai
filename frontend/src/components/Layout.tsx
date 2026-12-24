import React from 'react';
import { Briefcase, FileText, LogOut, MessageSquare, Brain, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export type TabKey = 'chat' | 'jobs' | 'resume' | 'memory';

interface LayoutProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  key: TabKey;
  label: string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'chat', label: 'AI Career Agent', sub: 'Tool-calling chat', icon: MessageSquare },
  { key: 'jobs', label: 'Job Search & Rank', sub: 'pgvector + 5-factor', icon: Briefcase },
  { key: 'resume', label: 'Resume & Profile', sub: 'Structured JSON', icon: FileText },
  { key: 'memory', label: 'Persistent Memory', sub: 'Preferences & history', icon: Brain },
];

export function Layout({ activeTab, onSelectTab, children }: LayoutProps) {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-950 bg-bento-grid text-slate-100 flex flex-col md:flex-row relative overflow-hidden">
      {/* Subtle ambient glow */}
      <div className="pointer-events-none fixed -top-40 -left-40 w-96 h-96 bg-indigo-600/15 rounded-full blur-3xl" />
      <div className="pointer-events-none fixed -bottom-40 -right-40 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl" />

      {/* Sidebar */}
      <aside className="relative z-10 w-full md:w-72 bg-slate-950/85 backdrop-blur-xl border-b md:border-b-0 md:border-r border-slate-800/80 flex flex-col justify-between">
        <div>
          <div className="p-5 border-b border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/25">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="font-bold text-base tracking-tight text-white">CareerPilot AI</h1>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <p className="text-[11px] text-slate-400">pgvector + Agent Ready</p>
                </div>
              </div>
            </div>
          </div>

          <nav className="p-3 flex md:flex-col gap-1.5 overflow-x-auto">
            {NAV_ITEMS.map(({ key, label, sub, icon: Icon }) => {
              const active = activeTab === key;
              return (
                <button
                  key={key}
                  onClick={() => onSelectTab(key)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left transition-all whitespace-nowrap border ${
                    active
                      ? 'bg-gradient-to-r from-indigo-600/90 to-violet-600/80 text-white border-indigo-400/30 shadow-md shadow-indigo-500/15'
                      : 'text-slate-300 border-transparent hover:bg-slate-900/90 hover:border-slate-800 hover:text-white'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      active ? 'bg-white/15' : 'bg-slate-900 border border-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-medium leading-tight">{label}</div>
                    <div className={`text-[11px] hidden md:block ${active ? 'text-indigo-100/80' : 'text-slate-500'}`}>
                      {sub}
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-3.5 m-3 rounded-xl bg-slate-900/70 border border-slate-800/80 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-xs font-bold text-indigo-300 shrink-0">
              {user?.full_name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium truncate text-white">{user?.full_name}</p>
              <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={logout}
            title="Sign out"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="relative z-10 flex-1 min-w-0 flex flex-col max-h-screen overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
