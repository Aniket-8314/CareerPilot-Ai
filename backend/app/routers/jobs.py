"""Semantic job search, weighted ranking, interactions, and application prep."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import CandidateProfile, Job, JobInteraction, User
from app.schemas import (
    ApplicationPrepOut,
    JobInteractionIn,
    JobInteractionOut,
    JobSearchRequest,
    RankedJobOut,
)
from app.services.agent import generate_application_prep, get_or_create_memory
from app.services.job_search import search_and_rank_jobs
from app.services.ranking import rank_job_for_candidate

router = APIRouter(prefix="/api/jobs", tags=["jobs"])


@router.post("/search", response_model=list[RankedJobOut])
def search_jobs(
    payload: JobSearchRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[RankedJobOut]:
    profile = db.query(CandidateProfile).filter(CandidateProfile.user_id == current_user.id).first()
    memory = get_or_create_memory(db, current_user.id)
    return search_and_rank_jobs(
        db=db,
        profile=profile,
        memory=memory,
        query=payload.query,
        remote_only=payload.remote_only,
        experience_level=payload.experience_level,
        location=payload.location,
        company_type=payload.company_type,
        limit=payload.limit,
        weights=payload.weights,
    )


@router.get("/{job_id}/explain", response_model=RankedJobOut)
def explain_job(
    job_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RankedJobOut:
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    profile = db.query(CandidateProfile).filter(CandidateProfile.user_id == current_user.id).first()
    memory = get_or_create_memory(db, current_user.id)
    return rank_job_for_candidate(job, profile, memory)


@router.post("/{job_id}/interact", response_model=JobInteractionOut)
def interact_with_job(
    job_id: int,
    payload: JobInteractionIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> JobInteractionOut:
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    interaction = (
        db.query(JobInteraction)
        .filter(JobInteraction.user_id == current_user.id, JobInteraction.job_id == job_id)
        .first()
    )
    if interaction is None:
        profile = db.query(CandidateProfile).filter(CandidateProfile.user_id == current_user.id).first()
        memory = get_or_create_memory(db, current_user.id)
        ranked = rank_job_for_candidate(job, profile, memory)
        interaction = JobInteraction(
            user_id=current_user.id,
            job_id=job_id,
            match_score_snapshot=ranked.match_score,
        )
        db.add(interaction)

    if payload.viewed is not None:
        interaction.viewed = payload.viewed
    if payload.saved is not None:
        interaction.saved = payload.saved
    if payload.applied is not None:
        interaction.applied = payload.applied
    if payload.feedback is not None:
        interaction.feedback = payload.feedback
    if payload.feedback_reason is not None:
        interaction.feedback_reason = payload.feedback_reason

    db.commit()
    db.refresh(interaction)
    return JobInteractionOut.model_validate(interaction)


@router.post("/{job_id}/prepare", response_model=ApplicationPrepOut)
def prepare_application(
    job_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ApplicationPrepOut:
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    profile = db.query(CandidateProfile).filter(CandidateProfile.user_id == current_user.id).first()
    return generate_application_prep(job, profile)
