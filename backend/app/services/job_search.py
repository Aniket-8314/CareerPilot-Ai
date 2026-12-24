"""Semantic job search using pgvector cosine distance + multi-factor ranking."""

from pgvector.sqlalchemy import Vector
from sqlalchemy import cast
from sqlalchemy.orm import Session

from app.models import CandidateProfile, Job, UserMemory
from app.schemas import RankedJobOut, RankingWeights
from app.services.embeddings import embed_text
from app.services.ranking import rank_job_for_candidate


def search_and_rank_jobs(
    db: Session,
    profile: CandidateProfile | None,
    memory: UserMemory | None,
    query: str = "",
    remote_only: bool | None = None,
    experience_level: str | None = None,
    location: str | None = None,
    company_type: str | None = None,
    limit: int = 20,
    weights: RankingWeights | None = None,
) -> list[RankedJobOut]:
    """Retrieve semantically relevant jobs via pgvector (or cosine fallback) and rank them."""
    q = db.query(Job)

    effective_remote = remote_only
    if effective_remote is None and memory is not None and memory.remote_only:
        effective_remote = True

    if effective_remote:
        q = q.filter(Job.is_remote.is_(True))

    if experience_level:
        q = q.filter(Job.experience_level.ilike(f"%{experience_level}%"))

    if location and not effective_remote:
        q = q.filter(Job.location.ilike(f"%{location}%"))

    if company_type:
        q = q.filter(Job.company_type.ilike(f"%{company_type}%"))

    query_text = query.strip()
    if not query_text and profile is not None:
        query_text = (
            f"{profile.experience_level} {' '.join(profile.interests or [])} "
            f"{' '.join(profile.skills or [])}"
        ).strip()

    query_embedding = embed_text(query_text) if query_text else (profile.embedding if profile else None)

    candidate_pool_size = max(limit * 4, 50)
    if query_embedding and db.bind and db.bind.dialect.name == "postgresql":
        candidates = (
            q.order_by(Job.embedding.op("<=>")(cast(query_embedding, Vector(len(query_embedding)))))
            .limit(candidate_pool_size)
            .all()
        )
    else:
        candidates = q.all()

    ranked = [
        rank_job_for_candidate(
            job=job,
            profile=profile,
            memory=memory,
            query_embedding=query_embedding,
            weights=weights,
        )
        for job in candidates
    ]

    ranked.sort(key=lambda r: r.match_score, reverse=True)
    return ranked[:limit]
