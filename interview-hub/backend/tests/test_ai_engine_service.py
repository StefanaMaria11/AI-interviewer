from unittest.mock import Mock
from uuid import uuid4

import httpx
import pytest

from app.services.ai_engine_service import generate_ai_interview_summary, generate_ai_interview_feedback, AIEngineUnavailableError, AIEngineConflictError, AIEngineInvalidFeedbackError

EXPECTED_FEEDBACK = {
    "strengths": [
        {
            "observation": "Python experience",
            "evidence": "I developed a FastAPI application.",
            "suggestion": None,
        },
    ],
    "improvements": [],
    "overall_feedback": "The candidate described backend experience.",
}

@pytest.fixture(autouse=True)
def configure_ai_engine(monkeypatch):
    monkeypatch.setenv(
        "AI_ENGINE_URL",
        "http://127.0.0.1:8000",
    )

    monkeypatch.setenv(
        "AI_ENGINE_INTERNAL_KEY",
        "test-internal-secret",
    )

def test_generate_ai_interview_summary(monkeypatch):
    interview_id = uuid4()

    expected_summary = "The candidate demonstrated Python experience."

    response = Mock()
    response.json.return_value = {
        "summary": expected_summary,
    }

    post = Mock(return_value=response)

    monkeypatch.setattr(httpx, "post", post)

    result = generate_ai_interview_summary(interview_id)

    assert result == {
        "summary": expected_summary,
    }

    post.assert_called_once()

    args, kwargs = post.call_args

    assert args[0] == (
        "http://127.0.0.1:8000/internal/interviews/"
        f"{interview_id}/summary"
    )

    assert kwargs["headers"] == {
        "X-Internal-API-Key": "test-internal-secret",
    }


@pytest.mark.parametrize(
    "payload",
    [
        None,
        [],
        {},
        {"summary": None},
        {"summary": 123},
        {"summary": ""},
        {"summary": "   "},
    ],
)
def test_reject_invalid_summary_response(
    monkeypatch,
    payload,
):
    response = Mock()
    response.json.return_value = payload

    monkeypatch.setattr(
        httpx,
        "post",
        Mock(return_value=response),
    )

    with pytest.raises(AIEngineUnavailableError):
        generate_ai_interview_summary(uuid4())

def test_summary_handles_connection_failure(monkeypatch):
    monkeypatch.setattr(
        httpx,
        "post",
        Mock(
            side_effect=httpx.ConnectError(
                "Connection failed"
            )
        ),
    )

    with pytest.raises(AIEngineUnavailableError):
        generate_ai_interview_summary(uuid4())

def test_summary_handles_timeout(monkeypatch):
    monkeypatch.setattr(
        httpx,
        "post",
        Mock(
            side_effect=httpx.ReadTimeout(
                "Request timed out"
            )
        ),
    )

    with pytest.raises(AIEngineUnavailableError):
        generate_ai_interview_summary(uuid4())

def test_summary_handles_invalid_json(monkeypatch):
    response = Mock()

    response.json.side_effect = ValueError(
        "Invalid JSON"
    )

    monkeypatch.setattr(
        httpx,
        "post",
        Mock(return_value=response),
    )

    with pytest.raises(AIEngineUnavailableError):
        generate_ai_interview_summary(uuid4())

def test_summary_requires_internal_key(monkeypatch):
    monkeypatch.delenv(
        "AI_ENGINE_INTERNAL_KEY",
        raising=False,
    )

    post = Mock()

    monkeypatch.setattr(httpx, "post", post)

    with pytest.raises(AIEngineUnavailableError):
        generate_ai_interview_summary(uuid4())

    post.assert_not_called()

def test_generate_ai_interview_feedback(monkeypatch):
    interview_id = uuid4()

    response = Mock()
    response.json.return_value = {
        "feedback": EXPECTED_FEEDBACK,
    }

    post = Mock(return_value=response)

    monkeypatch.setattr(httpx, "post", post)

    result = generate_ai_interview_feedback(interview_id)

    assert result == {
        "feedback": EXPECTED_FEEDBACK,
    }

    post.assert_called_once()

    args, kwargs = post.call_args

    assert args[0] == (
        "http://127.0.0.1:8000/internal/interviews/"
        f"{interview_id}/feedback"
    )

    assert kwargs["headers"] == {
        "X-Internal-API-Key": "test-internal-secret",
    }

@pytest.mark.parametrize(
    "payload",
    [
        None,
        [],
        {},
        {"feedback": None},
        {"feedback": {}},
        {"feedback": "Invalid feedback"},
        {
            "feedback": {
                "strengths": [],
                "improvements": [],
                "overall_feedback": "",
            },
        },
        {
            "feedback": {
                "strengths": [],
                "improvements": [],
                "overall_feedback": "   ",
            },
        },
        {
            "feedback": {
                "strengths": [
                    {
                        "observation": "Python experience",
                        "evidence": "",
                    },
                ],
                "improvements": [],
                "overall_feedback": "Valid text.",
            },
        },
    ],
)
def test_reject_invalid_feedback_response(
    monkeypatch,
    payload,
):
    response = Mock()
    response.json.return_value = payload

    monkeypatch.setattr(
        httpx,
        "post",
        Mock(return_value=response),
    )

    with pytest.raises(AIEngineInvalidFeedbackError):
        generate_ai_interview_feedback(uuid4())

@pytest.mark.parametrize(
    "status_code,expected_error",
    [
        (403, AIEngineUnavailableError),
        (404, AIEngineUnavailableError),
        (409, AIEngineConflictError),
        (502, AIEngineInvalidFeedbackError),
        (503, AIEngineUnavailableError),
    ],
)
def test_feedback_handles_http_errors(
    monkeypatch,
    status_code,
    expected_error,
):
    response = httpx.Response(
        status_code=status_code,
        request=httpx.Request(
            "POST",
            "http://127.0.0.1:8000",
        ),
    )

    monkeypatch.setattr(
        httpx,
        "post",
        Mock(return_value=response),
    )

    with pytest.raises(expected_error):
        generate_ai_interview_feedback(uuid4())

@pytest.mark.parametrize(
    "error",
    [
        httpx.ConnectError("Connection failed"),
        httpx.ReadTimeout("Request timed out"),
    ],
)
def test_feedback_handles_connection_errors(
    monkeypatch,
    error,
):
    monkeypatch.setattr(
        httpx,
        "post",
        Mock(side_effect=error),
    )

    with pytest.raises(AIEngineUnavailableError):
        generate_ai_interview_feedback(uuid4())

def test_feedback_handles_invalid_json(monkeypatch):
    response = Mock()

    response.json.side_effect = ValueError(
        "Invalid JSON"
    )

    monkeypatch.setattr(
        httpx,
        "post",
        Mock(return_value=response),
    )

    with pytest.raises(AIEngineInvalidFeedbackError):
        generate_ai_interview_feedback(uuid4())

def test_feedback_requires_internal_key(monkeypatch):
    monkeypatch.delenv(
        "AI_ENGINE_INTERNAL_KEY",
        raising=False,
    )

    post = Mock()

    monkeypatch.setattr(httpx, "post", post)

    with pytest.raises(AIEngineUnavailableError):
        generate_ai_interview_feedback(uuid4())

    post.assert_not_called()