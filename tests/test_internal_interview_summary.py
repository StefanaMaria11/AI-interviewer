from concurrent.futures import ThreadPoolExecutor
from unittest.mock import Mock
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from backend import main as engine_api
from backend.models.interview import Interview, InterviewStage
from backend.services import storage_service as storage_module
from backend.services.llm_service import LLMServiceError


HEADERS = {
    "X-Internal-API-Key": "test-internal-secret",
}


@pytest.fixture
def summary_client(monkeypatch, tmp_path):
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

def create_interview(stage=InterviewStage.SUMMARY):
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
    )

    engine_api.storage_service.save_interview(
        interview_id,
        interview,
    )

    return interview_id

def request_summary(client, interview_id):
    return client.post(
        f"/internal/interviews/{interview_id}/summary",
        headers=HEADERS,
    )

def fake_generate_summary(interview):
    interview.summary = "The candidate demonstrated Python experience."
    interview.stage = InterviewStage.END

    return interview.summary


@pytest.mark.parametrize(
    "headers",
    [
        {},
        {"X-Internal-API-Key": "wrong-key"},
    ],
)
def test_summary_requires_internal_authentication(
    summary_client,
    headers,
):
    response = summary_client.post(
        f"/internal/interviews/{uuid4()}/summary",
        headers=headers,
    )

    assert response.status_code == 403

def test_summary_rejects_missing_interview(summary_client):
    response = request_summary(
        summary_client,
        uuid4(),
    )

    assert response.status_code == 404

def test_summary_rejects_unfinished_interview(summary_client):
    interview_id = create_interview(
        InterviewStage.BACKGROUND
    )

    response = request_summary(
        summary_client,
        interview_id,
    )

    assert response.status_code == 409

def test_summary_rejects_incomplete_transcript(summary_client):
    interview_id = create_interview()

    interview = engine_api.storage_service.load_interview(
        interview_id
    )

    interview.answers.pop()

    engine_api.storage_service.save_interview(
        interview_id,
        interview,
    )

    response = request_summary(
        summary_client,
        interview_id,
    )

    assert response.status_code == 409

def test_summary_is_generated_and_persisted(
    summary_client,
    monkeypatch,
):
    interview_id = create_interview()

    monkeypatch.setattr(
        engine_api.interviewer_service,
        "generate_summary",
        fake_generate_summary,
    )

    response = request_summary(
        summary_client,
        interview_id,
    )

    assert response.status_code == 200

    saved = engine_api.storage_service.load_interview(
        interview_id
    )

    assert saved.stage == InterviewStage.END
    assert saved.summary == response.json()["summary"]

def test_concurrent_summary_requests_generate_only_once(
    summary_client,
    monkeypatch,
):
    interview_id = create_interview()

    generate_summary = Mock(
        side_effect=fake_generate_summary
    )

    monkeypatch.setattr(
        engine_api.interviewer_service,
        "generate_summary",
        generate_summary,
    )

    with ThreadPoolExecutor(max_workers=2) as executor:
        first = executor.submit(
            request_summary,
            summary_client,
            interview_id,
        )

        second = executor.submit(
            request_summary,
            summary_client,
            interview_id,
        )

        first_response = first.result()
        second_response = second.result()

    assert first_response.status_code == 200
    assert second_response.status_code == 200

    assert first_response.json() == second_response.json()

    assert generate_summary.call_count == 1

def test_summary_can_be_retried_after_llm_failure(
    summary_client,
    monkeypatch,
):
    interview_id = create_interview()

    generate_summary = Mock(
        side_effect=[
            LLMServiceError("Simulated Ollama failure"),
            "The candidate demonstrated Python experience.",
        ]
    )

    monkeypatch.setattr(
        engine_api.interviewer_service,
        "generate_summary",
        generate_summary,
    )

    failed = request_summary(
        summary_client,
        interview_id,
    )

    assert failed.status_code == 503

    saved = engine_api.storage_service.load_interview(
        interview_id
    )

    assert saved.stage == InterviewStage.SUMMARY
    assert saved.summary == ""
    assert len(saved.answers) == 5

    monkeypatch.setattr(
        engine_api.interviewer_service,
        "generate_summary",
        fake_generate_summary,
    )

    retried = request_summary(
        summary_client,
        interview_id,
    )

    assert retried.status_code == 200

    saved = engine_api.storage_service.load_interview(
        interview_id
    )

    assert saved.stage == InterviewStage.END
    assert saved.summary == retried.json()["summary"]