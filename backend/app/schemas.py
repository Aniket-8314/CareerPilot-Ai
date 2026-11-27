"""Pydantic schemas for API requests and responses."""

from datetime import datetime
from typing import Any
from pydantic import BaseModel, EmailStr, Field


# ---------- Auth ----------
class UserCreate(BaseModel):
    email: EmailStr
    full_name: str = Field(..., min_length=1, max_length=255)
    password: str = Field(..., min_length=6, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    email: str
    full_name: str
    created_at: datetime

    model_config = {"from_attributes": True}


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------- Resume / Candidate Profile ----------
class ProjectItem(BaseModel):
    name: str
    description: str = ""
    technologies: list[str] = Field(default_factory=list)


class EducationItem(BaseModel):
    degree: str
    institution: str = ""
    year: str = ""
    gpa: str = ""


class ExperienceItem(BaseModel):
    role: str
    company: str = ""
    duration: str = ""
    highlights: list[str] = Field(default_factory=list)


class CandidateProfileData(BaseModel):
    name: str = ""
    skills: list[str] = Field(default_factory=list)
    programming_languages: list[str] = Field(default_factory=list)
    projects: list[dict[str, Any]] = Field(default_factory=list)
    education: list[dict[str, Any]] = Field(default_factory=list)
    experience: list[dict[str, Any]] = Field(default_factory=list)
    achievements: list[str] = Field(default_factory=list)
    interests: list[str] = Field(default_factory=list)
    experience_level: str = "Internship"
    summary: str = ""


class CandidateProfileOut(CandidateProfileData):
    id: int
    user_id: int
    raw_resume_text: str = ""
    updated_at: datetime

    model_config = {"from_attributes": True}


class ResumeTextIn(BaseModel):
    resume_text: str = Field(..., min_length=20)


# ---------- Jobs & Ranking ----------
class RankingWeights(BaseModel):
    skill_match: float = Field(0.35, ge=0.0, le=1.0)
    semantic_similarity: float = Field(0.30, ge=0.0, le=1.0)
    experience_match: float = Field(0.15, ge=0.0, le=1.0)
    location_preference: float = Field(0.10, ge=0.0, le=1.0)
    education_eligibility: float = Field(0.10, ge=0.0, le=1.0)


class MatchBreakdown(BaseModel):
    skill_match: float
    semantic_similarity: float
    experience_match: float
    location_preference: float
    education_eligibility: float
    matching_skills: list[str] = Field(default_factory=list)
    missing_skills: list[str] = Field(default_factory=list)
    eligibility_note: str = ""


class JobOut(BaseModel):
    id: int
    title: str
    company: str
    company_type: str
    location: str
    is_remote: bool
    experience_level: str
    min_education: str
    required_skills: list[str]
    preferred_skills: list[str]
    salary_min: int | None = None
    salary_max: int | None = None
    salary_period: str | None = "year"
    description: str
    apply_url: str | None = ""

    model_config = {"from_attributes": True}


class RankedJobOut(BaseModel):
    job: JobOut
    match_score: float
    breakdown: MatchBreakdown


class JobSearchRequest(BaseModel):
    query: str = ""
    remote_only: bool | None = None
    experience_level: str | None = None
    location: str | None = None
    company_type: str | None = None
    limit: int = Field(20, ge=1, le=100)
    weights: RankingWeights | None = None


class JobInteractionIn(BaseModel):
    viewed: bool | None = None
    saved: bool | None = None
    applied: bool | None = None
    feedback: str | None = None  # "liked" | "disliked" | None
    feedback_reason: str | None = None


class JobInteractionOut(BaseModel):
    id: int
    job_id: int
    viewed: bool
    saved: bool
    applied: bool
    feedback: str | None
    feedback_reason: str
    match_score_snapshot: float | None
    updated_at: datetime
    job: JobOut | None = None

    model_config = {"from_attributes": True}


class ApplicationPrepOut(BaseModel):
    job_id: int
    job_title: str
    company: str
    tailored_summary: str
    cover_letter: str
    resume_bullet_suggestions: list[str]
    interview_topics: list[str]


# ---------- Memory & Preferences ----------
class UserMemoryUpdate(BaseModel):
    preferred_roles: list[str] | None = None
    location_preferences: list[str] | None = None
    remote_only: bool | None = None
    salary_expectation: str | None = None
    feedback_notes: list[str] | None = None


class UserMemoryOut(BaseModel):
    id: int
    user_id: int
    preferred_roles: list[str]
    location_preferences: list[str]
    remote_only: bool
    salary_expectation: str
    feedback_notes: list[str]
    active_constraints: dict[str, Any]
    updated_at: datetime

    model_config = {"from_attributes": True}


# ---------- Conversational Agent ----------
class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1)
    conversation_id: int | None = None


class ToolCallLog(BaseModel):
    tool_name: str
    arguments: dict[str, Any] = Field(default_factory=dict)
    result_summary: str = ""


class ChatMessageOut(BaseModel):
    id: int
    role: str
    content: str
    tool_calls: list[dict[str, Any]] = Field(default_factory=list)
    recommended_jobs: list[dict[str, Any]] = Field(default_factory=list)
    created_at: datetime

    model_config = {"from_attributes": True}


class ConversationOut(BaseModel):
    id: int
    title: str
    created_at: datetime
    updated_at: datetime
    messages: list[ChatMessageOut] = Field(default_factory=list)

    model_config = {"from_attributes": True}


class ChatResponse(BaseModel):
    conversation_id: int
    assistant_message: ChatMessageOut
    tool_calls: list[ToolCallLog] = Field(default_factory=list)
    recommended_jobs: list[RankedJobOut] = Field(default_factory=list)
