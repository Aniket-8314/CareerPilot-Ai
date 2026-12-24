import React, { useState } from 'react';
import { Bot, Brain, Database, FileText, Moon, Sparkles, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export function AuthPage() {
  const { login, register } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(email, fullName, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 bg-bento-grid flex items-center justify-center p-4 md:p-8 relative overflow-hidden">
      <div className="pointer-events-none fixed -top-32 left-1/4 w-96 h-96 bg-indigo-500/15 dark:bg-indigo-600/20 rounded-full blur-3xl" />
      <div className="pointer-events-none fixed -bottom-32 right-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl" />

      {/* Top-right Theme Toggle */}
      <button
        onClick={toggleTheme}
        title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        className="fixed top-5 right-5 z-20 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 shadow-sm hover:border-indigo-400 transition-colors"
      >
        {theme === 'dark' ? (
          <>
            <Sun className="w-4 h-4 text-amber-400" />
            <span>Light</span>
          </>
        ) : (
          <>
            <Moon className="w-4 h-4 text-indigo-600" />
            <span>Dark</span>
          </>
        )}
      </button>

      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Bento Showcase */}
        <div className="lg:col-span-7 grid grid-cols-2 gap-4">
          <div className="col-span-2 bento-hero p-6 flex flex-col justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/25">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                  CareerPilot AI
                </h1>
                <p className="text-xs font-medium text-indigo-600 dark:text-indigo-300">
                  Autonomous AI Career Agent
                </p>
              </div>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-4 leading-relaxed">
              Understand your resume, search jobs semantically with{' '}
              <span className="font-mono text-slate-900 dark:text-white font-semibold">pgvector</span>, rank
              opportunities across 5 weighted dimensions, and prep applications in one workspace.
            </p>
          </div>

          <div className="bento-card p-4 space-y-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-center">
              <FileText className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Resume Intelligence</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              PDF/DOCX/text to structured JSON + 384-dim embeddings.
            </p>
          </div>

          <div className="bento-card p-4 space-y-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-center">
              <Database className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">pgvector Search</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cosine similarity + 5-factor weighted job ranking.
            </p>
          </div>

          <div className="bento-card p-4 space-y-2">
            <div className="w-8 h-8 rounded-lg bg-violet-50 dark:bg-violet-500/15 border border-violet-200 dark:border-violet-500/30 flex items-center justify-center">
              <Bot className="w-4 h-4 text-violet-600 dark:text-violet-400" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Tool-Calling Agent</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Multi-turn search, fit explanation &amp; cover letter prep.
            </p>
          </div>

          <div className="bento-card p-4 space-y-2">
            <div className="w-8 h-8 rounded-lg bg-cyan-50 dark:bg-cyan-500/15 border border-cyan-200 dark:border-cyan-500/30 flex items-center justify-center">
              <Brain className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Persistent Memory</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Remembers remote rules, roles, salary &amp; feedback.
            </p>
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="lg:col-span-5 bento-card p-7 flex flex-col justify-center shadow-xl dark:shadow-2xl">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
            {mode === 'login' ? 'Welcome back' : 'Create your workspace'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
            {mode === 'login' ? 'Sign in to access your career agent' : 'Start matching with AI & software roles'}
          </p>

          <div className="flex bg-slate-100 dark:bg-slate-950/90 p-1 rounded-xl mb-5 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors ${
                mode === 'login'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors ${
                mode === 'register'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aniket Kumar"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm bento-input"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="aniket@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bento-input"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bento-input"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50 text-white font-semibold text-sm transition-all shadow-lg shadow-indigo-600/20"
            >
              {submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
