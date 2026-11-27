from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.database import SessionLocal, init_db
from app.routers import agent, auth, jobs, memory, profile
from app.services.llm_client import active_llm_provider
from app.services.seed_jobs import ensure_seed_jobs

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    db = SessionLocal()
    try:
        ensure_seed_jobs(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    description="Autonomous AI Career Agent with Resume Understanding, Semantic Job Search (pgvector), Weighted Recommendations, Conversational Tool Calling, and Persistent Memory.",
    version="1.0.0",
    lifespan=lifespan,
)

origins = [o.strip() for o in settings.CORS_ORIGINS.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(profile.router)
app.include_router(jobs.router)
app.include_router(agent.router)
app.include_router(memory.router)


@app.get("/api/health")
@app.get("/api/health")
@app.get("/health")
def health():
    return {
        "status": "ok",
        "app": settings.APP_NAME,
        "llm_provider": active_llm_provider(),
        "embedding_model": settings.EMBEDDING_MODEL,
    }
