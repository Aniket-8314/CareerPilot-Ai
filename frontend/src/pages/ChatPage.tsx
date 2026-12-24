import React, { useEffect, useRef, useState } from 'react';
import { Bot, Plus, Send, Sparkles, Trash2, User as UserIcon, Wrench } from 'lucide-react';
import { api } from '../api/client';
import { JobCard } from '../components/JobCard';
import { MatchBreakdownModal } from '../components/MatchBreakdownModal';
import { ApplicationPrepModal } from '../components/ApplicationPrepModal';
import type { ApplicationPrep, ChatMessage, Conversation, RankedJob } from '../types';

const BENTO_PROMPTS = [
  {
    title: 'Discover Roles',
    prompt: 'Find me AI internships suitable for my profile.',
    tag: 'Semantic + Profile',
  },
  {
    title: 'Apply Constraints',
    prompt: 'Only show remote internships.',
    tag: 'Persistent Memory',
  },
  {
    title: 'Explain Job Fit',
    prompt: 'Why is this job suitable for me?',
    tag: 'Skill Gap Analysis',
  },
  {
    title: 'Application Prep',
    prompt: 'Prepare my application for the top job.',
    tag: 'Cover Letter + Interview',
  },
];

export function ChatPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const [selectedExplain, setSelectedExplain] = useState<RankedJob | null>(null);
  const [prepData, setPrepData] = useState<ApplicationPrep | null>(null);
  const [prepLoading, setPrepLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadConversations = async () => {
    const list = await api.listConversations();
    setConversations(list);
    if (list.length > 0 && activeConvId === null) {
      setActiveConvId(list[0].id);
      setMessages(list[0].messages || []);
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const selectConversation = async (id: number) => {
    setActiveConvId(id);
    const conv = await api.getConversation(id);
    setMessages(conv.messages || []);
  };

  const startNewConversation = () => {
    setActiveConvId(null);
    setMessages([]);
  };

  const handleDeleteConversation = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    await api.deleteConversation(id);
    if (activeConvId === id) {
      startNewConversation();
    }
    loadConversations();
  };

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const optimisticUser: ChatMessage = {
      id: Date.now(),
      role: 'user',
      content: trimmed,
      tool_calls: [],
      recommended_jobs: [],
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);
    setInput('');
    setSending(true);

    try {
      const res = await api.chat(trimmed, activeConvId);
      setActiveConvId(res.conversation_id);
      setMessages((prev) => [...prev, res.assistant_message]);
      loadConversations();
    } finally {
      setSending(false);
    }
  };

  const handlePrepare = async (ranked: RankedJob) => {
    setPrepLoading(true);
    setPrepData(null);
    try {
      const data = await api.prepareApplication(ranked.job.id);
      setPrepData(data);
    } finally {
      setPrepLoading(false);
    }
  };

  return (
    <div className="flex flex-1 min-h-0 h-screen">
      {/* Conversation History Sidebar */}
      <div className="hidden lg:flex w-64 bg-white/60 dark:bg-slate-950/60 backdrop-blur-xl border-r border-slate-200/80 dark:border-slate-800/80 flex-col">
        <div className="p-3 border-b border-slate-200/80 dark:border-slate-800/80">
          <button
            onClick={startNewConversation}
            className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-md shadow-indigo-500/15 transition-all"
          >
            <Plus className="w-4 h-4" />
            New Session
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {conversations.map((c) => (
            <div
              key={c.id}
              onClick={() => selectConversation(c.id)}
              className={`group flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs cursor-pointer transition-colors border ${
                activeConvId === c.id
                  ? 'bg-indigo-50 dark:bg-slate-900 border-indigo-200 dark:border-slate-700/80 text-indigo-900 dark:text-white font-medium'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900/50 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <span className="truncate">{c.title}</span>
              <button
                onClick={(e) => handleDeleteConversation(c.id, e)}
                className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-500"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-5">
          {messages.length === 0 && (
            <div className="max-w-3xl mx-auto py-10 space-y-6">
              <div className="bento-hero p-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-center mx-auto">
                  <Bot className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                </div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                  CareerPilot AI Agent
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 max-w-lg mx-auto">
                  Ask me to search jobs semantically, refine constraints, explain skill fit, or draft tailored application materials.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {BENTO_PROMPTS.map((item) => (
                  <button
                    key={item.prompt}
                    onClick={() => sendMessage(item.prompt)}
                    className="bento-card-hover p-4 text-left group"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-300 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        {item.title}
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
                        {item.tag}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">
                      &ldquo;{item.prompt}&rdquo;
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m) => (
            <div key={m.id} className={`flex gap-3 max-w-4xl ${m.role === 'user' ? 'ml-auto flex-row-reverse' : ''}`}>
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  m.role === 'user'
                    ? 'bg-gradient-to-br from-indigo-600 to-violet-600'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700'
                }`}
              >
                {m.role === 'user' ? (
                  <UserIcon className="w-4 h-4 text-white" />
                ) : (
                  <Bot className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                )}
              </div>

              <div className={`space-y-3 min-w-0 ${m.role === 'user' ? 'items-end' : 'flex-1'}`}>
                {m.tool_calls && m.tool_calls.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {m.tool_calls.map((tc, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1.5 font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400"
                      >
                        <Wrench className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                        {tc.tool_name}
                      </span>
                    ))}
                  </div>
                )}

                <div
                  className={`rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/15'
                      : 'bento-card text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {m.content}
                </div>

                {m.recommended_jobs && m.recommended_jobs.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {m.recommended_jobs.slice(0, 4).map((rj) => (
                      <JobCard
                        key={rj.job.id}
                        ranked={rj}
                        compact
                        onExplain={setSelectedExplain}
                        onPrepare={handlePrepare}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex gap-3 max-w-4xl">
              <div className="w-8 h-8 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center">
                <Bot className="w-4 h-4 text-indigo-600 dark:text-indigo-400 animate-pulse" />
              </div>
              <div className="bento-card px-4 py-3 text-sm text-slate-500 dark:text-slate-400">
                Thinking &amp; running tools...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-4 border-t border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-950/80 backdrop-blur-xl"
        >
          <div className="max-w-4xl mx-auto flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask CareerPilot AI (e.g. 'Find me AI internships suitable for my profile')..."
              className="flex-1 px-4 py-2.5 rounded-xl text-sm bento-input"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50 text-white flex items-center gap-1.5 text-sm font-medium shadow-md shadow-indigo-500/15"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </form>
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
