from unittest.mock import Mock
from uuid import uuid4

import httpx
import pytest

from app.services.ai_engine_service import generate_ai_interview_summary, AIEngineUnavailableError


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