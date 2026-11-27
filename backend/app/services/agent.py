"""Conversational AI Career Agent with tool calling, structured outputs, and persistent memory."""

import json
import re
from typing import Any

from sqlalchemy.orm import Session

from app.config import get_settings
from app.models import CandidateProfile, Conversation, ConversationMessage, Job, User, UserMemory
from app.schemas import ApplicationPrepOut, RankedJobOut, ToolCallLog
from app.services.job_search import search_and_rank_jobs
from app.services.llm_client import active_llm_provider, generate_structured_json, generate_text
from app.services.ranking import rank_job_for_candidate


def get_or_create_memory(db: Session, user_id: int) -> UserMemory:
    """Fetch or initialize persistent UserMemory for a user."""
    memory = db.query(UserMemory).filter(UserMemory.user_id == user_id).first()
    if memory is None:
        memory = UserMemory(user_id=user_id)
        db.add(memory)
        db.commit()
        db.refresh(memory)
    return memory


def generate_application_prep(job: Job, profile: CandidateProfile | None) -> ApplicationPrepOut:
    """Generate tailored application materials (cover letter, resume bullets, interview topics)."""
    cand_name = profile.name if profile and profile.name else "Candidate"
    cand_skills = (profile.skills or []) if profile else []
    ranked = rank_job_for_candidate(job, profile, None)
    matching = ranked.breakdown.matching_skills
    missing = ranked.breakdown.missing_skills

    llm_resp = generate_structured_json(
        "You are an expert career coach. Return JSON with keys: "
        "tailored_summary (string), cover_letter (string), "
        "resume_bullet_suggestions (list of 3 strings), interview_topics (list of 4 strings).",
        f"Candidate: {cand_name}, Skills: {cand_skills}, Level: {profile.experience_level if profile else 'Internship'}\n"
        f"Target Job: {job.title} at {job.company} ({job.location})\n"
        f"Description: {job.description}\n"
        f"Matching skills: {matching}, Missing skills: {missing}",
    )
    if llm_resp and isinstance(llm_resp, dict):
        try:
            return ApplicationPrepOut(
                job_id=job.id,
                job_title=job.title,
                company=job.company,
                tailored_summary=str(llm_resp.get("tailored_summary", "")),
                cover_letter=str(llm_resp.get("cover_letter", "")),
                resume_bullet_suggestions=list(llm_resp.get("resume_bullet_suggestions", []))[:5],
                interview_topics=list(llm_resp.get("interview_topics", []))[:6],
            )
        except Exception:
            pass

    matched_str = ", ".join(matching[:5]) if matching else "software engineering and problem solving"
    missing_str = ", ".join(missing[:3]) if missing else "domain-specific tooling"
    tailored_summary = (
        f"Position yourself as a {profile.experience_level if profile else 'motivated'} builder "
        f"with hands-on strength in {matched_str} ({ranked.match_score}% overall match for {job.title})."
    )
    cover_letter = (
        f"Dear {job.company} Hiring Team,\n\n"
        f"I am excited to apply for the {job.title} role at {job.company}. "
        f"With my background in {matched_str}, I am eager to contribute immediately to your team's work.\n\n"
        f"In my recent projects and coursework, I have built production-ready systems and applied strong fundamentals "
        f"aligned with {job.company}'s mission. I am also actively ramping up on {missing_str} to maximize my impact.\n\n"
        f"Thank you for your consideration.\nSincerely,\n{cand_name}"
    )
    bullets = [
        f"Highlight a project demonstrating {matching[0] if matching else 'Python'} with measurable latency or accuracy metrics.",
        f"Emphasize API design, testing, and deployment skills relevant to {job.title} at {job.company}.",
        f"Address {missing[0] if missing else 'system scalability'} by showcasing quick ramp-up in a related project.",
    ]
    topics = [
        f"Core concepts in {', '.join(job.required_skills[:3]) or 'backend & AI systems'}",
        f"System design & architecture for {job.company_type} scale",
        "Deep dive into your strongest technical project and trade-offs",
        f"Bridging gaps in {missing_str}",
    ]
    return ApplicationPrepOut(
        job_id=job.id,
        job_title=job.title,
        company=job.company,
        tailored_summary=tailored_summary,
        cover_letter=cover_letter,
        resume_bullet_suggestions=bullets,
        interview_topics=topics,
    )


class CareerAgentRunner:
    """Executes multi-turn tool-calling agent workflows for a user."""

    def __init__(self, db: Session, user: User) -> None:
        self.db = db
        self.user = user
        self.profile = db.query(CandidateProfile).filter(CandidateProfile.user_id == user.id).first()
        self.memory = get_or_create_memory(db, user.id)
        self.tool_logs: list[ToolCallLog] = []
        self.last_recommended: list[RankedJobOut] = []

    def tool_get_candidate_profile(self) -> dict[str, Any]:
        """Retrieve the candidate's structured profile and remembered preferences."""
        if self.profile is None:
            result: dict[str, Any] = {"has_profile": False, "message": "No resume uploaded yet."}
        else:
            result = {
                "has_profile": True,
                "name": self.profile.name,
                "skills": self.profile.skills,
                "programming_languages": self.profile.programming_languages,
                "experience_level": self.profile.experience_level,
                "interests": self.profile.interests,
                "education": self.profile.education,
                "summary": self.profile.summary,
            }
        result["memory"] = {
            "preferred_roles": self.memory.preferred_roles,
            "location_preferences": self.memory.location_preferences,
            "remote_only": self.memory.remote_only,
            "salary_expectation": self.memory.salary_expectation,
        }
        self.tool_logs.append(
            ToolCallLog(
                tool_name="get_candidate_profile",
                arguments={},
                result_summary=f"Loaded profile ({len(result.get('skills', []))} skills) & preferences",
            )
        )
        return result

    def tool_search_and_rank_jobs(
        self,
        query: str = "",
        remote_only: bool | None = None,
        experience_level: str | None = None,
        location: str | None = None,
        company_type: str | None = None,
        limit: int = 5,
    ) -> list[dict[str, Any]]:
        """Semantically search jobs and rank them using the 5-factor weighted model."""
        ranked = search_and_rank_jobs(
            db=self.db,
            profile=self.profile,
            memory=self.memory,
            query=query,
            remote_only=remote_only,
            experience_level=experience_level,
            location=location,
            company_type=company_type,
            limit=limit,
        )
        self.last_recommended = ranked
        self.tool_logs.append(
            ToolCallLog(
                tool_name="search_and_rank_jobs",
                arguments={
                    "query": query,
                    "remote_only": remote_only,
                    "experience_level": experience_level,
                    "location": location,
                    "company_type": company_type,
                    "limit": limit,
                },
                result_summary=f"Retrieved and ranked {len(ranked)} matching jobs",
            )
        )
        return [
            {
                "job_id": r.job.id,
                "title": r.job.title,
                "company": r.job.company,
                "location": r.job.location,
                "is_remote": r.job.is_remote,
                "experience_level": r.job.experience_level,
                "match_score": r.match_score,
                "matching_skills": r.breakdown.matching_skills,
                "missing_skills": r.breakdown.missing_skills,
            }
            for r in ranked
        ]

    def tool_update_user_preferences(
        self,
        remote_only: bool | None = None,
        location_preferences: list[str] | None = None,
        preferred_roles: list[str] | None = None,
        salary_expectation: str | None = None,
        feedback_note: str | None = None,
    ) -> dict[str, Any]:
        """Persist updated user preferences into PostgreSQL memory."""
        if remote_only is not None:
            self.memory.remote_only = remote_only
        if location_preferences is not None:
            self.memory.location_preferences = location_preferences
        if preferred_roles is not None:
            self.memory.preferred_roles = preferred_roles
        if salary_expectation is not None:
            self.memory.salary_expectation = salary_expectation
        if feedback_note:
            notes = list(self.memory.feedback_notes or [])
            notes.append(feedback_note)
            self.memory.feedback_notes = notes[-20:]

        constraints = dict(self.memory.active_constraints or {})
        if remote_only is not None:
            constraints["remote_only"] = remote_only
        self.memory.active_constraints = constraints
        self.db.commit()
        self.db.refresh(self.memory)

        self.tool_logs.append(
            ToolCallLog(
                tool_name="update_user_preferences",
                arguments={
                    "remote_only": remote_only,
                    "location_preferences": location_preferences,
                    "preferred_roles": preferred_roles,
                    "salary_expectation": salary_expectation,
                },
                result_summary="Updated persistent user preferences in database",
            )
        )
        return {
            "remote_only": self.memory.remote_only,
            "location_preferences": self.memory.location_preferences,
            "preferred_roles": self.memory.preferred_roles,
            "salary_expectation": self.memory.salary_expectation,
        }

    def tool_explain_job_fit(self, job_id: int | None = None, job_title: str = "") -> dict[str, Any]:
        """Explain why a specific job is suitable: matching skills, missing skills, eligibility."""
        job: Job | None = None
        if job_id is not None:
            job = self.db.query(Job).filter(Job.id == job_id).first()
        if job is None and job_title:
            job = self.db.query(Job).filter(Job.title.ilike(f"%{job_title}%")).first()
        if job is None:
            ranked_list = search_and_rank_jobs(self.db, self.profile, self.memory, limit=1)
            if not ranked_list:
                return {"error": "No jobs found to explain."}
            ranked = ranked_list[0]
        else:
            ranked = rank_job_for_candidate(job, self.profile, self.memory)

        self.last_recommended = [ranked]
        self.tool_logs.append(
            ToolCallLog(
                tool_name="explain_job_fit",
                arguments={"job_id": ranked.job.id, "job_title": ranked.job.title},
                result_summary=f"Analyzed fit for {ranked.job.title} ({ranked.match_score}%)",
            )
        )
        return {
            "job_id": ranked.job.id,
            "title": ranked.job.title,
            "company": ranked.job.company,
            "match_score": ranked.match_score,
            "breakdown": ranked.breakdown.model_dump(),
        }

    def tool_prepare_application(self, job_id: int) -> dict[str, Any]:
        """Generate tailored cover letter and interview prep for a job."""
        job = self.db.query(Job).filter(Job.id == job_id).first()
        if not job:
            return {"error": f"Job {job_id} not found."}
        prep = generate_application_prep(job, self.profile)
        self.tool_logs.append(
            ToolCallLog(
                tool_name="prepare_application",
                arguments={"job_id": job_id},
                result_summary=f"Prepared cover letter & interview guide for {job.title}",
            )
        )
        return prep.model_dump()

    def _extract_constraints(self, message: str, history: list[ConversationMessage]) -> dict[str, Any]:
        low = message.lower()

        remote_only: bool | None = None
        if any(kw in low for kw in ["only remote", "remote only", "remote internship", "remote job", "work from home"]):
            remote_only = True
        elif "onsite" in low or "in-person" in low:
            remote_only = False

        exp_level: str | None = None
        if "intern" in low:
            exp_level = "Internship"
        elif "entry" in low or "new grad" in low or "junior" in low:
            exp_level = "Entry-Level"
        elif "senior" in low:
            exp_level = "Senior"
        elif "mid" in low:
            exp_level = "Mid-Level"

        company_type: str | None = None
        if "startup" in low:
            company_type = "Startup"
        elif "enterprise" in low:
            company_type = "Enterprise"

        last_query = ""
        for msg in reversed(history):
            if msg.role == "user" and len(msg.content.split()) > 3:
                if not any(k in msg.content.lower() for k in ["why", "suitable", "prepare", "cover letter"]):
                    last_query = msg.content
                    break

        return {
            "remote_only": remote_only,
            "experience_level": exp_level,
            "company_type": company_type,
            "last_query": last_query,
        }

    def _find_referenced_job(self, message: str, history: list[ConversationMessage]) -> RankedJobOut | None:
        low = message.lower()
        recent_jobs: list[dict[str, Any]] = []
        for msg in reversed(history):
            if msg.role == "assistant" and msg.recommended_jobs:
                recent_jobs = msg.recommended_jobs
                break

        for rj in recent_jobs:
            job_info = rj.get("job", {})
            title = str(job_info.get("title", "")).lower()
            company = str(job_info.get("company", "")).lower()
            if (title and title in low) or (company and company in low):
                job = self.db.query(Job).filter(Job.id == job_info.get("id")).first()
                if job:
                    return rank_job_for_candidate(job, self.profile, self.memory)

        if recent_jobs:
            idx = 0
            if "second" in low or "#2" in low:
                idx = min(1, len(recent_jobs) - 1)
            elif "third" in low or "#3" in low:
                idx = min(2, len(recent_jobs) - 1)
            job_id = recent_jobs[idx].get("job", {}).get("id")
            if job_id:
                job = self.db.query(Job).filter(Job.id == job_id).first()
                if job:
                    return rank_job_for_candidate(job, self.profile, self.memory)
        return None

    def _run_openai_with_tools(
        self, message: str, history: list[ConversationMessage]
    ) -> str | None:
        provider = active_llm_provider()
        if provider != "openai":
            return None

        try:
            from openai import OpenAI

            settings = get_settings()
            client = OpenAI(api_key=settings.OPENAI_API_KEY)
            tools = [
                {
                    "type": "function",
                    "function": {
                        "name": "get_candidate_profile",
                        "description": "Retrieve candidate skills, education, experience level, and saved preferences.",
                        "parameters": {"type": "object", "properties": {}},
                    },
                },
                {
                    "type": "function",
                    "function": {
                        "name": "search_and_rank_jobs",
                        "description": "Semantically search and rank jobs matching the user's query and profile.",
                        "parameters": {
                            "type": "object",
                            "properties": {
                                "query": {"type": "string"},
                                "remote_only": {"type": "boolean"},
                                "experience_level": {"type": "string"},
                                "location": {"type": "string"},
                                "company_type": {"type": "string"},
                                "limit": {"type": "integer"},
                            },
                        },
                    },
                },
                {
                    "type": "function",
                    "function": {
                        "name": "update_user_preferences",
                        "description": "Persist user preferences such as remote_only, locations, or salary expectations.",
                        "parameters": {
                            "type": "object",
                            "properties": {
                                "remote_only": {"type": "boolean"},
                                "location_preferences": {"type": "array", "items": {"type": "string"}},
                                "preferred_roles": {"type": "array", "items": {"type": "string"}},
                                "salary_expectation": {"type": "string"},
                            },
                        },
                    },
                },
                {
                    "type": "function",
                    "function": {
                        "name": "explain_job_fit",
                        "description": "Explain matching skills, missing skills, and eligibility for a job.",
                        "parameters": {
                            "type": "object",
                            "properties": {
                                "job_id": {"type": "integer"},
                                "job_title": {"type": "string"},
                            },
                        },
                    },
                },
            ]
            messages: list[dict[str, Any]] = [
                {
                    "role": "system",
                    "content": (
                        "You are CareerPilot AI, an autonomous career agent. Always inspect the candidate "
                        "profile and use tools before recommending or explaining jobs. Be concise and helpful."
                    ),
                }
            ]
            for h in history[-6:]:
                messages.append({"role": h.role, "content": h.content})
            messages.append({"role": "user", "content": message})

            tool_map = {
                "get_candidate_profile": self.tool_get_candidate_profile,
                "search_and_rank_jobs": self.tool_search_and_rank_jobs,
                "update_user_preferences": self.tool_update_user_preferences,
                "explain_job_fit": self.tool_explain_job_fit,
            }

            for _ in range(4):
                resp = client.chat.completions.create(
                    model=settings.OPENAI_MODEL,
                    messages=messages,
                    tools=tools,
                    temperature=0.2,
                )
                choice = resp.choices[0].message
                if not choice.tool_calls:
                    return choice.content

                messages.append(choice.model_dump(exclude_none=True))
                for tc in choice.tool_calls:
                    fn_name = tc.function.name
                    args = json.loads(tc.function.arguments or "{}")
                    result = tool_map[fn_name](**args) if fn_name in tool_map else {"error": "Unknown tool"}
                    messages.append({
                        "role": "tool",
                        "tool_call_id": tc.id,
                        "content": json.dumps(result),
                    })
        except Exception:
            return None
        return None

    def run(self, message: str, history: list[ConversationMessage]) -> tuple[str, list[ToolCallLog], list[RankedJobOut]]:
        """Process a user turn, execute tools, update memory, and return structured response."""
        llm_reply = self._run_openai_with_tools(message, history)
        if llm_reply:
            return llm_reply, self.tool_logs, self.last_recommended

        low = message.lower()
        profile_data = self.tool_get_candidate_profile()
        constraints = self._extract_constraints(message, history)

        is_search_intent = any(
            low.startswith(prefix) or f" {prefix} " in low
            for prefix in ["find ", "search ", "show ", "recommend ", "looking for ", "only show"]
        )
        if not is_search_intent and any(
            kw in low for kw in ["why", "suitable", "fit", "explain", "eligible", "missing skill"]
        ):
            ref = self._find_referenced_job(message, history)
            if ref:
                info = self.tool_explain_job_fit(job_id=ref.job.id)
            else:
                info = self.tool_explain_job_fit(job_title=message)

            if "error" in info:
                return "I couldn't find that specific job. Try searching for roles first!", self.tool_logs, []

            bd = info["breakdown"]
            matching = ", ".join(bd["matching_skills"]) or "general software engineering"
            missing = ", ".join(bd["missing_skills"]) or "None — you cover all listed required skills!"
            reply = (
                f"### Why **{info['title']}** at **{info['company']}** is a **{info['match_score']}% match**\n\n"
                f"- **Matching Skills ({bd['skill_match']}%):** {matching}\n"
                f"- **Missing / Growth Skills:** {missing}\n"
                f"- **Semantic Alignment:** {bd['semantic_similarity']}%\n"
                f"- **Experience & Location Fit:** {bd['experience_match']}% experience / {bd['location_preference']}% location\n"
                f"- **Eligibility ({bd['education_eligibility']}%):** {bd['eligibility_note']}\n\n"
                "Would you like me to draft a tailored cover letter or interview prep for this role?"
            )
            return reply, self.tool_logs, self.last_recommended

        if any(kw in low for kw in ["prepare", "cover letter", "apply", "interview", "tailor"]):
            ref = self._find_referenced_job(message, history)
            if ref:
                prep = self.tool_prepare_application(ref.job.id)
                bullets = "\n".join(f"- {b}" for b in prep["resume_bullet_suggestions"])
                topics = "\n".join(f"- {t}" for t in prep["interview_topics"])
                reply = (
                    f"### Application Prep: **{prep['job_title']}** at **{prep['company']}**\n\n"
                    f"**Strategy:** {prep['tailored_summary']}\n\n"
                    f"**Suggested Resume Bullets:**\n{bullets}\n\n"
                    f"**Key Interview Topics:**\n{topics}\n\n"
                    f"**Draft Cover Letter:**\n```text\n{prep['cover_letter']}\n```"
                )
                return reply, self.tool_logs, [ref]

        salary_match = re.search(r"(\$\s?\d[\d,]*(?:\s?(?:k|/mo|month|year|hr))?)", low)
        if constraints["remote_only"] is not None or salary_match or "prefer" in low:
            self.tool_update_user_preferences(
                remote_only=constraints["remote_only"],
                salary_expectation=salary_match.group(1) if salary_match else None,
            )

        search_query = message
        if len(message.split()) <= 6 and constraints["remote_only"] is not None and constraints["last_query"]:
            search_query = f"{constraints['last_query']} {message}"

        results = self.tool_search_and_rank_jobs(
            query=search_query,
            remote_only=constraints["remote_only"],
            experience_level=constraints["experience_level"],
            company_type=constraints["company_type"],
            limit=5,
        )

        if not results:
            return (
                "I didn't find exact matches with those strict filters. Try relaxing the remote or experience constraints!",
                self.tool_logs,
                [],
            )

        top_lines = "\n".join(
            f"{i+1}. **{r['title']}** at {r['company']} — **{r['match_score']}% match** "
            f"({'Remote' if r['is_remote'] else r['location']})"
            for i, r in enumerate(results)
        )
        profile_note = (
            f"Based on your profile ({', '.join(profile_data.get('skills', [])[:5]) or 'general'})"
            if profile_data.get("has_profile")
            else "Based on your query (tip: upload your resume for personalized skill scoring)"
        )
        remote_note = " (filtered to **remote** roles)" if (constraints["remote_only"] or self.memory.remote_only) else ""

        polished = generate_text(
            "You are CareerPilot AI. Summarize these ranked job recommendations concisely in 2-3 sentences, "
            "referencing the candidate's skills and inviting follow-up questions.",
            f"User query: {message}\nProfile: {profile_note}\nTop results:\n{top_lines}",
        )
        intro = polished.strip() if polished else f"{profile_note}{remote_note}, here are your top ranked opportunities:"
        reply = f"{intro}\n\n{top_lines}\n\nAsk me *\"Why is the first job suitable for me?\"* or *\"Prepare my application for it.\"*"
        return reply, self.tool_logs, self.last_recommended


def run_agent_turn(
    db: Session,
    user: User,
    message: str,
    conversation_id: int | None = None,
) -> tuple[Conversation, ConversationMessage, list[ToolCallLog], list[RankedJobOut]]:
    """Run a full persistent conversational turn and save messages to PostgreSQL."""
    conv: Conversation | None = None
    if conversation_id is not None:
        conv = (
            db.query(Conversation)
            .filter(Conversation.id == conversation_id, Conversation.user_id == user.id)
            .first()
        )
    if conv is None:
        title = message[:60].strip() + ("..." if len(message) > 60 else "")
        conv = Conversation(user_id=user.id, title=title or "Career Search Session")
        db.add(conv)
        db.commit()
        db.refresh(conv)

    history = (
        db.query(ConversationMessage)
        .filter(ConversationMessage.conversation_id == conv.id)
        .order_by(ConversationMessage.created_at.asc())
        .all()
    )

    user_msg = ConversationMessage(
        conversation_id=conv.id,
        role="user",
        content=message,
    )
    db.add(user_msg)
    db.commit()

    runner = CareerAgentRunner(db, user)
    reply_text, tool_logs, recommended = runner.run(message, history)

    assistant_msg = ConversationMessage(
        conversation_id=conv.id,
        role="assistant",
        content=reply_text,
        tool_calls=[t.model_dump() for t in tool_logs],
        recommended_jobs=[r.model_dump() for r in recommended],
    )
    db.add(assistant_msg)
    db.commit()
    db.refresh(assistant_msg)

    return conv, assistant_msg, tool_logs, recommended
