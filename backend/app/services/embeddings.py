import hashlib
import logging
import os
from typing import Iterable, Optional

import numpy as np

from app.config import settings

logger = logging.getLogger(__name__)

_model = None
_model_failed = False


def _get_model():
    global _model, _model_failed
    if os.getenv("CAREERPILOT_FAKE_EMBEDDINGS") == "1":
        return None
    if _model is not None or _model_failed:
        return _model
    try:
        from sentence_transformers import SentenceTransformer

        logger.info("Loading SentenceTransformer model: %s", settings.EMBEDDING_MODEL)
        _model = SentenceTransformer(settings.EMBEDDING_MODEL)
        return _model
    except Exception as exc:
        logger.warning("Could not load SentenceTransformer (%s); using deterministic fallback embeddings.", exc)
        _model_failed = True
        return None


def _hash_fallback_embedding(text: str, dim: int = settings.EMBEDDING_DIM) -> list[float]:
    """Deterministic n-gram + token hash embedding for offline/test fallback."""
    vec = np.zeros(dim, dtype=np.float32)
    tokens = [t.strip(".,:;!?()[]{}\"'").lower() for t in text.split() if t.strip()]
    if not tokens:
        vec[0] = 1.0
        return vec.tolist()
    for tok in tokens:
        h = int(hashlib.sha256(tok.encode("utf-8")).hexdigest(), 16)
        idx = h % dim
        sign = 1.0 if ((h >> 8) & 1) == 0 else -1.0
        vec[idx] += sign
        # Also add character 3-grams for partial semantic overlap
        for i in range(max(0, len(tok) - 2)):
            gram = tok[i : i + 3]
            gh = int(hashlib.md5(gram.encode("utf-8")).hexdigest(), 16)
            vec[gh % dim] += 0.35 * (1.0 if ((gh >> 4) & 1) == 0 else -1.0)
    norm = float(np.linalg.norm(vec))
    if norm > 0:
        vec /= norm
    return vec.tolist()


def embed_text(text: str) -> list[float]:
    """Generate a normalized embedding vector for a single string."""
    cleaned = (text or "").strip()
    if not cleaned:
        return [0.0] * settings.EMBEDDING_DIM
    model = _get_model()
    if model is not None:
        vec = model.encode(cleaned, normalize_embeddings=True)
        return [float(x) for x in vec]
    return _hash_fallback_embedding(cleaned)


def embed_texts(texts: Iterable[str]) -> list[list[float]]:
    """Generate normalized embedding vectors for a batch of strings."""
    items = [(t or "").strip() for t in texts]
    if not items:
        return []
    model = _get_model()
    if model is not None:
        vecs = model.encode(items, normalize_embeddings=True)
        return [[float(x) for x in v] for v in vecs]
    return [_hash_fallback_embedding(t) for t in items]


def cosine_similarity(vec_a: Optional[list[float]], vec_b: Optional[list[float]]) -> float:
    """Compute cosine similarity in [0, 1] (clamped from [-1, 1] for scoring)."""
    if not vec_a or not vec_b:
        return 0.0
    a = np.asarray(vec_a, dtype=np.float32)
    b = np.asarray(vec_b, dtype=np.float32)
    denom = float(np.linalg.norm(a) * np.linalg.norm(b))
    if denom == 0.0:
        return 0.0
    raw = float(np.dot(a, b) / denom)
    return max(0.0, min(1.0, raw))


def profile_to_embedding_text(profile_data: dict) -> str:
    """Build a rich text representation of a candidate profile for semantic embedding."""
    parts = []
    if profile_data.get("experience_level"):
        parts.append(f"Experience level: {profile_data['experience_level']}")
    skills = list(profile_data.get("skills") or []) + list(profile_data.get("programming_languages") or [])
    if skills:
        parts.append("Skills: " + ", ".join(dict.fromkeys(skills)))
    if profile_data.get("interests"):
        parts.append("Interests: " + ", ".join(profile_data["interests"]))
    for proj in profile_data.get("projects") or []:
        if isinstance(proj, dict):
            parts.append(f"Project: {proj.get('name', '')} - {proj.get('description', '')}")
        else:
            parts.append(f"Project: {proj}")
    for exp in profile_data.get("experience") or []:
        if isinstance(exp, dict):
            parts.append(f"Experience: {exp.get('role', '')} at {exp.get('company', '')} - {exp.get('description', '')}")
        else:
            parts.append(f"Experience: {exp}")
    for edu in profile_data.get("education") or []:
        if isinstance(edu, dict):
            parts.append(f"Education: {edu.get('degree', '')} {edu.get('field', '')} at {edu.get('institution', '')}")
        else:
            parts.append(f"Education: {edu}")
    return "\n".join(parts) or "Software Engineering Candidate"


def job_to_embedding_text(job_data: dict) -> str:
    """Build a rich text representation of a job posting for semantic embedding."""
    skills = list(job_data.get("required_skills") or []) + list(job_data.get("preferred_skills") or [])
    return (
        f"Title: {job_data.get('title', '')}\n"
        f"Company: {job_data.get('company', '')} ({job_data.get('company_type', '')})\n"
        f"Level: {job_data.get('experience_level', '')}\n"
        f"Location: {job_data.get('location', '')} {'Remote' if job_data.get('is_remote') else ''}\n"
        f"Skills: {', '.join(skills)}\n"
        f"Description: {job_data.get('description', '')}"
    )
