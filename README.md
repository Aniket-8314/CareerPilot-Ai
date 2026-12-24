<div align="center">

# CareerPilot AI — Autonomous AI Career Agent

**Understand resumes · Search jobs semantically with `pgvector` · Rank with 5 explainable factors · Converse with a tool-calling agent**

[![CI](https://github.com/Aniket-8314/CareerPilot-Ai/actions/workflows/ci.yml/badge.svg)](https://github.com/Aniket-8314/CareerPilot-Ai/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
![Python](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18%20%2B%20TypeScript-61DAFB?logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16%20%2B%20pgvector-4169E1?logo=postgresql&logoColor=white)

**[Live Demo](https://careerpilot-frontend-c0qj.onrender.com)** · **[Clone & Run](#-clone--run-it-yourself)** · **[Architecture](#-system-architecture)** · **[Evaluation Benchmarks](#-retrieval--ranking-evaluation)** · **[API Reference](#-api-reference)**

</div>

---

## Why CareerPilot AI?

Traditional job boards rely on brittle keyword matching and stateless filters. **CareerPilot AI** is a full-stack autonomous career agent engineered to mirror production AI recruiting & job-matching systems:

- **Structured Resume Understanding:** Parses PDF, DOCX, and plain-text resumes into validated JSON (`skills`, `programming_languages`, `projects`, `education`, `experience`, `interests`, `experience_level`) via Gemini/OpenAI structured outputs and embeds candidate profiles into 384-dimensional vectors.
- **Vector Retrieval (`pgvector`) + Explainable Ranking:** Encodes natural-language queries with `all-MiniLM-L6-v2`, retrieves nearest jobs via PostgreSQL `pgvector` cosine distance (`<=>`), and ranks them across **5 weighted dimensions** with transparent skill-gap breakdowns.
- **Tool-Calling Agent with Persistent Memory:** Multi-turn conversational agent that invokes structured tools, remembers user constraints (`remote_only`, preferred roles, locations, salary expectations) and job feedback in PostgreSQL, and drafts tailored cover letters & interview prep.
- **Modern Bento-Grid UI (Light & Dark Mode):** Built with React, TypeScript, Tailwind CSS, `Plus Jakarta Sans`, and `JetBrains Mono`, featuring real-time ranking weight sliders and persistent theme switching.
- **Zero-Friction Fallbacks & CI:** Dialect-aware `EmbeddingType` (`Vector(384)` on PostgreSQL, JSON text on SQLite) and deterministic local fallbacks allow the entire suite and local dev mode to run cleanly even without external API keys or GPU hardware.

---

## System Architecture

```mermaid
flowchart LR
    U[Candidate / Browser] --> FE[React + TypeScript + Tailwind<br/>Bento UI · Light/Dark]
    FE -->|/api/* + JWT| API[FastAPI Backend]
    API --> RP[Resume Parser<br/>PDF / DOCX / Text]
    API --> JS[Semantic Search<br/>all-MiniLM-L6-v2]
    API --> RK[5-Factor Weighted Ranker]
    API --> AG[Tool-Calling AI Agent]
    AG --> JS
    AG --> RK
    RP --> DB[(PostgreSQL 16 + pgvector<br/>Neon / Docker)]
    JS --> DB
    AG --> DB
    RP -.-> LLM[Gemini 3.5 Flash Lite / OpenAI<br/>+ Local Fallback]
    AG -.-> LLM
```

---

## Core Capabilities

### 1. Intelligent Resume Parsing (`POST /api/profile/upload-resume`, `POST /api/profile/parse-text`)
- Extracts text from `.pdf` (`pypdf`), `.docx` (`python-docx`), or raw text.
- Normalizes candidate data into strict Pydantic schemas and generates a 384-dim semantic profile vector stored in `candidate_profiles`.

### 2. Semantic Job Search (`POST /api/jobs/search`)
- Supports natural-language queries (e.g., *"I want a backend internship involving Python and AI, preferably at a startup"*).
- Queries `jobs.embedding` in PostgreSQL using the `pgvector` cosine distance operator (`<=>`) combined with optional metadata filters (`remote_only`, `experience_level`, `location`, `company_type`).

### 3. 5-Factor Weighted Recommendation Engine ([`ranking.py`](backend/app/services/ranking.py))

| Parameter | Default Weight | Scoring Logic |
| :--- | :---: | :--- |
| **Skill Match** | **35%** | Required (75%) & preferred (25%) overlap with synonym normalization (e.g., `ML` ↔ `Machine Learning`, `Postgres` ↔ `PostgreSQL`) |
| **Semantic Similarity** | **30%** | Blended cosine similarity across query/profile and job embeddings |
| **Experience Match** | **15%** | Distance-decay alignment (`Internship` → `Entry-Level` → `Mid-Level` → `Senior`) |
| **Location Preference** | **10%** | Remote-only constraint enforcement and preferred city matching |
| **Education Eligibility** | **10%** | Degree hierarchy check against `min_education` with project compensation notes |

Users can inspect every factor in a visual breakdown modal and tune the weights live via UI sliders.

### 4. Multi-Turn Tool-Calling Agent ([`agent.py`](backend/app/services/agent.py))
Exposes 5 structured tools:
1. `get_candidate_profile` — Fetches parsed skills, education, and saved preferences.
2. `search_and_rank_jobs` — Executes `pgvector` retrieval + 5-factor ranking.
3. `update_user_preferences` — Persists constraints (e.g., *"Only show remote internships"*) into PostgreSQL `user_memories`.
4. `explain_job_fit` — Breaks down matching skills, missing/growth skills, and eligibility for a specific job.
5. `prepare_application` — Generates tailored positioning, resume bullet suggestions, interview topics, and a draft cover letter.

---

## Retrieval & Ranking Evaluation

Includes an offline IR evaluation harness ([`backend/eval_ranking.py`](backend/eval_ranking.py)) comparing pure keyword overlap, pure semantic similarity, and the 5-factor weighted ranker across 6 benchmark candidate/query scenarios and 24 seeded job postings:

| Strategy | P@5 | R@5 | MRR | NDCG@5 |
| :--- | :---: | :---: | :---: | :---: |
| `keyword_baseline` | 0.533 | 0.733 | 1.000 | 0.811 |
| `semantic_only` | 0.633 | 0.900 | 1.000 | 0.887 |
| `careerpilot_5factor` | 0.633 | 0.878 | 1.000 | 0.875 |

*(Measured with `CAREERPILOT_FAKE_EMBEDDINGS=1`; run `python eval_ranking.py` in `backend/` to evaluate with live `all-MiniLM-L6-v2` embeddings.)*

---

## Clone & Run It Yourself

Anyone can clone and run CareerPilot AI locally in under 2 minutes using **any** of the three setups below.

### Option A: One-Command Full Stack (Docker Compose — Recommended)
Includes **PostgreSQL 16 + `pgvector`**, **FastAPI + Sentence Transformers**, and **React + Nginx**.

```bash
git clone https://github.com/Aniket-8314/CareerPilot-Ai.git
cd CareerPilot-Ai
cp .env.example .env
# Optional: add GEMINI_API_KEY or OPENAI_API_KEY in .env (works out of the box without one!)
docker compose up -d --build
```

Open:
- **Frontend:** http://localhost:5173
- **Backend Swagger Docs:** http://localhost:8000/docs
- **Health Check:** http://localhost:8000/api/health

> **First-run note:** The backend downloads `all-MiniLM-L6-v2` (~90 MB) once at startup to embed the initial job catalog; subsequent restarts are instant.

---

### Option B: Local Dev with Zero External Dependencies (SQLite + Local Mode)
Great for quick exploration without Docker or PostgreSQL.

**1. Start the Backend**
```bash
git clone https://github.com/Aniket-8314/CareerPilot-Ai.git
cd CareerPilot-Ai/backend

python -m venv .venv
# Windows (PowerShell): .\.venv\Scripts\Activate.ps1
# macOS / Linux:        source .venv/bin/activate

pip install -r requirements.txt
```

Windows PowerShell:
```powershell
$env:DATABASE_URL="sqlite:///./careerpilot_local.db"
$env:LLM_PROVIDER="local"
uvicorn app.main:app --reload --port 8000
```
macOS / Linux:
```bash
DATABASE_URL="sqlite:///./careerpilot_local.db" LLM_PROVIDER="local" uvicorn app.main:app --reload --port 8000
```

**2. Start the Frontend** (in a second terminal)
```bash
cd CareerPilot-Ai/frontend
npm install
npm run dev
```
Vite runs at **http://localhost:5173** and automatically proxies `/api/*` to **http://localhost:8000**.

---

### Option C: Local Backend + Serverless Neon PostgreSQL (`pgvector`)
Want real `pgvector` without running Docker locally?
1. Create a free database at [neon.tech](https://neon.tech) (or run `neon init && neon deploy` using [`neon.ts`](neon.ts)).
2. Put your Neon connection string in `.env` as `DATABASE_URL=...` (and `DATABASE_URL_UNPOOLED=...` for DDL).
3. Run `uvicorn app.main:app --reload --port 8000` and `npm run dev`.

---

## Environment Variables

| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `DATABASE_URL` | Yes | `postgresql+psycopg2://...` | PostgreSQL (+ `pgvector`) or SQLite URL |
| `DATABASE_URL_UNPOOLED` | No | `""` | Direct Neon URL used for DDL (`CREATE EXTENSION vector`) |
| `JWT_SECRET_KEY` | Yes | dev secret | Secret used to sign JWT access tokens |
| `LLM_PROVIDER` | No | `gemini` | `gemini`, `openai`, or `local` |
| `GEMINI_API_KEY` | No | `""` | Google Gemini API key (falls back to `local` if empty) |
| `GEMINI_MODEL` | No | `gemini-3.5-flash-lite` | Gemini model name |
| `OPENAI_API_KEY` | No | `""` | OpenAI API key |
| `EMBEDDING_MODEL` | No | `all-MiniLM-L6-v2` | Sentence Transformers model |
| `VITE_API_URL` | No | `""` | Backend base URL for production frontend builds |

---

## Testing & Verification

```bash
# Backend unit, ranking-eval, and E2E API tests
cd backend
pytest -v

# Retrieval & ranking benchmark
python eval_ranking.py

# Frontend TypeScript check + production build
cd ../frontend
npm run build
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons |
| **Backend** | FastAPI, SQLAlchemy 2.0, Pydantic v2, Uvicorn |
| **Database & Vectors** | PostgreSQL 16 + `pgvector` (Neon / Docker), SQLite (CI/test) |
| **AI & Embeddings** | Sentence Transformers (`all-MiniLM-L6-v2`), Gemini API, OpenAI API |
| **Auth & Security** | JWT (`python-jose`), `bcrypt` (`passlib`), CORS |
| **CI/CD & Hosting** | GitHub Actions, Docker Compose, Render (`render.yaml`), Vercel (`vercel.json`) |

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
CareerPilot-Ai/
├── .github/workflows/ci.yml    # Automated backend pytest + frontend build CI
├── docker-compose.yml          # PostgreSQL (pgvector) + FastAPI + React/Nginx
├── render.yaml                 # Render Blueprint (backend + static frontend + DB)
├── neon.ts                     # Neon branch/project configuration
├── .env.example                # Environment variable template
├── backend/
│   ├── Dockerfile
│   ├── init.sql                # Enables pgvector extension
│   ├── requirements.txt
│   ├── eval_ranking.py         # Offline IR benchmark (P@5, R@5, MRR, NDCG@5)
│   ├── app/
│   │   ├── main.py             # FastAPI app, CORS, lifespan seeding
│   │   ├── config.py           # Pydantic settings
│   │   ├── database.py         # SQLAlchemy engine & unpooled DDL init
│   │   ├── models.py           # ORM models + pgvector EmbeddingType
│   │   ├── schemas.py          # Request/response Pydantic schemas
│   │   ├── auth.py             # JWT & bcrypt helpers
│   │   ├── routers/            # auth, profile, jobs, agent, memory
│   │   └── services/           # embeddings, llm_client, resume_parser, ranking, job_search, agent, seed_jobs
│   └── tests/                  # pytest unit, eval & E2E integration tests
└── frontend/
    ├── Dockerfile
    ├── nginx.conf
    ├── vercel.json
    └── src/
        ├── api/client.ts       # Typed API client
        ├── context/            # AuthContext, ThemeContext (Light/Dark)
        ├── components/         # Layout, JobCard, MatchBreakdownModal, ApplicationPrepModal
        └── pages/              # AuthPage, ChatPage, JobsPage, ResumePage, MemoryPage
```

---

## License

MIT License — see [LICENSE](LICENSE) for details.
