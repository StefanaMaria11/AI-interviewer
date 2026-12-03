import pyotp
import pytest

from datetime import datetime, timezone

from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.database import Base, engine, get_db
from app.main import app
from app.models.admin import Admin
from app.models.admin_session import AdminSession
from app.models.candidate import Candidate
from app.models.interview_attempt import InterviewAttempt
from app.services.admin_password_service import hash_admin_password
from app.services.admin_mfa_service import encrypt_totp_secret
from app.services.session_service import create_candidate_session
from app.services.ai_engine_service import AIEngineUnavailableError, AIEngineConflictError, AIEngineInvalidFeedbackError

TEST_PASSWORD = "Integration-Test-Password-2026"

EXPECTED_FEEDBACK = {
    "strengths": [
        {
            "observation": "Python experience",
            "evidence": "I developed a FastAPI application.",
            "suggestion": None,
        },
    ],
    "improvements": [
        {
            "observation": "Limited technical detail",
            "evidence": "I used a database.",
            "suggestion": "Explain the database architecture.",
        },
    ],
    "overall_feedback": "The candidate described backend development experience.",
}

@pytest.fixture(scope="module")
def test_engine():
    assert engine.url.host in ("localhost", "127.0.0.1")
    assert engine.url.port == 5433

    url = engine.url.set(database="interviewhub_test")
    isolated_engine = create_engine(url, pool_pre_ping=True)

    Base.metadata.create_all(isolated_engine)

    yield isolated_engine

    isolated_engine.dispose()

@pytest.fixture
def integration_client(test_engine, monkeypatch):
    monkeypatch.setenv("SESSION_COOKIE_SECURE", "false")

    connection = test_engine.connect()
    transaction = connection.begin()

    db = Session(
        bind=connection,
        join_transaction_mode="create_savepoint",
    )

    def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db

    try:
        with TestClient(app) as client:
            yield client, db
    finally:
        app.dependency_overrides.pop(get_db, None)
        db.close()
        transaction.rollback()
        connection.close()

def create_test_admin(db):
    secret = pyotp.random_base32()

    admin = Admin(
        email="integration-admin@example.com",
        password_hash=hash_admin_password(TEST_PASSWORD),
        is_active=True,
        totp_secret_encrypted=encrypt_totp_secret(secret),
        mfa_enabled_at=datetime.now(timezone.utc),
    )

    db.add(admin)
    db.commit()

    return admin, secret

def make_login_payload(secret):
    return {
        "email": "integration-admin@example.com",
        "password": TEST_PASSWORD,
        "totp_code": pyotp.TOTP(secret).now(),
    }

def test_real_admin_login_and_logout(integration_client):
    client, db = integration_client
    admin, secret = create_test_admin(db)

    response = client.post(
        "/admin/auth/login",
        json=make_login_payload(secret),
    )

    assert response.status_code == 200

    profile = client.get("/admin/auth/me")

    assert profile.status_code == 200
    assert profile.json()["admin_id"] == str(admin.id)

    logout = client.post("/admin/auth/logout")

    assert logout.status_code == 200
    assert client.get("/admin/auth/me").status_code == 401

    sessions = db.scalars(
        select(AdminSession).where(
            AdminSession.admin_id == admin.id
        )
    ).all()

    assert len(sessions) == 1
    assert sessions[0].revoked_at is not None

def test_reject_replayed_totp_code(integration_client):
    client, db = integration_client
    admin, secret = create_test_admin(db)

    payload = make_login_payload(secret)

    first = client.post(
        "/admin/auth/login",
        json=payload,
    )

    second = client.post(
        "/admin/auth/login",
        json=payload,
    )

    assert first.status_code == 200
    assert second.status_code == 401

    sessions = db.scalars(
        select(AdminSession).where(
            AdminSession.admin_id == admin.id
        )
    ).all()

    assert len(sessions) == 1

def test_invalid_mfa_creates_no_session(integration_client):
    client, db = integration_client
    admin, secret = create_test_admin(db)

    payload = make_login_payload(secret)

    payload["totp_code"] = (
        "000000"
        if payload["totp_code"] != "000000"
        else "000001"
    )

    response = client.post(
        "/admin/auth/login",
        json=payload,
    )

    assert response.status_code == 401

    sessions = db.scalars(
        select(AdminSession).where(
            AdminSession.admin_id == admin.id
        )
    ).all()

    assert len(sessions) == 0

def test_candidate_session_cannot_access_admin(integration_client):
    client, db = integration_client

    candidate = Candidate(
        full_name="Elena Popescu",
        email="elena.integration@example.com",
        age=24,
        profession="Software Engineer",
        location="Cluj-Napoca",
        email_verified_at=datetime.now(timezone.utc),
    )

    db.add(candidate)
    db.flush()

    candidate_token = create_candidate_session(
        db,
        candidate.id,
    )

    db.commit()

    client.cookies.set(
        "interviewhub_session",
        candidate_token,
        path="/",
    )

    response = client.get("/admin/auth/me")

    assert response.status_code == 401

def test_interview_review_requires_admin(integration_client):
    client, db = integration_client

    assert client.get("/admin/interviews").status_code == 401
    assert client.get(
        f"/admin/interviews/{uuid4()}"
    ).status_code == 401

def test_admin_lists_completed_interviews(integration_client):
    client, db = integration_client
    admin, secret = create_test_admin(db)

    maria = Candidate(
        full_name="Maria Ionescu",
        email="maria.review@example.com",
        age=26,
        profession="Data Analyst",
        location="București",
        email_verified_at=datetime.now(timezone.utc),
    )

    db.add(maria)
    db.flush()

    attempt = InterviewAttempt(
        candidate_id=maria.id,
        interview_id=uuid4(),
        status="completed",
        completed_at=datetime.now(timezone.utc),
    )

    db.add(attempt)
    db.commit()

    login = client.post(
        "/admin/auth/login",
        json=make_login_payload(secret),
    )

    assert login.status_code == 200

    response = client.get("/admin/interviews")

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["attempt_id"] == str(attempt.id)
    assert response.json()[0]["candidate_name"] == "Maria Ionescu"
    assert "age" not in response.json()[0]

def test_admin_can_read_completed_transcript(
    integration_client,
    monkeypatch,
):
    client, db = integration_client
    admin, secret = create_test_admin(db)

    maria = Candidate(
        full_name="Maria Ionescu",
        email="maria.transcript@example.com",
        age=26,
        profession="Data Analyst",
        location="București",
        email_verified_at=datetime.now(timezone.utc),
    )

    db.add(maria)
    db.flush()

    interview_id = uuid4()

    attempt = InterviewAttempt(
        candidate_id=maria.id,
        interview_id=interview_id,
        status="completed",
        completed_at=datetime.now(timezone.utc),
    )

    db.add(attempt)
    db.commit()

    received_ids = []

    def fake_transcript(requested_id):
        received_ids.append(requested_id)

        return {
            "topic": "Data Analysis",
            "stage": "SUMMARY",
            "transcript": [
                {
                    "question_number": 1,
                    "question": "Tell me about yourself.",
                    "answer": "I am a Data Analyst.",
                },
            ],
        }

    monkeypatch.setattr(
        "app.main.get_ai_interview_transcript",
        fake_transcript,
    )

    login = client.post(
        "/admin/auth/login",
        json=make_login_payload(secret),
    )

    assert login.status_code == 200

    response = client.get(
        f"/admin/interviews/{attempt.id}"
    )

    assert response.status_code == 200
    assert response.json()["candidate_name"] == "Maria Ionescu"
    assert response.json()["transcript"][0]["answer"] == "I am a Data Analyst."
    assert received_ids == [interview_id]

def test_candidate_cannot_review_interviews(integration_client):
    client, db = integration_client

    candidate = Candidate(
        full_name="Test Candidate",
        email="candidate.noadmin@example.com",
        age=26,
        profession="Developer",
        location="Cluj-Napoca",
        email_verified_at=datetime.now(timezone.utc),
    )

    db.add(candidate)
    db.flush()

    token = create_candidate_session(db, candidate.id)
    db.commit()

    client.cookies.set(
        "interviewhub_session",
        token,
        path="/",
    )

    assert client.get("/admin/interviews").status_code == 401
    assert client.get(
        f"/admin/interviews/{uuid4()}"
    ).status_code == 401

def test_admin_cannot_review_pending_interview(integration_client):
    client, db = integration_client
    admin, secret = create_test_admin(db)

    candidate = Candidate(
        full_name="Pending Candidate",
        email="pending.review@example.com",
        age=26,
        profession="Developer",
        location="Cluj-Napoca",
        email_verified_at=datetime.now(timezone.utc),
    )

    db.add(candidate)
    db.flush()

    attempt = InterviewAttempt(
        candidate_id=candidate.id,
        status="pending",
    )

    db.add(attempt)
    db.commit()

    login = client.post(
        "/admin/auth/login",
        json=make_login_payload(secret),
    )

    assert login.status_code == 200

    listed = client.get("/admin/interviews")

    assert listed.status_code == 200
    assert str(attempt.id) not in [
        item["attempt_id"] for item in listed.json()
    ]

    response = client.get(
        f"/admin/interviews/{attempt.id}"
    )

    assert response.status_code == 404

def test_admin_review_handles_engine_outage(
    integration_client,
    monkeypatch,
):
    client, db = integration_client
    admin, secret = create_test_admin(db)

    candidate = Candidate(
        full_name="Completed Candidate",
        email="outage.review@example.com",
        age=26,
        profession="Developer",
        location="Cluj-Napoca",
        email_verified_at=datetime.now(timezone.utc),
    )

    db.add(candidate)
    db.flush()

    attempt = InterviewAttempt(
        candidate_id=candidate.id,
        interview_id=uuid4(),
        status="completed",
        completed_at=datetime.now(timezone.utc),
    )

    db.add(attempt)
    db.commit()

    def unavailable_transcript(interview_id):
        raise AIEngineUnavailableError(
            "Connection failed"
        )

    monkeypatch.setattr(
        "app.main.get_ai_interview_transcript",
        unavailable_transcript,
    )

    login = client.post(
        "/admin/auth/login",
        json=make_login_payload(secret),
    )

    assert login.status_code == 200

    response = client.get(
        f"/admin/interviews/{attempt.id}"
    )

    assert response.status_code == 503
    assert response.json() == {
        "detail": "Interview transcript is unavailable"
    }

def create_summary_test_attempt(db, status="completed"):
    candidate = Candidate(
        full_name="Summary Test Candidate",
        email="summary.test@example.com",
        age=26,
        profession="Software Engineer",
        location="Cluj-Napoca",
        email_verified_at=datetime.now(timezone.utc),
    )

    db.add(candidate)
    db.flush()

    attempt = InterviewAttempt(
        candidate_id=candidate.id,
        interview_id=uuid4() if status != "pending" else None,
        status=status,
        completed_at=(
            datetime.now(timezone.utc)
            if status == "completed"
            else None
        ),
    )

    db.add(attempt)
    db.commit()

    return candidate, attempt

def test_summary_requires_admin(integration_client):
    client, db = integration_client

    _, attempt = create_summary_test_attempt(db)

    response = client.post(
        f"/admin/interviews/{attempt.id}/summary"
    )

    assert response.status_code == 401

def test_candidate_cannot_generate_summary(
    integration_client,
):
    client, db = integration_client

    candidate, attempt = create_summary_test_attempt(db)

    token = create_candidate_session(db, candidate.id)
    db.commit()

    client.cookies.set(
        "interviewhub_session",
        token,
        path="/",
    )

    response = client.post(
        f"/admin/interviews/{attempt.id}/summary"
    )

    assert response.status_code == 401

def test_admin_can_generate_summary(
    integration_client,
    monkeypatch,
):
    client, db = integration_client
    admin, secret = create_test_admin(db)

    _, attempt = create_summary_test_attempt(db)

    expected_summary = (
        "The candidate demonstrated Python experience."
    )

    received_ids = []

    def fake_summary(interview_id):
        received_ids.append(interview_id)

        return {
            "summary": expected_summary,
        }

    monkeypatch.setattr(
        "app.main.generate_ai_interview_summary",
        fake_summary,
    )

    login = client.post(
        "/admin/auth/login",
        json=make_login_payload(secret),
    )

    assert login.status_code == 200

    response = client.post(
        f"/admin/interviews/{attempt.id}/summary"
    )

    assert response.status_code == 200

    assert response.json() == {
        "attempt_id": str(attempt.id),
        "summary": expected_summary,
    }

    assert received_ids == [attempt.interview_id]

def test_admin_cannot_summarize_pending_interview(
    integration_client,
):
    client, db = integration_client
    admin, secret = create_test_admin(db)

    _, attempt = create_summary_test_attempt(
        db,
        status="pending",
    )

    login = client.post(
        "/admin/auth/login",
        json=make_login_payload(secret),
    )

    assert login.status_code == 200

    response = client.post(
        f"/admin/interviews/{attempt.id}/summary"
    )

    assert response.status_code == 404

def test_admin_summary_missing_interview(
    integration_client,
):
    client, db = integration_client
    admin, secret = create_test_admin(db)

    login = client.post(
        "/admin/auth/login",
        json=make_login_payload(secret),
    )

    assert login.status_code == 200

    response = client.post(
        f"/admin/interviews/{uuid4()}/summary"
    )

    assert response.status_code == 404

def test_admin_summary_handles_engine_outage(
    integration_client,
    monkeypatch,
):
    client, db = integration_client
    admin, secret = create_test_admin(db)

    _, attempt = create_summary_test_attempt(db)

    def unavailable_summary(interview_id):
        raise AIEngineUnavailableError(
            "Connection failed"
        )

    monkeypatch.setattr(
        "app.main.generate_ai_interview_summary",
        unavailable_summary,
    )

    login = client.post(
        "/admin/auth/login",
        json=make_login_payload(secret),
    )

    assert login.status_code == 200

    response = client.post(
        f"/admin/interviews/{attempt.id}/summary"
    )

    assert response.status_code == 503

    assert response.json() == {
        "detail": "Interview summary is unavailable",
    }
    
def test_feedback_requires_admin(integration_client):
    client, db = integration_client

    _, attempt = create_summary_test_attempt(db)

    response = client.post(
        f"/admin/interviews/{attempt.id}/feedback"
    )

    assert response.status_code == 401

def test_candidate_cannot_generate_feedback(
    integration_client,
):
    client, db = integration_client

    candidate, attempt = create_summary_test_attempt(db)

    token = create_candidate_session(db, candidate.id)
    db.commit()

    client.cookies.set(
        "interviewhub_session",
        token,
        path="/",
    )

    response = client.post(
        f"/admin/interviews/{attempt.id}/feedback"
    )

    assert response.status_code == 401

def test_admin_can_generate_feedback(
    integration_client,
    monkeypatch,
):
    client, db = integration_client
    admin, secret = create_test_admin(db)

    _, attempt = create_summary_test_attempt(db)

    received_ids = []

    def fake_feedback(interview_id):
        received_ids.append(interview_id)

        return {
            "feedback": EXPECTED_FEEDBACK,
        }

    monkeypatch.setattr(
        "app.main.generate_ai_interview_feedback",
        fake_feedback,
    )

    login = client.post(
        "/admin/auth/login",
        json=make_login_payload(secret),
    )

    assert login.status_code == 200

    response = client.post(
        f"/admin/interviews/{attempt.id}/feedback"
    )

    assert response.status_code == 200

    assert response.json() == {
        "attempt_id": str(attempt.id),
        "feedback": EXPECTED_FEEDBACK,
    }

    assert received_ids == [attempt.interview_id]

@pytest.mark.parametrize(
    "status",
    [
        "pending",
        "in_progress",
    ],
)
def test_admin_cannot_generate_feedback_for_unfinished_interview(
    integration_client,
    status,
):
    client, db = integration_client
    admin, secret = create_test_admin(db)

    _, attempt = create_summary_test_attempt(
        db,
        status=status,
    )

    login = client.post(
        "/admin/auth/login",
        json=make_login_payload(secret),
    )

    assert login.status_code == 200

    response = client.post(
        f"/admin/interviews/{attempt.id}/feedback"
    )

    assert response.status_code == 404

def test_admin_feedback_missing_interview(
    integration_client,
):
    client, db = integration_client
    admin, secret = create_test_admin(db)

    login = client.post(
        "/admin/auth/login",
        json=make_login_payload(secret),
    )

    assert login.status_code == 200

    response = client.post(
        f"/admin/interviews/{uuid4()}/feedback"
    )

    assert response.status_code == 404

@pytest.mark.parametrize(
    "error,expected_status,expected_detail",
    [
        (
            AIEngineConflictError,
            409,
            "Interview is not ready for feedback generation",
        ),
        (
            AIEngineInvalidFeedbackError,
            502,
            "AI feedback could not be validated",
        ),
        (
            AIEngineUnavailableError,
            503,
            "Interview feedback is unavailable",
        ),
    ],
)
def test_admin_feedback_handles_engine_errors(
    integration_client,
    monkeypatch,
    error,
    expected_status,
    expected_detail,
):
    client, db = integration_client
    admin, secret = create_test_admin(db)

    _, attempt = create_summary_test_attempt(db)

    def failed_feedback(interview_id):
        raise error("Simulated AI engine error")

    monkeypatch.setattr(
        "app.main.generate_ai_interview_feedback",
        failed_feedback,
    )

    login = client.post(
        "/admin/auth/login",
        json=make_login_payload(secret),
    )

    assert login.status_code == 200

    response = client.post(
        f"/admin/interviews/{attempt.id}/feedback"
    )

    assert response.status_code == expected_status

    assert response.json() == {
        "detail": expected_detail,
    }