"""Weighted multi-factor job recommendation & ranking engine."""

from typing import Iterable

from app.models import CandidateProfile, Job, UserMemory
from app.schemas import JobOut, MatchBreakdown, RankedJobOut, RankingWeights
from app.services.embeddings import cosine_similarity

SKILL_SYNONYMS: dict[str, set[str]] = {
    "machine learning": {"ml", "machine learning", "scikit-learn", "sklearn"},
    "deep learning": {"dl", "deep learning", "neural networks"},
    "natural language processing": {"nlp", "natural language processing"},
    "postgresql": {"postgres", "postgresql", "sql"},
    "javascript": {"js", "javascript"},
    "typescript": {"ts", "typescript"},
    "kubernetes": {"k8s", "kubernetes"},
    "generative ai": {"genai", "generative ai", "llms", "llm"},
    "python": {"python", "python3"},
    "c++": {"c++", "cpp"},
}

EXPERIENCE_ORDER = {
    "internship": 0,
    "intern": 0,
    "entry-level": 1,
    "entry": 1,
    "junior": 1,
    "new grad": 1,
    "mid-level": 2,
    "mid": 2,
    "senior": 3,
    "staff": 4,
}

EDUCATION_ORDER = {
    "high school": 0,
    "bootcamp": 1,
    "associate": 1,
    "bachelor": 2,
    "bachelor's": 2,
    "b.tech": 2,
    "b.e": 2,
    "b.s": 2,
    "master": 3,
    "master's": 3,
    "m.tech": 3,
    "m.s": 3,
    "phd": 4,
    "doctorate": 4,
}


def _normalize_skill(skill: str) -> str:
    s = skill.strip().lower()
    for canonical, aliases in SKILL_SYNONYMS.items():
        if s in aliases:
            return canonical
    return s


def _skill_score(
    candidate_skills: Iterable[str],
    required_skills: list[str],
    preferred_skills: list[str],
) -> tuple[float, list[str], list[str]]:
    """Compute skill match in [0, 1] along with matching and missing skills."""
    cand_norm = {_normalize_skill(s) for s in candidate_skills if s.strip()}
    if not required_skills and not preferred_skills:
        return 0.75, [], []

    matching: list[str] = []
    missing: list[str] = []

    req_hits = 0
    for req in required_skills:
        if _normalize_skill(req) in cand_norm:
            req_hits += 1
            matching.append(req)
        else:
            missing.append(req)

    pref_hits = 0
    for pref in preferred_skills:
        if _normalize_skill(pref) in cand_norm:
            pref_hits += 1
            if pref not in matching:
                matching.append(pref)

    req_ratio = req_hits / len(required_skills) if required_skills else 1.0
    pref_ratio = pref_hits / len(preferred_skills) if preferred_skills else 1.0
    score = 0.75 * req_ratio + 0.25 * pref_ratio
    return max(0.0, min(1.0, score)), matching, missing


def _experience_score(candidate_level: str, job_level: str) -> float:
    cand_idx = EXPERIENCE_ORDER.get(candidate_level.strip().lower(), 0)
    job_idx = EXPERIENCE_ORDER.get(job_level.strip().lower(), 0)
    diff = abs(cand_idx - job_idx)
    if diff == 0:
        return 1.0
    if diff == 1:
        return 0.65
    if diff == 2:
        return 0.30
    return 0.10


def _location_score(job: Job, memory: UserMemory | None) -> float:
    if memory is None:
        return 1.0 if job.is_remote else 0.75

    if memory.remote_only:
        return 1.0 if job.is_remote else 0.10

    prefs = [p.strip().lower() for p in (memory.location_preferences or []) if p.strip()]
    if not prefs:
        return 1.0 if job.is_remote else 0.85

    job_loc = job.location.lower()
    if any(p in job_loc for p in prefs):
        return 1.0
    if job.is_remote and ("remote" in prefs or not prefs):
        return 1.0
    if job.is_remote:
        return 0.85
    return 0.35


def _highest_education_rank(education_list: list[dict]) -> int:
    best = 2
    for item in education_list or []:
        deg = str(item.get("degree", "")).lower()
        for key, rank in EDUCATION_ORDER.items():
            if key in deg:
                best = max(best, rank)
    return best


def _education_score(education_list: list[dict], min_education: str) -> tuple[float, str]:
    cand_rank = _highest_education_rank(education_list)
    req_rank = 2
    min_low = (min_education or "Bachelor's").lower()
    for key, rank in EDUCATION_ORDER.items():
        if key in min_low:
            req_rank = rank
            break

    if cand_rank >= req_rank:
        return 1.0, f"Meets minimum education requirement ({min_education})."
    if cand_rank == req_rank - 1:
        return 0.6, f"Slightly below preferred education ({min_education}), strong projects can compensate."
    return 0.25, f"Requires {min_education}."


def rank_job_for_candidate(
    job: Job,
    profile: CandidateProfile | None,
    memory: UserMemory | None,
    query_embedding: list[float] | None = None,
    weights: RankingWeights | None = None,
) -> RankedJobOut:
    """Compute weighted match score and detailed breakdown for a single job."""
    w = weights or RankingWeights()
    total_w = (
        w.skill_match
        + w.semantic_similarity
        + w.experience_match
        + w.location_preference
        + w.education_eligibility
    )
    if total_w <= 0:
        total_w = 1.0

    cand_skills: list[str] = []
    cand_level = "Internship"
    cand_edu: list[dict] = []
    profile_emb: list[float] | None = None

    if profile is not None:
        cand_skills = list(dict.fromkeys((profile.skills or []) + (profile.programming_languages or [])))
        cand_level = profile.experience_level or "Internship"
        cand_edu = profile.education or []
        profile_emb = profile.embedding

    skill_s, matching_skills, missing_skills = _skill_score(
        cand_skills, job.required_skills or [], job.preferred_skills or []
    )

    sem_scores: list[float] = []
    if query_embedding and job.embedding:
        sem_scores.append(cosine_similarity(query_embedding, job.embedding))
    if profile_emb and job.embedding:
        sem_scores.append(cosine_similarity(profile_emb, job.embedding))
    sem_s = sum(sem_scores) / len(sem_scores) if sem_scores else 0.5

    exp_s = _experience_score(cand_level, job.experience_level)
    loc_s = _location_score(job, memory)
    edu_s, edu_note = _education_score(cand_edu, job.min_education)

    weighted = (
        w.skill_match * skill_s
        + w.semantic_similarity * sem_s
        + w.experience_match * exp_s
        + w.location_preference * loc_s
        + w.education_eligibility * edu_s
    ) / total_w

    match_score = round(weighted * 100.0, 1)

    breakdown = MatchBreakdown(
        skill_match=round(skill_s * 100.0, 1),
        semantic_similarity=round(sem_s * 100.0, 1),
        experience_match=round(exp_s * 100.0, 1),
        location_preference=round(loc_s * 100.0, 1),
        education_eligibility=round(edu_s * 100.0, 1),
        matching_skills=matching_skills,
        missing_skills=missing_skills,
        eligibility_note=edu_note,
    )

    return RankedJobOut(
        job=JobOut.model_validate(job),
        match_score=match_score,
        breakdown=breakdown,
    )
