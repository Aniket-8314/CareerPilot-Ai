"""Offline evaluation harness comparing Keyword Baseline, Semantic-Only, and 5-Factor Weighted Ranking."""

import math
from dataclasses import dataclass

from app.models import CandidateProfile, Job, UserMemory
from app.services.embeddings import cosine_similarity, embed_text, embed_texts
from app.services.ranking import rank_job_for_candidate
from app.services.seed_jobs import SEED_JOBS


@dataclass
class EvalCase:
    name: str
    query: str
    skills: list[str]
    experience_level: str
    remote_only: bool
    relevant_titles: set[str]


EVAL_CASES: list[EvalCase] = [
    EvalCase(
        name="Python + AI Backend Intern (Startup, Remote)",
        query="I want a remote backend internship involving Python, FastAPI, and AI at a startup.",
        skills=["Python", "FastAPI", "SQL", "PostgreSQL", "Machine Learning", "Docker"],
        experience_level="Internship",
        remote_only=True,
        relevant_titles={
            "Python Backend Intern",
            "AI Engineer Intern",
            "Python & AI Intern",
            "Backend & AI Infrastructure Intern",
            "Applied AI Intern (RAG & Search)",
        },
    ),
    EvalCase(
        name="LLMs, Agents & RAG Intern",
        query="Looking for an AI internship building LLM agents, RAG, and semantic search.",
        skills=["Python", "LLMs", "RAG", "Sentence Transformers", "pgvector", "PyTorch"],
        experience_level="Internship",
        remote_only=True,
        relevant_titles={
            "AI Research Intern (LLMs & Agents)",
            "Applied AI Intern (RAG & Search)",
            "Generative AI & NLP Intern",
            "AI Engineer Intern",
            "Python & AI Intern",
        },
    ),
    EvalCase(
        name="C++ Systems & Quant Intern",
        query="C++ low latency systems or quantitative developer internship with algorithms and ML.",
        skills=["C++", "Python", "Algorithms", "Data Structures", "PyTorch", "SQL"],
        experience_level="Internship",
        remote_only=False,
        relevant_titles={
            "C++ Systems & ML Inference Intern",
            "Quantitative Developer Intern",
            "Computer Vision Intern",
        },
    ),
    EvalCase(
        name="Full-Stack React + FastAPI Intern",
        query="Full-stack web and AI product internship using React, TypeScript, and FastAPI.",
        skills=["React", "TypeScript", "JavaScript", "FastAPI", "Python", "Tailwind CSS", "PostgreSQL"],
        experience_level="Internship",
        remote_only=True,
        relevant_titles={
            "Full-Stack AI Intern (React + FastAPI)",
            "Frontend Engineering Intern (React)",
            "Python Backend Intern",
        },
    ),
    EvalCase(
        name="Data Science & Analytics Intern",
        query="Data science or data engineering internship with Python, SQL, and Pandas.",
        skills=["Python", "SQL", "Pandas", "Scikit-learn", "PostgreSQL", "Machine Learning"],
        experience_level="Internship",
        remote_only=False,
        relevant_titles={
            "Data Science & Analytics Intern",
            "Data Engineering Intern",
            "Machine Learning Engineer Intern",
        },
    ),
    EvalCase(
        name="Entry-Level / New Grad Backend & ML",
        query="Full-time new grad or entry-level Python backend or machine learning engineer role.",
        skills=["Python", "FastAPI", "PostgreSQL", "Docker", "Machine Learning", "PyTorch"],
        experience_level="Entry-Level",
        remote_only=False,
        relevant_titles={
            "Junior Python Backend Engineer",
            "Entry-Level Machine Learning Engineer",
            "Software Engineer (New Grad) - Backend",
        },
    ),
]


def _build_seed_job_objects() -> list[Job]:
    texts = [
        f"{j['title']} at {j['company']} ({j['company_type']}). "
        f"Location: {j['location']}. Level: {j['experience_level']}. "
        f"Skills: {', '.join(j['required_skills'] + j['preferred_skills'])}. "
        f"{j['description']}"
        for j in SEED_JOBS
    ]
    vecs = embed_texts(texts)
    jobs: list[Job] = []
    for idx, (raw, vec) in enumerate(zip(SEED_JOBS, vecs), start=1):
        data = dict(raw)
        min_edu = data.pop("education_requirement", "Bachelor's")
        data.pop("salary_currency", None)
        jobs.append(Job(id=idx, min_education=min_edu, embedding=vec, **data))
    return jobs


def _keyword_score(query: str, job: Job) -> float:
    q_tokens = {t.strip(".,!?()").lower() for t in query.split() if len(t.strip(".,!?()")) > 1}
    doc_text = f"{job.title} {job.description} {' '.join(job.required_skills)} {' '.join(job.preferred_skills)}".lower()
    if not q_tokens:
        return 0.0
    hits = sum(1 for tok in q_tokens if tok in doc_text)
    return hits / len(q_tokens)


def _compute_metrics(ranked_titles: list[str], relevant: set[str], k: int = 5) -> dict[str, float]:
    top_k = ranked_titles[:k]
    hits = [1 if t in relevant else 0 for t in top_k]
    precision = sum(hits) / k
    recall = sum(hits) / len(relevant) if relevant else 0.0

    mrr = 0.0
    for i, h in enumerate(hits, start=1):
        if h:
            mrr = 1.0 / i
            break

    dcg = sum(h / math.log2(i + 1) for i, h in enumerate(hits, start=1))
    ideal_hits = [1] * min(k, len(relevant))
    idcg = sum(h / math.log2(i + 1) for i, h in enumerate(ideal_hits, start=1))
    ndcg = dcg / idcg if idcg > 0 else 0.0

    return {"P@5": precision, "R@5": recall, "MRR": mrr, "NDCG@5": ndcg}


def run_evaluation() -> dict[str, dict[str, float]]:
    """Run all 3 strategies across EVAL_CASES and return averaged metrics."""
    jobs = _build_seed_job_objects()
    totals: dict[str, dict[str, float]] = {
        "keyword_baseline": {"P@5": 0.0, "R@5": 0.0, "MRR": 0.0, "NDCG@5": 0.0},
        "semantic_only": {"P@5": 0.0, "R@5": 0.0, "MRR": 0.0, "NDCG@5": 0.0},
        "careerpilot_5factor": {"P@5": 0.0, "R@5": 0.0, "MRR": 0.0, "NDCG@5": 0.0},
    }

    for case in EVAL_CASES:
        q_emb = embed_text(case.query)
        profile = CandidateProfile(
            user_id=1,
            name="Eval Candidate",
            skills=case.skills,
            programming_languages=[s for s in case.skills if s in {"Python", "C++", "SQL", "JavaScript", "TypeScript"}],
            education=[{"degree": "Bachelor's", "institution": "IIT"}],
            experience_level=case.experience_level,
            embedding=embed_text(f"{case.experience_level} {' '.join(case.skills)}"),
        )
        memory = UserMemory(user_id=1, remote_only=case.remote_only)

        kw_ranked = sorted(jobs, key=lambda j: _keyword_score(case.query, j), reverse=True)
        sem_ranked = sorted(jobs, key=lambda j: cosine_similarity(q_emb, j.embedding), reverse=True)
        cp_ranked = sorted(
            [rank_job_for_candidate(j, profile, memory, query_embedding=q_emb) for j in jobs],
            key=lambda r: r.match_score,
            reverse=True,
        )

        m_kw = _compute_metrics([j.title for j in kw_ranked], case.relevant_titles)
        m_sem = _compute_metrics([j.title for j in sem_ranked], case.relevant_titles)
        m_cp = _compute_metrics([r.job.title for r in cp_ranked], case.relevant_titles)

        for key, metrics in [
            ("keyword_baseline", m_kw),
            ("semantic_only", m_sem),
            ("careerpilot_5factor", m_cp),
        ]:
            for metric_name, val in metrics.items():
                totals[key][metric_name] += val / len(EVAL_CASES)

    return {
        strategy: {m: round(v, 4) for m, v in scores.items()}
        for strategy, scores in totals.items()
    }


if __name__ == "__main__":
    results = run_evaluation()
    print(f"\nCareerPilot AI — Retrieval & Ranking Evaluation ({len(EVAL_CASES)} benchmark cases, {len(SEED_JOBS)} jobs)\n")
    print(f"{'Strategy':<24} {'P@5':>8} {'R@5':>8} {'MRR':>8} {'NDCG@5':>8}")
    print("-" * 60)
    for name, m in results.items():
        print(f"{name:<24} {m['P@5']:>8.3f} {m['R@5']:>8.3f} {m['MRR']:>8.3f} {m['NDCG@5']:>8.3f}")
    print()
