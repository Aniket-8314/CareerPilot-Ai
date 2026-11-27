"""Unit tests for the 5-factor weighted job ranking engine."""

from app.models import CandidateProfile, Job, UserMemory
from app.services.embeddings import embed_text
from app.services.ranking import rank_job_for_candidate


def test_weighted_ranking_prefers_matching_skills_and_remote():
    profile = CandidateProfile(
        user_id=1,
        name="Aniket",
        skills=["Python", "C++", "Machine Learning", "FastAPI", "SQL"],
        programming_languages=["Python", "C++", "SQL"],
        education=[{"degree": "Bachelor's", "institution": "IIT", "year": "2027"}],
        experience_level="Internship",
        embedding=embed_text("Python C++ Machine Learning FastAPI SQL Internship"),
    )
    memory = UserMemory(user_id=1, remote_only=True, location_preferences=["Remote"])

    strong_job = Job(
        id=1,
        title="Python Backend Intern",
        company="Veloce AI",
        company_type="Startup",
        location="Remote",
        is_remote=True,
        experience_level="Internship",
        min_education="Bachelor's",
        required_skills=["Python", "FastAPI", "SQL"],
        preferred_skills=["Machine Learning"],
        description="Build FastAPI backends with Python, SQL, and Machine Learning.",
        embedding=embed_text("Python Backend Intern FastAPI SQL Machine Learning Remote"),
    )

    weak_job = Job(
        id=2,
        title="Senior Java Enterprise Architect",
        company="LegacyCorp",
        company_type="Enterprise",
        location="New York, NY",
        is_remote=False,
        experience_level="Senior",
        min_education="Master's",
        required_skills=["Java", "Kubernetes", "Kafka"],
        preferred_skills=["Scala"],
        description="Lead enterprise Java microservices onsite in New York.",
        embedding=embed_text("Senior Java Enterprise Architect Kubernetes Kafka onsite"),
    )

    strong_ranked = rank_job_for_candidate(strong_job, profile, memory)
    weak_ranked = rank_job_for_candidate(weak_job, profile, memory)

    assert strong_ranked.match_score > weak_ranked.match_score
    assert strong_ranked.breakdown.skill_match == 100.0
    assert strong_ranked.breakdown.experience_match == 100.0
    assert strong_ranked.breakdown.location_preference == 100.0
    assert strong_ranked.breakdown.education_eligibility == 100.0
    assert "Python" in strong_ranked.breakdown.matching_skills
    assert len(strong_ranked.breakdown.missing_skills) == 0
    assert weak_ranked.breakdown.location_preference < 50.0
