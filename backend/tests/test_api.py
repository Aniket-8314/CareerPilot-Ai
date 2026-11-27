"""End-to-end API integration tests for CareerPilot AI."""


def test_end_to_end_careerpilot_flow(client):
    # 1. Health check
    h = client.get("/api/health")
    assert h.status_code == 200
    assert h.json()["status"] == "ok"

    # 2. Register & JWT auth
    reg = client.post(
        "/api/auth/register",
        json={"email": "aniket@test.dev", "full_name": "Aniket", "password": "password123"},
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 3. Parse resume text
    resume_resp = client.post(
        "/api/profile/parse-text",
        headers=headers,
        json={
            "resume_text": (
                "Aniket\nB.Tech Computer Science\n"
                "Skills: Python, C++, Machine Learning, FastAPI, SQL, PostgreSQL, Docker\n"
                "Projects:\nAI Search: Built semantic search with Sentence Transformers and pgvector"
            )
        },
    )
    assert resume_resp.status_code == 200
    profile = resume_resp.json()
    assert "Python" in profile["skills"]
    assert "FastAPI" in profile["skills"]

    # 4. Semantic job search & ranking
    search_resp = client.post(
        "/api/jobs/search",
        headers=headers,
        json={"query": "I want a backend internship involving Python and AI at a startup", "limit": 5},
    )
    assert search_resp.status_code == 200
    ranked_jobs = search_resp.json()
    assert len(ranked_jobs) == 5
    scores = [item["match_score"] for item in ranked_jobs]
    assert scores == sorted(scores, reverse=True)

    top_job_id = ranked_jobs[0]["job"]["id"]

    # 5. Conversational AI Agent multi-turn flow
    turn1 = client.post(
        "/api/agent/chat",
        headers=headers,
        json={"message": "Find me AI internships suitable for my profile."},
    )
    assert turn1.status_code == 200
    d1 = turn1.json()
    convo_id = d1["conversation_id"]
    assert len(d1["recommended_jobs"]) > 0
    assert any(tc["tool_name"] == "search_and_rank_jobs" for tc in d1["tool_calls"])

    # Turn 2: constrain to remote internships (updates persistent memory)
    turn2 = client.post(
        "/api/agent/chat",
        headers=headers,
        json={"conversation_id": convo_id, "message": "Only show remote internships."},
    )
    assert turn2.status_code == 200
    d2 = turn2.json()
    assert all(r["job"]["is_remote"] for r in d2["recommended_jobs"])
    assert any(tc["tool_name"] == "update_user_preferences" for tc in d2["tool_calls"])

    # Verify persistent memory reflects remote_only=True
    mem_resp = client.get("/api/memory", headers=headers)
    assert mem_resp.status_code == 200
    assert mem_resp.json()["remote_only"] is True

    # Turn 3: ask why job is suitable
    turn3 = client.post(
        "/api/agent/chat",
        headers=headers,
        json={"conversation_id": convo_id, "message": "Why is this job suitable for me?"},
    )
    assert turn3.status_code == 200
    d3 = turn3.json()
    assert any(tc["tool_name"] == "explain_job_fit" for tc in d3["tool_calls"])
    assert "Matching Skills" in d3["assistant_message"]["content"]

    # 6. Prepare application & record interaction
    prep_resp = client.post(f"/api/jobs/{top_job_id}/prepare", headers=headers)
    assert prep_resp.status_code == 200
    assert "cover_letter" in prep_resp.json()

    fb_resp = client.post(
        f"/api/jobs/{top_job_id}/interact",
        headers=headers,
        json={"saved": True, "feedback": "liked", "feedback_reason": "Great Python AI startup role"},
    )
    assert fb_resp.status_code == 200
    assert fb_resp.json()["saved"] is True
    assert fb_resp.json()["feedback"] == "liked"
