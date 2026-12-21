# CareerPilot AI — Autonomous AI Career Agent

[![CI](https://github.com/Aniket-8314/CareerPilot-Ai/actions/workflows/ci.yml/badge.svg)](https://github.com/Aniket-8314/CareerPilot-Ai/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

An autonomous full-stack AI career assistant that understands a candidate's resume, performs semantic job search with **Sentence Transformers + PostgreSQL `pgvector`**, ranks opportunities using a **5-factor weighted scoring engine**, and guides candidates through **tool-calling conversations** with **persistent memory** and **application preparation**.

**Live Demo:** https://careerpilot-frontend-c0qj.onrender.com

---

## Architecture

```mermaid
flowchart LR
    U[Candidate / Browser] --> FE[React + TypeScript + Tailwind]
    FE -->|/api/*| API[FastAPI Backend + JWT Auth]
    API --> RP[Resume Parser<br/>PDF / DOCX / Text]
    API --> JS[Semantic Job Search<br/>Sentence Transformers]
    API --> RK[5-Factor Ranking Engine]
    API --> AG[Conversational AI Agent<br/>Tool Calling + Structured Output]
    AG --> JS
    AG --> RK
    RP --> DB[(PostgreSQL 16 + pgvector)]
    JS --> DB
    AG --> DB
    RP -.-> LLM[Gemini / OpenAI / Local Fallback]
    AG -.-> LLM
```

---

## Core Features

### 1. Intelligent Resume Understanding
- Upload **PDF**, **DOCX**, or **TXT** resumes—or paste raw resume text—via `POST /api/profile/upload-resume` and `POST /api/profile/parse-text`.
- Extracts structured candidate JSON (`name`, `skills`, `programming_languages`, `projects`, `education`, `experience`, `achievements`, `interests`, `experience_level`, `summary`) using Gemini/OpenAI structured output (with a deterministic local fallback when no API key is configured).
- Generates a 384-dimensional semantic embedding of the candidate profile for vector matching.

### 2. Semantic Job Search (`pgvector` + Sentence Transformers)
- Understands natural-language queries such as *"I want a backend internship involving Python and AI, preferably at a startup."*
- Encodes queries and job descriptions using `all-MiniLM-L6-v2` (384-dim vectors) and retrieves candidates via PostgreSQL `pgvector` cosine distance (`<=>`).
- Automatically seeds a diverse catalog of tech, AI/ML, backend, data, and internship postings on first startup ([`seed_jobs.py`](backend/app/services/seed_jobs.py)).

### 3. Intelligent 5-Factor Job Recommendation
Ranks retrieved jobs with configurable weights ([`ranking.py`](backend/app/services/ranking.py)):

| Factor | Default Weight | What It Evaluates |
| :--- | :---: | :--- |
| **Skill Match** | **35%** | Required (75%) & preferred (25%) skill overlap with synonym normalization |
| **Semantic Similarity** | **30%** | Cosine similarity between query/profile and job embeddings |
| **Experience Match** | **15%** | Alignment between candidate level and role level (`Internship` → `Senior`) |
| **Location Preference** | **10%** | Remote-only constraint and preferred cities |
| **Education Eligibility** | **10%** | Candidate degree level vs. minimum education requirement |

Each recommendation includes an overall match percentage, per-factor breakdown, matching skills, missing/growth skills, and eligibility notes.

### 4. Conversational AI Agent with Tool Calling
Multi-turn agent ([`agent.py`](backend/app/services/agent.py)) with persistent conversation history and structured tool execution:
- `get_candidate_profile` — Loads parsed skills, education, and saved preferences.
- `search_and_rank_jobs` — Executes semantic search + weighted ranking with constraints.
- `update_user_preferences` — Persists constraints (e.g., *"Only show remote internships"*) to PostgreSQL.
- `explain_job_fit` — Explains matching skills, missing skills, and eligibility for any recommended role.
- `prepare_application` — Generates a tailored summary, cover letter, resume bullet suggestions, and interview topics.

### 5. Persistent Memory & Application Prep
- Stores user profiles, preferred roles, location/remote preferences, salary expectations, viewed/saved/applied/liked job history, and full chat threads in PostgreSQL.
- Interactive UI lets you inspect match breakdowns, adjust ranking weight sliders in real time, and generate tailored cover letters.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons |
| **Backend** | FastAPI, SQLAlchemy 2.0, Pydantic v2, Uvicorn |
| **Database & Vector Search** | PostgreSQL 16 + `pgvector` |
| **Embeddings** | Sentence Transformers (`all-MiniLM-L6-v2`, 384-dim) |
| **LLM Integration** | Google Gemini API (`google-genai`), OpenAI API, + local fallback |
| **Auth** | JWT (`python-jose`) + `bcrypt` (`passlib`) |
| **Containers & Deploy** | Docker, Docker Compose, Nginx, Render (`render.yaml`), Vercel (`frontend/vercel.json`) |

---

## Quick Start (Docker Compose)

1. **Create your environment file:**
   ```bash
   cp .env.example .env
   ```
   *(Optional)* Add `GEMINI_API_KEY` or `OPENAI_API_KEY` in `.env`. Without an API key, CareerPilot AI automatically uses its built-in deterministic fallback so all workflows still work out of the box.

2. **Build and start the stack:**
   ```bash
   docker compose up -d --build
   ```

3. **Open the application:**
   - **Frontend:** http://localhost:5173
   - **Backend API & Swagger Docs:** http://localhost:8000/docs
   - **Health Check:** http://localhost:8000/api/health

> **Note:** On the very first startup, the backend downloads `all-MiniLM-L6-v2` (~90 MB) to embed the seed jobs. Subsequent restarts are instant.

---

## Local Development (Without Docker)

### Backend
```bash
cd backend
python -m venv .venv

# Windows (PowerShell)
.\.venv\Scripts\Activate.ps1
# macOS / Linux
# source .venv/bin/activate

pip install -r requirements.txt
```

Run against PostgreSQL (configured in `.env`) or a quick local SQLite database:
```powershell
$env:DATABASE_URL="sqlite:///./careerpilot_local.db"
$env:LLM_PROVIDER="local"
uvicorn app.main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```
The Vite dev server runs on **http://localhost:5173** and proxies `/api/*` to **http://localhost:8000**.

### Running Tests & Ranking Evaluation
```bash
cd backend
pytest -v
python eval_ranking.py
```
Tests cover the 5-factor weighted ranking engine, resume parsing, and end-to-end API flows (auth, resume parsing, semantic search, multi-turn agent chat, memory persistence, and application prep).

### Offline Retrieval & Ranking Benchmark (`eval_ranking.py`)

Evaluated across 6 benchmark queries and 24 job postings using deterministic fallback embeddings (`CAREERPILOT_FAKE_EMBEDDINGS=1`):

| Strategy | P@5 | R@5 | MRR | NDCG@5 |
| :--- | :---: | :---: | :---: | :---: |
| `keyword_baseline` | 0.533 | 0.733 | 1.000 | 0.811 |
| `semantic_only` | 0.633 | 0.900 | 1.000 | 0.887 |
| `careerpilot_5factor` | 0.633 | 0.878 | 1.000 | 0.875 |

Under the fallback benchmark, `careerpilot_5factor` improves over `keyword_baseline` by **+0.100 P@5**, **+0.145 R@5**, and **+0.064 NDCG@5**. Run `python eval_ranking.py` without `CAREERPILOT_FAKE_EMBEDDINGS` to evaluate with live `all-MiniLM-L6-v2` embeddings.

---

## API Reference

| Group | Method & Path | Description |
| :--- | :--- | :--- |
| **Health** | `GET /api/health` | Service status, active LLM provider, embedding model |
| **Auth** | `POST /api/auth/register` | Register user and initialize persistent memory |
| **Auth** | `POST /api/auth/login` | Authenticate and receive JWT bearer token |
| **Auth** | `GET /api/auth/me` | Get current authenticated user |
| **Profile** | `GET /api/profile` | Fetch structured candidate profile |
| **Profile** | `PUT /api/profile` | Update candidate profile |
| **Profile** | `POST /api/profile/upload-resume` | Upload PDF/DOCX/TXT resume and parse to JSON |
| **Profile** | `POST /api/profile/parse-text` | Parse pasted resume text into structured JSON |
| **Jobs** | `POST /api/jobs/search` | Semantic search + 5-factor weighted ranking |
| **Jobs** | `GET /api/jobs/{job_id}/explain` | Detailed score breakdown & skill gap analysis |
| **Jobs** | `POST /api/jobs/{job_id}/interact` | Record viewed, saved, applied, or liked/disliked feedback |
| **Jobs** | `POST /api/jobs/{job_id}/prepare` | Generate tailored cover letter, resume bullets & interview topics |
| **Agent** | `POST /api/agent/chat` | Send a message to the tool-calling AI career agent |
| **Agent** | `GET /api/agent/conversations` | List saved conversation threads |
| **Agent** | `GET /api/agent/conversations/{id}` | Retrieve full conversation history |
| **Agent** | `DELETE /api/agent/conversations/{id}` | Delete a conversation thread |
| **Memory** | `GET /api/memory` | Get persistent preferences & constraints |
| **Memory** | `PUT /api/memory` | Update preferred roles, locations, remote flag, salary expectation |
| **Memory** | `GET /api/memory/interactions` | List viewed, saved, and rated job history |

---

## Project Structure

```text
career_ai/
├── docker-compose.yml          # PostgreSQL (pgvector) + FastAPI + React/Nginx
├── render.yaml                 # Render deployment blueprint
├── .env.example                # Environment variable template
├── backend/
│   ├── Dockerfile
│   ├── init.sql                # Enables pgvector extension
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py             # FastAPI app, CORS, lifespan seeding
│   │   ├── config.py           # Pydantic settings
│   │   ├── database.py         # SQLAlchemy engine & session
│   │   ├── models.py           # ORM models + pgvector EmbeddingType
│   │   ├── schemas.py          # Request/response Pydantic schemas
│   │   ├── auth.py             # JWT & bcrypt helpers
│   │   ├── routers/            # auth, profile, jobs, agent, memory
│   │   └── services/           # embeddings, llm_client, resume_parser, ranking, job_search, agent, seed_jobs
│   └── tests/                  # pytest unit & E2E integration tests
└── frontend/
    ├── Dockerfile
    ├── nginx.conf
    ├── vercel.json
    └── src/
        ├── api/client.ts       # Typed API client
        ├── context/AuthContext.tsx
        ├── components/         # Layout, JobCard, MatchBreakdownModal, ApplicationPrepModal
        └── pages/              # AuthPage, ChatPage, JobsPage, ResumePage, MemoryPage
```
