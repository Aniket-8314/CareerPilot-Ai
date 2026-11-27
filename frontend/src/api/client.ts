import type {
  ApplicationPrep,
  CandidateProfile,
  ChatResponse,
  Conversation,
  JobInteraction,
  RankedJob,
  RankingWeights,
  TokenResponse,
  User,
  UserMemory,
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL || '';

function getToken(): string | null {
  return localStorage.getItem('careerpilot_token');
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.detail || `Request failed (${res.status})`);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return res.json();
}

export const api = {
  // Auth
  register: (email: string, full_name: string, password: string) =>
    request<TokenResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, full_name, password }),
    }),
  login: (email: string, password: string) =>
    request<TokenResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  me: () => request<User>('/api/auth/me'),

  // Profile & Resume
  getProfile: () => request<CandidateProfile | null>('/api/profile'),
  updateProfile: (profile: CandidateProfile) =>
    request<CandidateProfile>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(profile),
    }),
  uploadResume: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return request<CandidateProfile>('/api/profile/upload-resume', {
      method: 'POST',
      body: fd,
    });
  },
  parseResumeText: (resume_text: string) =>
    request<CandidateProfile>('/api/profile/parse-text', {
      method: 'POST',
      body: JSON.stringify({ resume_text }),
    }),

  // Jobs & Ranking
  searchJobs: (params: {
    query?: string;
    remote_only?: boolean | null;
    experience_level?: string | null;
    company_type?: string | null;
    limit?: number;
    weights?: RankingWeights;
  }) =>
    request<RankedJob[]>('/api/jobs/search', {
      method: 'POST',
      body: JSON.stringify(params),
    }),
  interactJob: (
    jobId: number,
    payload: { viewed?: boolean; saved?: boolean; applied?: boolean; feedback?: string | null }
  ) =>
    request<JobInteraction>(`/api/jobs/${jobId}/interact`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  prepareApplication: (jobId: number) =>
    request<ApplicationPrep>(`/api/jobs/${jobId}/prepare`, { method: 'POST' }),

  // Conversational AI Agent
  chat: (message: string, conversation_id?: number | null) =>
    request<ChatResponse>('/api/agent/chat', {
      method: 'POST',
      body: JSON.stringify({ message, conversation_id }),
    }),
  listConversations: () => request<Conversation[]>('/api/agent/conversations'),
  getConversation: (id: number) => request<Conversation>(`/api/agent/conversations/${id}`),
  deleteConversation: (id: number) =>
    request<void>(`/api/agent/conversations/${id}`, { method: 'DELETE' }),

  // Persistent Memory
  getMemory: () => request<UserMemory>('/api/memory'),
  updateMemory: (payload: Partial<UserMemory>) =>
    request<UserMemory>('/api/memory', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  listInteractions: () => request<JobInteraction[]>('/api/memory/interactions'),
};
