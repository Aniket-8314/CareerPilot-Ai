"""Unit tests for resume parsing into structured JSON."""

from app.services.resume_parser import parse_resume_to_profile

SAMPLE_RESUME = """
Aniket Sharma
aniket@example.com

Education
B.Tech in Computer Science and Engineering, 2026

Skills
Python, C++, Machine Learning, FastAPI, SQL, PostgreSQL, Docker, React

Projects
CareerPilot AI: Built a semantic job search engine using Sentence Transformers, FastAPI, and pgvector.
Smart Vision: Real-time object detection pipeline using PyTorch and C++.

Achievements
Winner, National AI Hackathon 2025
"""


def test_parse_resume_extracts_structured_fields():
    parsed = parse_resume_to_profile(SAMPLE_RESUME)
    assert parsed.name == "Aniket Sharma"
    assert "Python" in parsed.programming_languages
    assert "C++" in parsed.programming_languages
    assert "FastAPI" in parsed.skills
    assert "Machine Learning" in parsed.skills
    assert parsed.experience_level == "Internship"
    assert len(parsed.education) >= 1
    assert len(parsed.projects) >= 1
    assert len(parsed.achievements) >= 1
    assert "AI/ML" in parsed.interests
