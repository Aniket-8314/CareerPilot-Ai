"""Tests for the offline retrieval & ranking evaluation harness."""

from eval_ranking import run_evaluation


def test_careerpilot_ranker_outperforms_keyword_baseline():
    results = run_evaluation()
    kw = results["keyword_baseline"]
    cp = results["careerpilot_5factor"]

    assert cp["NDCG@5"] > kw["NDCG@5"]
    assert cp["P@5"] >= kw["P@5"]
    assert cp["MRR"] >= kw["MRR"]
