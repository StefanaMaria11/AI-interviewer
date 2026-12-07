import os

from datetime import datetime, timezone

from fastapi import FastAPI, Depends, HTTPException, BackgroundTasks, Request, Response
from uuid import uuid4, UUID

from sqlalchemy import text, select
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.database import get_db
from app.models.candidate import Candidate
from app.models.admin import Admin
from app.models.interview_attempt import InterviewAttempt

from app.schemas.candidate import CandidateCreate
from app.schemas.admin_auth import AdminLoginRequest
from app.schemas.admin_interview import AdminInterviewDetail, AdminInterviewListItem, AdminInterviewSummary, AdminInterviewFeedback
from app.schemas.email_verification import VerifyEmailRequest
from app.schemas.login import LoginRequest, CompleteLoginRequest
from app.schemas.interview_attempt import InterviewAttemptResponse
from app.schemas.interview_start import InterviewStartResponse
from app.schemas.interview_answer import CandidateAnswerRequest, InterviewAnswerResponse
from app.schemas.current_interview import CurrentInterviewResponse
from app.schemas.position import PositionResponse

from app.services.email_verification_service import create_verification_token, verify_email_token
from app.services.email_service import send_verification_email, send_login_email
from app.services.session_service import create_candidate_session, get_authenticated_candidate, revoke_candidate_session
from app.services.login_service import create_login_token, consume_login_token
from app.services.admin_password_service import verify_admin_password
from app.services.admin_mfa_service import verify_admin_totp
from app.services.admin_session_service import create_admin_session, get_authenticated_admin, revoke_admin_session
from app.services.interview_attempt_service import get_or_create_attempt, get_candidate_attempt
from app.services.ai_engine_service import start_ai_interview, AIEngineUnavailableError, get_ai_interview_state, get_ai_interview_transcript, submit_ai_answer, AIEngineConflictError, generate_ai_interview_summary, generate_ai_interview_feedback, AIEngineInvalidFeedbackError
from app.services.position_service import get_current_position, get_interview_topic

app = FastAPI(
    title="InterviewHub API",
    description="Candidate and administrator management API",
    version="0.1.0"
)

SESSION_COOKIE_NAME = "interviewhub_session"
SESSION_MAX_AGE = 12 * 60 * 60
ADMIN_SESSION_COOKIE_NAME = "interviewhub_admin_session"
ADMIN_SESSION_MAX_AGE = 2 * 60 * 60

def session_cookie_secure() -> bool:
    # Secure by default. Allow HTTP only when explicitly
    # configured for local development.
    return os.getenv(
        "SESSION_COOKIE_SECURE", "true"
    ).lower() != "false"


def set_session_cookie(
    response: Response,
    token: str,
) -> None:
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        max_age=SESSION_MAX_AGE,
        httponly=True,
        secure=session_cookie_secure(),
        samesite="strict",
        path="/",
    )


def require_candidate(
    request: Request,
    db: Session = Depends(get_db),
) -> Candidate:
    token = request.cookies.get(SESSION_COOKIE_NAME)

    candidate = get_authenticated_candidate(db, token)

    if candidate is None:
        raise HTTPException(
            status_code=401,
            detail="Authentication required",
        )

    return candidate

def set_admin_session_cookie(
    response: Response,
    token: str,
) -> None:
    response.set_cookie(
        key=ADMIN_SESSION_COOKIE_NAME,
        value=token,
        max_age=ADMIN_SESSION_MAX_AGE,
        httponly=True,
        secure=session_cookie_secure(),
        samesite="strict",
        path="/admin",
    )

def require_admin(
    request: Request,
    db: Session = Depends(get_db),
) -> Admin:
    token = request.cookies.get(ADMIN_SESSION_COOKIE_NAME)
    admin = get_authenticated_admin(db, token)

    if admin is None:
        raise HTTPException(
            status_code=401,
            detail="Administrator authentication required",
        )

    return admin

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "interview-hub"
    }

@app.get("/health/database")
def database_health(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))

    return {
        "status": "healthy",
        "database": "connected"
    }

@app.get("/positions/current", response_model=PositionResponse)
def get_available_position():
    return get_current_position()

@app.post("/candidates", status_code=201)
def register_candidate(candidate_data: CandidateCreate, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    candidate = Candidate(
        id=uuid4(),
        full_name=f"{candidate_data.first_name} {candidate_data.last_name}",
        **candidate_data.model_dump(
            exclude={"first_name", "last_name"}
        )
    )

    db.add(candidate)

    try:
        raw_token = create_verification_token(
            db,
            candidate.id
        )

        db.commit()

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Candidate already registered"
        )

    db.refresh(candidate)

    background_tasks.add_task(
        send_verification_email,
        candidate.email,
        raw_token
    )

    return {
        "candidate_id": str(candidate.id),
        "message": "Candidate registered successfully",
        "email_verified": False
    }

@app.post("/auth/verify-email")
def verify_candidate_email(
    verification_data: VerifyEmailRequest,
    response: Response,
    db: Session = Depends(get_db),
):
    try:
        candidate = verify_email_token(
            db,
            verification_data.token,
        )

        if candidate is None:
            db.rollback()
            raise HTTPException(
                status_code=400,
                detail="Invalid or expired verification token",
            )

        raw_session_token = create_candidate_session(
            db,
            candidate.id,
        )

        # Commit verification and session creation together.
        db.commit()

    except HTTPException:
        raise

    except Exception:
        db.rollback()
        raise

    # Send the session cookie only after a successful commit.
    set_session_cookie(response, raw_session_token)

    return {
        "message": "Email verified successfully",
    }

@app.get("/auth/me")
def get_my_profile(
    candidate: Candidate = Depends(require_candidate),
):
    return {
        "candidate_id": str(candidate.id),
        "full_name": candidate.full_name,
        "email": candidate.email,
        "profession": candidate.profession,
        "location": candidate.location,
        "email_verified": candidate.email_verified_at is not None,
    }


@app.post("/auth/logout")
def logout_candidate(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    token = request.cookies.get(SESSION_COOKIE_NAME)

    try:
        revoked = revoke_candidate_session(db, token)

        if revoked:
            db.commit()
        else:
            db.rollback()

    except Exception:
        db.rollback()
        raise

    response.delete_cookie(
        key=SESSION_COOKIE_NAME,
        path="/",
        secure=session_cookie_secure(),
        httponly=True,
        samesite="strict",
    )

    return {"message": "Logged out successfully"}

@app.post("/auth/request-login")
def request_candidate_login(
    login_data: LoginRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    candidate = db.scalar(
        select(Candidate).where(
            Candidate.email == login_data.email
        )
    )

    if candidate is not None and candidate.email_verified_at is not None:
        try:
            raw_token = create_login_token(db, candidate)
            db.commit()
        except Exception:
            db.rollback()
            raise

        background_tasks.add_task(
            send_login_email,
            candidate.email,
            raw_token,
        )

    return {
        "message": (
            "If this email belongs to a verified account, "
            "a login message will be sent."
        )
    }

@app.post("/auth/complete-login")
def complete_candidate_login(
    login_data: CompleteLoginRequest,
    response: Response,
    db: Session = Depends(get_db),
):
    try:
        candidate = consume_login_token(
            db,
            login_data.token,
        )

        if candidate is None:
            db.rollback()
            raise HTTPException(
                status_code=400,
                detail="Invalid or expired login token",
            )

        raw_session_token = create_candidate_session(
            db,
            candidate.id,
        )

        # Consume the login token and create the session
        # in the same database transaction.
        db.commit()

    except HTTPException:
        raise

    except Exception:
        db.rollback()
        raise

    set_session_cookie(response, raw_session_token)

    return {
        "message": "Login successful",
    }

@app.post("/admin/auth/login")
def login_admin(
    login_data: AdminLoginRequest,
    response: Response,
    db: Session = Depends(get_db),
):
    try:
        admin = db.scalar(
            select(Admin)
            .where(Admin.email == login_data.email)
            .with_for_update()
        )

        if (
            admin is None
            or not admin.is_active
            or admin.mfa_enabled_at is None
            or admin.totp_secret_encrypted is None
            or not verify_admin_password(
                login_data.password,
                admin.password_hash,
            )
            or not verify_admin_totp(
                admin,
                login_data.totp_code,
            )
        ):
            raise HTTPException(
                status_code=401,
                detail="Invalid administrator credentials",
            )

        verified_at = datetime.now(timezone.utc)

        raw_session_token = create_admin_session(
            db,
            admin.id,
            mfa_verified_at=verified_at,
        )

        admin.last_login_at = verified_at

        db.commit()

    except Exception:
        db.rollback()
        raise

    set_admin_session_cookie(response, raw_session_token)

    return {"message": "Administrator login successful"}

@app.get("/admin/auth/me")
def get_my_admin_profile(
    admin: Admin = Depends(require_admin),
):
    return {
        "admin_id": str(admin.id),
        "email": admin.email,
        "is_active": admin.is_active,
        "mfa_enabled": admin.mfa_enabled_at is not None,
        "last_login_at": admin.last_login_at,
    }

@app.post("/admin/auth/logout")
def logout_admin(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    token = request.cookies.get(ADMIN_SESSION_COOKIE_NAME)

    try:
        revoked = revoke_admin_session(db, token)

        if revoked:
            db.commit()
        else:
            db.rollback()

    except Exception:
        db.rollback()
        raise

    response.delete_cookie(
        key=ADMIN_SESSION_COOKIE_NAME,
        path="/admin",
        secure=session_cookie_secure(),
        httponly=True,
        samesite="strict",
    )

    return {"message": "Administrator logged out successfully"}

@app.get(
    "/admin/interviews",
    response_model=list[AdminInterviewListItem],
)
def list_admin_interviews(
    admin: Admin = Depends(require_admin),
    db: Session = Depends(get_db),
):
    rows = db.execute(
        select(InterviewAttempt, Candidate)
        .join(
            Candidate,
            Candidate.id == InterviewAttempt.candidate_id,
        )
        .where(
            InterviewAttempt.status == "completed"
        )
        .order_by(
            InterviewAttempt.completed_at.desc().nulls_last(),
            InterviewAttempt.id.desc(),
        )
        .limit(100)
    ).all()

    return [
        {
            "attempt_id": attempt.id,
            "candidate_name": candidate.full_name,
            "candidate_email": candidate.email,
            "profession": candidate.profession,
            "status": attempt.status,
            "completed_at": attempt.completed_at,
        }
        for attempt, candidate in rows
    ]

@app.get(
    "/admin/interviews/{attempt_id}",
    response_model=AdminInterviewDetail,
)
def get_admin_interview(
    attempt_id: UUID,
    admin: Admin = Depends(require_admin),
    db: Session = Depends(get_db),
):
    row = db.execute(
        select(InterviewAttempt, Candidate)
        .join(
            Candidate,
            Candidate.id == InterviewAttempt.candidate_id,
        )
        .where(
            InterviewAttempt.id == attempt_id,
            InterviewAttempt.status == "completed",
        )
    ).one_or_none()

    if row is None:
        raise HTTPException(
            status_code=404,
            detail="Completed interview not found",
        )

    attempt, candidate = row

    if attempt.interview_id is None:
        raise HTTPException(
            status_code=503,
            detail="Interview transcript is unavailable",
        )

    try:
        interview = get_ai_interview_transcript(
            attempt.interview_id
        )

    except AIEngineUnavailableError as exc:
        raise HTTPException(
            status_code=503,
            detail="Interview transcript is unavailable",
        ) from exc

    return {
        "attempt_id": attempt.id,
        "candidate_name": candidate.full_name,
        "candidate_email": candidate.email,
        "profession": candidate.profession,
        "status": attempt.status,
        "completed_at": attempt.completed_at,
        "topic": interview["topic"],
        "stage": interview["stage"],
        "transcript": interview["transcript"],
    }

@app.post(
    "/admin/interviews/{attempt_id}/summary",
    response_model=AdminInterviewSummary,
)
def generate_admin_interview_summary(
    attempt_id: UUID,
    admin: Admin = Depends(require_admin),
    db: Session = Depends(get_db),
):
    attempt = db.scalar(
        select(InterviewAttempt)
        .where(
            InterviewAttempt.id == attempt_id,
            InterviewAttempt.status == "completed",
        )
    )

    if attempt is None:
        raise HTTPException(
            status_code=404,
            detail="Completed interview not found",
        )

    if attempt.interview_id is None:
        raise HTTPException(
            status_code=503,
            detail="Interview summary is unavailable",
        )

    try:
        result = generate_ai_interview_summary(
            attempt.interview_id
        )

    except AIEngineUnavailableError as exc:
        raise HTTPException(
            status_code=503,
            detail="Interview summary is unavailable",
        ) from exc

    return {
        "attempt_id": attempt.id,
        "summary": result["summary"],
    }

@app.post(
    "/admin/interviews/{attempt_id}/feedback",
    response_model=AdminInterviewFeedback,
)
def generate_admin_interview_feedback(
    attempt_id: UUID,
    admin: Admin = Depends(require_admin),
    db: Session = Depends(get_db),
):
    attempt = db.scalar(
        select(InterviewAttempt)
        .where(
            InterviewAttempt.id == attempt_id,
            InterviewAttempt.status == "completed",
        )
    )

    if attempt is None:
        raise HTTPException(
            status_code=404,
            detail="Completed interview not found",
        )

    if attempt.interview_id is None:
        raise HTTPException(
            status_code=503,
            detail="Interview feedback is unavailable",
        )

    try:
        result = generate_ai_interview_feedback(
            attempt.interview_id
        )

    except AIEngineConflictError as exc:
        raise HTTPException(
            status_code=409,
            detail="Interview is not ready for feedback generation",
        ) from exc

    except AIEngineInvalidFeedbackError as exc:
        raise HTTPException(
            status_code=502,
            detail="AI feedback could not be validated",
        ) from exc

    except AIEngineUnavailableError as exc:
        raise HTTPException(
            status_code=503,
            detail="Interview feedback is unavailable",
        ) from exc

    return {
        "attempt_id": attempt.id,
        "feedback": result["feedback"],
    }

@app.post(
    "/interviews/attempt",
    response_model=InterviewAttemptResponse,
)
def reserve_interview_attempt(
    candidate: Candidate = Depends(require_candidate),
    db: Session = Depends(get_db),
):
    try:
        attempt = get_or_create_attempt(
            db,
            candidate.id,
        )

        db.commit()
        db.refresh(attempt)

    except Exception:
        db.rollback()
        raise

    return attempt

@app.get(
    "/interviews/current",
    response_model=CurrentInterviewResponse,
)
def get_current_interview(
    candidate: Candidate = Depends(require_candidate),
    db: Session = Depends(get_db),
):
    attempt = get_candidate_attempt(
        db,
        candidate.id,
    )

    if attempt is None:
        raise HTTPException(
            status_code=404,
            detail="Interview attempt not found",
        )

    stage = None
    question = None
    question_number = None

    if attempt.status == "in_progress":
        if attempt.interview_id is None:
            raise HTTPException(
                status_code=503,
                detail="Interview state is temporarily unavailable",
            )

        try:
            state = get_ai_interview_state(
                attempt.interview_id
            )

        except AIEngineUnavailableError as exc:
            raise HTTPException(
                status_code=503,
                detail="Interview state is temporarily unavailable",
            ) from exc

        stage = state["stage"]
        question = state["question"]
        question_number = state["question_number"]
    elif attempt.status == "completed":
        stage = "END"

    return {
        "id": attempt.id,
        "status": attempt.status,
        "created_at": attempt.created_at,
        "started_at": attempt.started_at,
        "completed_at": attempt.completed_at,
        "stage": stage,
        "question": question,
        "question_number": question_number,
    }

@app.post(
    "/interviews/start",
    response_model=InterviewStartResponse,
)
def start_candidate_interview(
    candidate: Candidate = Depends(require_candidate),
    db: Session = Depends(get_db),
):
    try:
        # Reserve the unique attempt before contacting the AI.
        get_or_create_attempt(db, candidate.id)
        db.commit()

        # Serialize start requests for the same candidate.
        attempt = db.scalar(
            select(InterviewAttempt)
            .where(
                InterviewAttempt.candidate_id == candidate.id
            )
            .with_for_update()
        )

        if attempt is None:
            raise RuntimeError(
                "Interview attempt was not found"
            )

        if attempt.status == "completed":
            raise HTTPException(
                status_code=409,
                detail="Interview already completed",
            )

        # Keep the AI interview ID stable across retries.
        interview_id = attempt.interview_id or attempt.id

        topic = get_interview_topic()

        result = start_ai_interview(
            interview_id,
            topic,
        )

        attempt.interview_id = interview_id
        attempt.status = "in_progress"

        if attempt.started_at is None:
            attempt.started_at = datetime.now(timezone.utc)

        db.commit()

        return {
            "attempt_id": attempt.id,
            "interview_id": interview_id,
            "status": attempt.status,
            "stage": result["stage"],
            "question": result["question"],
        }

    except AIEngineUnavailableError:
        db.rollback()
        raise HTTPException(
            status_code=503,
            detail="AI interview service is unavailable",
        )

    except Exception:
        db.rollback()
        raise

@app.post(
    "/interviews/answer",
    response_model=InterviewAnswerResponse,
)
def submit_candidate_answer(
    submission: CandidateAnswerRequest,
    candidate: Candidate = Depends(require_candidate),
    db: Session = Depends(get_db),
):
    try:
        attempt = db.scalar(
            select(InterviewAttempt)
            .where(
                InterviewAttempt.candidate_id == candidate.id
            )
            .with_for_update()
        )

        if attempt is None:
            raise HTTPException(
                status_code=404,
                detail="Interview attempt not found",
            )

        if (
            attempt.status == "pending"
            or attempt.interview_id is None
        ):
            raise HTTPException(
                status_code=409,
                detail="Interview has not started",
            )

        result = submit_ai_answer(
            attempt.interview_id,
            submission.question_number,
            submission.answer,
        )

        if result["completed"]:
            attempt.status = "completed"

            if attempt.completed_at is None:
                attempt.completed_at = datetime.now(
                    timezone.utc
                )

        db.commit()

        return {
            "attempt_id": attempt.id,
            "status": attempt.status,
            "stage": result["stage"],
            "question": result["question"],
            "question_number": result["question_number"],
            "completed": result["completed"],
        }

    except AIEngineConflictError as exc:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Answer conflicts with interview progress",
        ) from exc

    except AIEngineUnavailableError as exc:
        db.rollback()

        raise HTTPException(
            status_code=503,
            detail="AI interview service is unavailable",
        ) from exc

    except Exception:
        db.rollback()
        raise
