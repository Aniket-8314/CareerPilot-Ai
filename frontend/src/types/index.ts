export interface User {
  id: number;
  email: string;
  full_name: string;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface CandidateProfile {
  id?: number;
  user_id?: number;
  name: string;
  skills: string[];
  programming_languages: string[];
  projects: Array<{ name: string; description: string; technologies?: string[] }>;
  education: Array<{ degree: string; institution: string; year?: string; gpa?: string }>;
  experience: Array<{ role: string; company?: string; duration?: string; highlights?: string[] }>;
  achievements: string[];
  interests: string[];
  experience_level: string;
  summary: string;
  raw_resume_text?: string;
}

export interface RankingWeights {
  skill_match: number;
  semantic_similarity: number;
  experience_match: number;
  location_preference: number;
  education_eligibility: number;
}

export interface MatchBreakdown {
  skill_match: number;
  semantic_similarity: number;
  experience_match: number;
  location_preference: number;
  education_eligibility: number;
  matching_skills: string[];
  missing_skills: string[];
  eligibility_note: string;
}

export interface Job {
  id: number;
  title: string;
  company: string;
  company_type: string;
  location: string;
  is_remote: boolean;
  experience_level: string;
  min_education: string;
  required_skills: string[];
  preferred_skills: string[];
  salary_min: number | null;
  salary_max: number | null;
  salary_period: string;
  description: string;
  apply_url: string;
}

export interface RankedJob {
  job: Job;
  match_score: number;
  breakdown: MatchBreakdown;
}

export interface ToolCallLog {
  tool_name: string;
  arguments: Record<string, unknown>;
  result_summary: string;
}

export interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  tool_calls: ToolCallLog[];
  recommended_jobs: RankedJob[];
  created_at: string;
}

export interface Conversation {
  id: number;
  title: string;
  created_at: string;
  updated_at: string;
  messages: ChatMessage[];
}

export interface ChatResponse {
  conversation_id: number;
  assistant_message: ChatMessage;
  tool_calls: ToolCallLog[];
  recommended_jobs: RankedJob[];
}

export interface UserMemory {
  id: number;
  user_id: number;
  preferred_roles: string[];
  location_preferences: string[];
  remote_only: boolean;
  salary_expectation: string;
  feedback_notes: string[];
  active_constraints: Record<string, unknown>;
  updated_at: string;
}

export interface JobInteraction {
  id: number;
  job_id: number;
  viewed: boolean;
  saved: boolean;
  applied: boolean;
  feedback: 'liked' | 'disliked' | null;
  feedback_reason: string;
  match_score_snapshot: number | null;
  updated_at: string;
  job?: Job;
}

export interface ApplicationPrep {
  job_id: number;
  job_title: string;
  company: string;
  tailored_summary: string;
  cover_letter: string;
  resume_bullet_suggestions: string[];
  interview_topics: string[];
}
