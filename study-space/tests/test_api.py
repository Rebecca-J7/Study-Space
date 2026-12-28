import sys

import pytest
from fastapi import HTTPException

from api import main
from api.main import FollowupRequest, _import_engine


def test_import_engine_does_not_require_optional_agent(monkeypatch):
    monkeypatch.setitem(sys.modules, "agent", None)

    process_quiz_input, get_recommendations = _import_engine()

    assert callable(process_quiz_input)
    assert callable(get_recommendations)


def test_followup_questions_are_limited_per_session(monkeypatch):
    session_id = "followup-limit-test"
    monkeypatch.setitem(
        main.QUIZ_SESSIONS,
        session_id,
        {
            "result": {
                "status": "success",
                "dominant": "Visual",
                "scores": {"visual": 40, "auditory": 30, "reading": 20, "kinesthetic": 10},
            },
            "followup_questions": 0,
        },
    )
    monkeypatch.setattr(
        "src.engine.engine.answer_followup",
        lambda question, dominant, scores: "Try a short practice session.",
    )

    for remaining in (2, 1, 0):
        response = main.quiz_followup(
            FollowupRequest(session_id=session_id, question="How should I review?")
        )
        assert response["followups_remaining"] == remaining

    with pytest.raises(HTTPException) as error:
        main.quiz_followup(
            FollowupRequest(session_id=session_id, question="One more question?")
        )

    assert error.value.status_code == 429


def test_followup_requires_a_scored_result(monkeypatch):
    session_id = "followup-before-result-test"
    monkeypatch.setitem(
        main.QUIZ_SESSIONS,
        session_id,
        {"result": None, "followup_questions": 0},
    )

    with pytest.raises(HTTPException) as error:
        main.quiz_followup(
            FollowupRequest(session_id=session_id, question="How should I study?")
        )

    assert error.value.status_code == 404


def test_only_one_low_confidence_clarification_is_allowed(monkeypatch):
    session_id = "clarification-limit-test"
    monkeypatch.setitem(
        main.QUIZ_SESSIONS,
        session_id,
        {
            "answers": ["I like videos."],
            "question_index": len(main.QUIZ_QUESTIONS),
            "clarification_attempts": 0,
            "complete": False,
            "result": {"status": "low_confidence", "confidence": 45},
        },
    )
    monkeypatch.setattr(
        main,
        "_import_engine",
        lambda: (
            lambda sid, answer: {"status": "low_confidence", "confidence": 45},
            None,
        ),
    )

    response = main.quiz_elaborate(
        main.AnswerRequest(session_id=session_id, answer="I like examples.")
    )

    assert response["clarification_available"] is False
    with pytest.raises(HTTPException) as error:
        main.quiz_elaborate(
            main.AnswerRequest(session_id=session_id, answer="I like diagrams.")
        )

    assert error.value.status_code == 409
