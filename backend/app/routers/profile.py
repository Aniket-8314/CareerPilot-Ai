"""Candidate resume upload, LLM structured parsing, and profile management."""

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import CandidateProfile, User
from app.schemas import CandidateProfileData, CandidateProfileOut, ResumeTextIn
from app.services.embeddings import embed_text
from app.services.resume_parser import (
    extract_text_from_bytes,
    parse_resume_to_profile,
    profile_to_embedding_text,
)

router = APIRouter(prefix="/api/profile", tags=["profile"])


def _upsert_profile(
    db: Session,
    user: User,
    parsed: CandidateProfileData,
    raw_text: str | None = None,
) -> CandidateProfile:
    emb_text = profile_to_embedding_text(parsed)
    embedding = embed_text(emb_text)

    profile = db.query(CandidateProfile).filter(CandidateProfile.user_id == user.id).first()
    if profile is None:
        profile = CandidateProfile(user_id=user.id)
        db.add(profile)

    profile.name = parsed.name or user.full_name
    profile.skills = parsed.skills
    profile.programming_languages = parsed.programming_languages
    profile.projects = parsed.projects
    profile.education = parsed.education
    profile.experience = parsed.experience
    profile.achievements = parsed.achievements
    profile.interests = parsed.interests
    profile.experience_level = parsed.experience_level
    profile.summary = parsed.summary
    if raw_text is not None:
        profile.raw_resume_text = raw_text
    profile.embedding = embedding

    db.commit()
    db.refresh(profile)
    return profile


@router.get("", response_model=CandidateProfileOut | None)
def get_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CandidateProfileOut | None:
    profile = db.query(CandidateProfile).filter(CandidateProfile.user_id == current_user.id).first()
    if not profile:
        return None
    return CandidateProfileOut.model_validate(profile)


@router.put("", response_model=CandidateProfileOut)
def update_profile(
    payload: CandidateProfileData,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CandidateProfileOut:
    profile = _upsert_profile(db, current_user, payload)
    return CandidateProfileOut.model_validate(profile)


@router.post("/upload-resume", response_model=CandidateProfileOut)
async def upload_resume(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CandidateProfileOut:
    data = await file.read()
    if not data:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")

    raw_text = extract_text_from_bytes(file.filename or "resume.txt", data)
    if len(raw_text.strip()) < 20:
        raise HTTPException(status_code=400, detail="Could not extract readable text from resume")

    parsed = parse_resume_to_profile(raw_text)
    profile = _upsert_profile(db, current_user, parsed, raw_text=raw_text)
    return CandidateProfileOut.model_validate(profile)


@router.post("/parse-text", response_model=CandidateProfileOut)
def parse_resume_text(
    payload: ResumeTextIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CandidateProfileOut:
    parsed = parse_resume_to_profile(payload.resume_text)
    profile = _upsert_profile(db, current_user, parsed, raw_text=payload.resume_text)
    return CandidateProfileOut.model_validate(profile)
