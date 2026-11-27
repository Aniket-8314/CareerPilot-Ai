"""Intelligent resume text extraction and structured JSON parsing."""

import io
import re
from typing import Any

from app.schemas import CandidateProfileData
from app.services.llm_client import generate_structured_json

RESUME_SYSTEM_PROMPT = """You are an expert technical recruiter and resume parser.
Extract structured candidate information from the resume text into strict JSON with these exact keys:
{
  "name": "string",
  "skills": ["list of technical skills, frameworks, tools, domains"],
  "programming_languages": ["list of programming languages"],
  "projects": [{"name": "string", "description": "string", "technologies": ["string"]}],
  "education": [{"degree": "string", "institution": "string", "year": "string", "gpa": "string"}],
  "experience": [{"role": "string", "company": "string", "duration": "string", "highlights": ["string"]}],
  "achievements": ["list of awards, hackathon wins, publications, scholarships"],
  "interests": ["list of career interests such as Software Engineering, AI/ML, Backend, Data Science"],
  "experience_level": "one of: Internship, Entry-Level, Mid-Level, Senior",
  "summary": "2-sentence professional summary of the candidate"
}
Return ONLY valid JSON."""

KNOWN_LANGUAGES = [
    "Python", "C++", "C", "Java", "JavaScript", "TypeScript", "Go", "Rust",
    "SQL", "R", "Kotlin", "Swift", "Scala", "Bash",
]

KNOWN_SKILLS = [
    "Machine Learning", "Deep Learning", "Natural Language Processing", "NLP",
    "Computer Vision", "LLMs", "Generative AI", "RAG", "LangChain",
    "PyTorch", "TensorFlow", "Scikit-learn", "Sentence Transformers", "Hugging Face",
    "FastAPI", "Django", "Flask", "Node.js", "Express", "React", "Next.js",
    "Tailwind CSS", "PostgreSQL", "pgvector", "MongoDB", "Redis", "MySQL",
    "Docker", "Kubernetes", "AWS", "GCP", "Azure", "Git", "CI/CD",
    "REST APIs", "GraphQL", "Microservices", "Data Structures", "Algorithms",
    "System Design", "Pandas", "NumPy", "Apache Spark", "Kafka",
]

INTEREST_KEYWORDS = {
    "AI/ML": ["machine learning", "deep learning", "ai", "llm", "nlp", "pytorch", "tensorflow"],
    "Software Engineering": ["software", "backend", "full-stack", "api", "microservices", "fastapi"],
    "Backend Engineering": ["backend", "fastapi", "django", "postgresql", "redis", "kafka"],
    "Data Science": ["data science", "pandas", "analytics", "statistics", "sql"],
    "Cloud & DevOps": ["docker", "kubernetes", "aws", "gcp", "terraform", "ci/cd"],
}


def extract_text_from_bytes(filename: str, data: bytes) -> str:
    """Extract plain text from PDF, DOCX, or TXT file bytes."""
    lower = filename.lower()
    if lower.endswith(".pdf"):
        from pypdf import PdfReader

        reader = PdfReader(io.BytesIO(data))
        return "\n".join(page.extract_text() or "" for page in reader.pages).strip()

    if lower.endswith(".docx"):
        from docx import Document

        doc = Document(io.BytesIO(data))
        return "\n".join(p.text for p in doc.paragraphs if p.text.strip()).strip()

    return data.decode("utf-8", errors="ignore").strip()


def _fallback_parse_resume(text: str) -> CandidateProfileData:
    """Deterministic parser used when no external LLM API key is configured."""
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    name = ""
    if lines:
        first = lines[0]
        if len(first.split()) <= 4 and "@" not in first and not first.lower().startswith("resume"):
            name = re.sub(r"[^A-Za-z\s.-]", "", first).strip()

    lower_text = text.lower()

    languages = [
        lang for lang in KNOWN_LANGUAGES
        if re.search(rf"(?<![a-z0-9+#]){re.escape(lang.lower())}(?![a-z0-9+#])", lower_text)
    ]

    skills = [
        skill for skill in KNOWN_SKILLS
        if skill.lower() in lower_text
    ]
    combined_skills = list(dict.fromkeys(languages + skills))

    education: list[dict[str, Any]] = []
    edu_patterns = [
        (r"(b\.?tech|b\.?e\.?|bachelor['’]?s?|b\.?s\.?c?|undergraduate)[^\n]*", "Bachelor's"),
        (r"(m\.?tech|m\.?s\.?|master['’]?s?|graduate)[^\n]*", "Master's"),
        (r"(ph\.?d\.?|doctorate)[^\n]*", "PhD"),
    ]
    for pat, label in edu_patterns:
        match = re.search(pat, text, re.IGNORECASE)
        if match:
            education.append({
                "degree": label,
                "institution": match.group(0).strip()[:120],
                "year": "",
                "gpa": "",
            })

    experience_level = "Internship"
    if re.search(r"\b(senior|staff|principal|lead engineer|5\+ years|6\+ years)\b", lower_text):
        experience_level = "Senior"
    elif re.search(r"\b(3\+ years|4\+ years|software engineer ii|mid-level)\b", lower_text):
        experience_level = "Mid-Level"
    elif re.search(r"\b(full-time|new grad|entry-level|1\+ year|2\+ years)\b", lower_text):
        experience_level = "Entry-Level"

    interests = [
        interest for interest, kws in INTEREST_KEYWORDS.items()
        if any(kw in lower_text for kw in kws)
    ] or ["Software Engineering"]

    projects: list[dict[str, Any]] = []
    experience: list[dict[str, Any]] = []
    achievements: list[str] = []

    section = ""
    for ln in lines[1:]:
        low = ln.lower().rstrip(":")
        if low in {"projects", "key projects", "academic projects"}:
            section = "projects"
            continue
        if low in {"experience", "work experience", "internships"}:
            section = "experience"
            continue
        if low in {"achievements", "awards", "honors"}:
            section = "achievements"
            continue
        if low in {"education", "skills", "technical skills"}:
            section = low
            continue

        clean_ln = ln.lstrip("-•* ").strip()
        if not clean_ln:
            continue
        if section == "projects" and len(projects) < 5:
            projects.append({"name": clean_ln[:80], "description": clean_ln, "technologies": []})
        elif section == "experience" and len(experience) < 5:
            experience.append({"role": clean_ln[:80], "company": "", "duration": "", "highlights": [clean_ln]})
        elif section == "achievements" and len(achievements) < 5:
            achievements.append(clean_ln)

    summary = (
        f"{name or 'Candidate'} targeting {experience_level} roles in "
        f"{', '.join(interests[:2])} with skills in {', '.join(combined_skills[:5]) or 'software development'}."
    )

    return CandidateProfileData(
        name=name,
        skills=combined_skills,
        programming_languages=languages,
        projects=projects,
        education=education,
        experience=experience,
        achievements=achievements,
        interests=interests,
        experience_level=experience_level,
        summary=summary,
    )


def parse_resume_to_profile(resume_text: str) -> CandidateProfileData:
    """Parse resume text into structured CandidateProfileData using LLM or fallback."""
    llm_data = generate_structured_json(
        RESUME_SYSTEM_PROMPT,
        f"Parse the following resume:\n\n{resume_text[:12000]}",
    )
    if llm_data and isinstance(llm_data, dict):
        try:
            profile = CandidateProfileData(**llm_data)
            merged_skills = list(dict.fromkeys(profile.skills + profile.programming_languages))
            profile.skills = merged_skills
            return profile
        except Exception:
            pass
    return _fallback_parse_resume(resume_text)


def profile_to_embedding_text(profile: CandidateProfileData) -> str:
    """Build a rich text representation of a candidate profile for semantic embedding."""
    parts = [
        f"Experience Level: {profile.experience_level}",
        f"Interests: {', '.join(profile.interests)}",
        f"Skills: {', '.join(profile.skills)}",
        f"Programming Languages: {', '.join(profile.programming_languages)}",
        f"Summary: {profile.summary}",
    ]
    for proj in profile.projects[:4]:
        parts.append(f"Project: {proj.get('name', '')} - {proj.get('description', '')}")
    for exp in profile.experience[:4]:
        parts.append(f"Experience: {exp.get('role', '')} at {exp.get('company', '')}")
    for edu in profile.education[:2]:
        parts.append(f"Education: {edu.get('degree', '')} {edu.get('institution', '')}")
    return "\n".join(p for p in parts if p.strip())
