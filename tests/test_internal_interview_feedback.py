from concurrent.futures import ThreadPoolExecutor
from unittest.mock import Mock
from uuid import uuid4

import pytest

from fastapi.testclient import TestClient

from backend import main as engine_api
from backend.models.interview import Interview, InterviewStage, InterviewFeedback, FeedbackPoint
from backend.services import storage_service as storage_module
from backend.services.llm_service import LLMServiceError

HEADERS = {
    "X-Internal-API-Key": "test-internal-secret",
}

EXPECTED_FEEDBACK = InterviewFeedback(
    strengths=[
        FeedbackPoint(
            observation="Python experience",
            evidence="Answer 1",
        ),
    ],
    improvements=[
        FeedbackPoint(
            observation="Limited technical detail",
            evidence="Answer 2",
            suggestion="Provide a practical example.",
        ),
    ],
    overall_feedback="The candidate demonstrated technical knowledge.",
)

@pytest.fixture
def feedback_client(monkeypatch, tmp_path):
    monkeypatch.setenv(
        "AI_ENGINE_INTERNAL_KEY",
        "test-internal-secret",
    )

    monkeypatch.setattr(
        storage_module,
        "DATA_FOLDER",
        str(tmp_path),
    )

    with TestClient(engine_api.app) as client:
        yield client

def create_interview(stage=InterviewStage.END):
    interview_id = uuid4()

    interview = Interview(
        topic="Software Engineering",
        stage=stage,
        questions=[
            f"Question {number}"
            for number in range(1, 6)
        ],
        answers=[
            f"Answer {number}"
            for number in range(1, 6)
        ],
        summary=(
            "The candidate completed the interview."
            if stage == InterviewStage.END
            else ""
        ),
    )

    engine_api.storage_service.save_interview(
        interview_id,
        interview,
    )

    return interview_id

def request_feedback(client, interview_id):
    return client.post(
        f"/internal/interviews/{interview_id}/feedback",
        headers=HEADERS,
    )

def fake_generate_feedback(interview):
    interview.feedback = EXPECTED_FEEDBACK.model_copy(
        deep=True
    )

    return interview.feedback

@pytest.mark.parametrize(
    "headers",
    [
        {},
        {"X-Internal-API-Key": "wrong-key"},
    ],
)
def test_feedback_requires_internal_authentication(
    feedback_client,
    headers,
):
    response = feedback_client.post(
        f"/internal/interviews/{uuid4()}/feedback",
        headers=headers,
    )

    assert response.status_code == 403

def test_feedback_rejects_missing_interview(feedback_client):
    response = request_feedback(
        feedback_client,
        uuid4(),
    )

    assert response.status_code == 404

@pytest.mark.parametrize(
    "stage",
    [
        InterviewStage.BACKGROUND,
        InterviewStage.SUMMARY,
    ],
)
def test_feedback_requires_generated_summary(
    feedback_client,
    stage,
):
    interview_id = create_interview(stage)

    response = request_feedback(
        feedback_client,
        interview_id,
    )

    assert response.status_code == 409

def test_feedback_rejects_missing_summary(feedback_client):
    interview_id = create_interview()

    interview = engine_api.storage_service.load_interview(
        interview_id
    )

    interview.summary = ""

    engine_api.storage_service.save_interview(
        interview_id,
        interview,
    )

    response = request_feedback(
        feedback_client,
        interview_id,
    )

    assert response.status_code == 409

def test_feedback_rejects_incomplete_transcript(
    feedback_client,
):
    interview_id = create_interview()

    interview = engine_api.storage_service.load_interview(
        interview_id
    )

    interview.answers.pop()

    engine_api.storage_service.save_interview(
        interview_id,
        interview,
    )

    response = request_feedback(
        feedback_client,
        interview_id,
    )

    assert response.status_code == 409

def test_feedback_is_generated_and_persisted(
    feedback_client,
    monkeypatch,
):
    interview_id = create_interview()

    monkeypatch.setattr(
        engine_api.interviewer_service,
        "generate_feedback",
        fake_generate_feedback,
    )

    response = request_feedback(
        feedback_client,
        interview_id,
    )

    assert response.status_code == 200

    assert response.json() == {
        "feedback": EXPECTED_FEEDBACK.model_dump(),
    }

    saved = engine_api.storage_service.load_interview(
        interview_id
    )

    assert saved.feedback == EXPECTED_FEEDBACK
    assert saved.stage == InterviewStage.END

def test_feedback_is_generated_only_once(
    feedback_client,
    monkeypatch,
):
    interview_id = create_interview()

    generate_feedback = Mock(
        side_effect=fake_generate_feedback
    )

    monkeypatch.setattr(
        engine_api.interviewer_service,
        "generate_feedback",
        generate_feedback,
    )

    first = request_feedback(
        feedback_client,
        interview_id,
    )

    second = request_feedback(
        feedback_client,
        interview_id,
    )

    assert first.status_code == 200
    assert second.status_code == 200
    assert first.json() == second.json()

    generate_feedback.assert_called_once()

def test_concurrent_feedback_requests_generate_only_once(
    feedback_client,
    monkeypatch,
):
    interview_id = create_interview()

    generate_feedback = Mock(
        side_effect=fake_generate_feedback
    )

    monkeypatch.setattr(
        engine_api.interviewer_service,
        "generate_feedback",
        generate_feedback,
    )

    with ThreadPoolExecutor(max_workers=2) as executor:
        first = executor.submit(
            request_feedback,
            feedback_client,
            interview_id,
        )

        second = executor.submit(
            request_feedback,
            feedback_client,
            interview_id,
        )

        first_response = first.result()
        second_response = second.result()

    assert first_response.status_code == 200
    assert second_response.status_code == 200
    assert first_response.json() == second_response.json()

    generate_feedback.assert_called_once()

def test_feedback_rejects_invalid_evidence(
    feedback_client,
    monkeypatch,
):
    interview_id = create_interview()

    monkeypatch.setattr(
        engine_api.interviewer_service,
        "generate_feedback",
        Mock(
            side_effect=ValueError(
                "Invalid feedback answer ID"
            )
        ),
    )

    response = request_feedback(
        feedback_client,
        interview_id,
    )

    assert response.status_code == 502

    assert response.json() == {
        "detail": "AI feedback could not be validated",
    }

    saved = engine_api.storage_service.load_interview(
        interview_id
    )

    assert saved.feedback is None

def test_feedback_can_be_retried_after_llm_failure(
    feedback_client,
    monkeypatch,
):
    interview_id = create_interview()

    monkeypatch.setattr(
        engine_api.interviewer_service,
        "generate_feedback",
        Mock(
            side_effect=LLMServiceError(
                "Simulated Ollama failure"
            )
        ),
    )

    failed = request_feedback(
        feedback_client,
        interview_id,
    )

    assert failed.status_code == 503

    saved = engine_api.storage_service.load_interview(
        interview_id
    )

    assert saved.feedback is None
    assert saved.stage == InterviewStage.END
    assert len(saved.answers) == 5
    assert saved.summary != ""

    monkeypatch.setattr(
        engine_api.interviewer_service,
        "generate_feedback",
        fake_generate_feedback,
    )

    retried = request_feedback(
        feedback_client,
        interview_id,
    )

    assert retried.status_code == 200

    saved = engine_api.storage_service.load_interview(
        interview_id
    )

    assert saved.feedback == EXPECTED_FEEDBACK