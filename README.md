# AI Interviewer · InterviewHub

**An AI-assisted interview platform built with FastAPI, PostgreSQL, and a locally hosted language model.**

AI Interviewer began as a small interview simulation project and evolved into a stage-based AI interview engine with structured, evidence-linked feedback. **InterviewHub** extends it with candidate registration, passwordless authentication, administrator authentication with MFA, controlled interview management, and administrator-only interview review.

> **Status: core backend implemented — local development prototype.** Candidate and administrator workflows are available through the API and have been tested end to end. The dedicated web interfaces, additional security controls, and deployment infrastructure are still planned. **Use synthetic test candidates only. Do not use this prototype to process real applicants or make hiring decisions.**

## Vision

InterviewHub aims to provide a consistent candidate experience and make interview evidence accessible to authorized human reviewers. AI assists with question generation, summaries, and structured feedback. Human reviewers remain responsible for interpreting the results; the application does not make automatic hiring or rejection decisions.

- **Candidate:** Register, verify an email address, sign in without a password, complete a single interview attempt, resume an interrupted interview, and receive a completion confirmation.
- **Administrator:** Sign in with a password and time-based one-time password (TOTP), review completed interview transcripts, and request AI-generated summaries and structured feedback.

Both workflows are currently accessible through the InterviewHub API / Swagger UI. Dedicated React and TypeScript interfaces are the next development milestones.

## Implementation Status

**Legend:** ✅ Implemented · 📋 Planned

| Area | Status | Details |
| --- | --- | --- |
| Stage-based AI interview engine | ✅ | Five question stages with application-controlled transitions |
| Local LLM integration | ✅ | Ollama with `gemma3:1b` |
| Interview storage | ✅ | UUID-based JSON records, file locking, atomic replacement |
| Candidate registration and verification | ✅ | Normalized email, one-use verification tokens, Mailpit for local delivery |
| Passwordless candidate login | ✅ | Expiring login tokens and HttpOnly session cookies |
| Administrator authentication | ✅ | Argon2id, TOTP MFA, encrypted MFA secrets, separate sessions |
| Administrator credential rotation | ✅ | Password and MFA rotation scripts, session revocation |
| Interview attempt management | ✅ | PostgreSQL uniqueness constraint enforcing one attempt per candidate |
| InterviewHub → AI engine integration | ✅ | Internal API key, stable interview IDs, server-side authorization |
| Interview recovery | ✅ | Retrieve the active question and stage without generating another question |
| Answer submission and completion | ✅ | Numbered answers, idempotency, locking, completion tracking |
| Administrator transcript review | ✅ | Protected completed-interview list and transcript details |
| Administrator summary generation | ✅ | On-demand generation, validation, persistent caching |
| Structured administrator feedback | ✅ | Validated strengths, improvements, overall feedback, and answer evidence |
| Candidate frontend | 📋 | React and TypeScript registration, authentication, and interview experience |
| Administrator dashboard | 📋 | MFA login, completed interviews, transcripts, summaries, feedback |
| Security and reliability hardening | 📋 | CSRF protection, rate limiting, audit logs, recovery and privacy controls |
| CI/CD, deployment and monitoring | 📋 | Automated testing and reproducible deployment |
| Written and oral interview modes | 📋 | Optional speech input and output after the core web release |

## Why This Project?

An AI interview application requires more than sending prompts to a language model. It must track a multi-stage conversation, preserve context, validate model output, handle interruptions and retries, manage identities, and protect interview information.

Running the model locally through Ollama provides an environment for learning and experimentation without per-request API fees. Small models can produce inconsistent questions or feedback. The project therefore combines application-controlled stages, structured validation, testable persistence, and a clear separation between AI-generated observations and human assessment.

## Architecture

This repository is a monorepo containing two FastAPI services:

```text
AI-interviewer/
├── backend/                      # AI interview engine
│   ├── main.py                   # Protected AI engine endpoints
│   ├── models/                   # Interview and feedback models
│   ├── prompts/                  # Interview and evaluation prompts
│   └── services/                 # LLM, interview logic, storage and analysis
├── frontend/                     # Legacy standalone UI (not integrated)
├── tests/                        # AI engine and endpoint security tests
├── interview-hub/
│   ├── backend/
│   │   ├── app/
│   │   │   ├── main.py           # Candidate and administrator API
│   │   │   ├── models/           # SQLAlchemy models
│   │   │   ├── schemas/          # Request and response validation
│   │   │   ├── scripts/          # Administrator management utilities
│   │   │   └── services/         # Authentication and AI engine HTTP client
│   │   ├── migrations/          # Alembic schema versions
│   │   └── tests/               # API, service and database integration tests
│   └── docker-compose.yml       # PostgreSQL and Mailpit
├── docker-compose.yml           # AI engine, Ollama and legacy frontend
└── README.md
```

### Current local architecture

```text
Candidate / Administrator (Swagger UI :8001)
                    │
                    ▼
             InterviewHub FastAPI
             ├── Authentication and authorization
             ├── PostgreSQL (:5433)
             │   ├── Candidates and authentication tokens
             │   ├── Administrator accounts and sessions
             │   └── Interview attempts
             └── Protected service-to-service HTTP
                    │
                    ▼
             AI Interviewer FastAPI (:8000)
             ├── Ollama / gemma3:1b
             └── JSON interview records
                 ├── Questions and answers
                 ├── Interview state
                 ├── Summary
                 └── Structured feedback
```

InterviewHub is the gateway for candidate and administrator requests. The browser never receives the internal AI engine API key. The engine is published on the loopback interface for local development; internal operations require a shared API key. This is not a complete production network isolation design.

The legacy frontend under `frontend/` calls older engine endpoints directly and is no longer a functional end-to-end entry point. Those routes require internal authentication, and the old summary and feedback routes have been replaced with protected internal operations. Do not expose the internal API key in browser code to restore the legacy UI.

## Candidate Interview Lifecycle

1. **Register:** `POST /candidates` validates and stores candidate information and initiates email verification.
2. **Verify:** `POST /auth/verify-email` consumes the verification token and creates a candidate session. Verified candidates can later request passwordless login tokens.
3. **Reserve:** `POST /interviews/attempt` creates or retrieves the candidate's sole interview attempt. PostgreSQL enforces a unique `candidate_id`.
4. **Start:** `POST /interviews/start` calls the engine with a stable interview ID. Retrying an interrupted start recovers the same interview.
5. **Resume:** `GET /interviews/current` retrieves the current stage, question, and question number without generating another question.
6. **Answer:** `POST /interviews/answer` accepts a numbered answer. Retrying the same submission does not duplicate the answer or advance the stage twice; a conflicting answer is rejected.
7. **Complete:** After the fifth answer, the AI engine enters `SUMMARY` and InterviewHub records the attempt as `completed`. The candidate does not need to wait for AI summary or feedback generation.

The question stages are:

```text
BACKGROUND → MOTIVATION → EXPERIENCE → TECHNICAL_FOUNDATION
    → PROBLEM_SOLVING → SUMMARY → END
```

`SUMMARY` marks the end of the candidate's participation. `END` marks successful summary generation by the engine. Stage progression is controlled by application code, not by the LLM.

## Administrator Interview Lifecycle

1. **Authenticate:** `POST /admin/auth/login` verifies administrator credentials and a TOTP code, then establishes a separate administrator session.
2. **List:** `GET /admin/interviews` returns up to 100 completed interviews, ordered by most recent completion.
3. **Review:** `GET /admin/interviews/{attempt_id}` retrieves candidate details, the interview topic and stage, and the original question-and-answer transcript.
4. **Generate summary:** `POST /admin/interviews/{attempt_id}/summary` generates or retrieves a cached summary. Successful generation moves the engine from `SUMMARY` to `END`.
5. **Generate feedback:** `POST /admin/interviews/{attempt_id}/feedback` generates or retrieves structured feedback. A valid summary must already exist.
6. **Sign out:** `POST /admin/auth/logout` revokes the administrator session.

InterviewHub resolves the attempt ID to the internal interview ID server-side. Candidate sessions do not authorize administrator endpoints, and incomplete attempts are not available through these review operations.

Summary and feedback are requested separately so the candidate's completion is independent of evaluation generation. Repeated successful requests return persisted results rather than regenerating them unnecessarily.

## AI Summaries and Structured Feedback

### Summary generation

The engine checks that the interview has reached `SUMMARY` or `END` and that the transcript is complete. It generates a summary from the interview context, persists the result, and transitions the engine to `END`. Subsequent requests return the stored summary.

### Feedback generation

The feedback pipeline separates model generation from application-side validation:

1. Number the candidate answers in the feedback prompt.
2. Request structured observations containing answer references from Ollama.
3. Validate the response shape using Pydantic.
4. Check referenced answer IDs and resolve them to the original answer text.
5. Persist the validated feedback with the interview record.
6. Validate the returned feedback again at the InterviewHub service boundary.

The administrator receives three fields under `feedback`: `strengths`, `improvements`, and `overall_feedback`. Individual strengths and improvements contain an `observation`, `evidence`, and an optional `suggestion`.

Example response using synthetic interview data:

```json
{
    "feedback": {
        "strengths": [
            {
                "observation": "Practical backend development experience",
                "evidence": "I developed a REST API using FastAPI.",
                "suggestion": null
            }
        ],
        "improvements": [
            {
                "observation": "Limited detail about database design",
                "evidence": "I used PostgreSQL in my project.",
                "suggestion": "Explain the schema and database constraints."
            }
        ],
        "overall_feedback": "The candidate described backend development experience."
    }
}
```

The administrator endpoint also returns the corresponding `attempt_id`.

Resolving answer references to original text prevents the model from directly inventing evidence quotations. It does **not** establish that each observation is logically supported by its cited answer. Small models can still generate generic, inconsistent, or misleading evaluations. Human review remains necessary.

Experimental keyword extraction and rule-based sentiment analysis are not reliable hiring signals and must not be used to rank or reject candidates.

## Authentication, Security and Reliability

### Access boundaries

- **Candidates:** One-use, expiring email verification and login tokens; opaque session tokens stored as hashes; HttpOnly cookies; candidate ownership derived from the authenticated session.
- **Administrators:** Argon2id password hashing, TOTP MFA, Fernet-encrypted MFA secrets, separate administrator sessions, credential rotation and session revocation.
- **AI engine:** Protected internal operations authenticated using a server-to-server API key. Remaining legacy interview routes are also key-protected. The internal operations are excluded from the public OpenAPI schema.

### Reliability decisions

- **Database uniqueness:** Enforce one interview attempt per candidate at the database level.
- **Stable interview IDs:** Avoid creating duplicate AI interviews when start requests are retried.
- **Answer idempotency:** Use question numbers to detect repeated or conflicting submissions.
- **Locking:** Per-interview file locks serialize protected state-changing engine operations; PostgreSQL row locks protect attempt updates.
- **Save before generation:** Persist accepted answers before generating subsequent questions so an interrupted request can be retried.
- **Atomic JSON replacement:** Reduce the risk of partially written interview records.
- **Cached evaluation:** Protect summary and feedback generation with per-interview locks and persist successful results.
- **Response validation:** Validate summaries, transcript entries, interview progress, and structured feedback across service boundaries.

The application distinguishes unavailable resources, conflicting requests, invalid AI feedback, and service failures. These mechanisms improve reliability but do not provide distributed transactions between PostgreSQL and the JSON store.

## API Reference

All paths below refer to InterviewHub at `http://127.0.0.1:8001`.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | Public (local) | Application health |
| `GET` | `/health/database` | Public (local) | Database connectivity |
| `POST` | `/candidates` | Public | Registration and verification email |
| `POST` | `/auth/verify-email` | Token | Verify email and establish session |
| `POST` | `/auth/request-login` | Public | Request passwordless login email |
| `POST` | `/auth/complete-login` | Token | Exchange login token for session |
| `GET` | `/auth/me` | Candidate | Current candidate profile |
| `POST` | `/auth/logout` | Candidate | Revoke candidate session |
| `POST` | `/interviews/attempt` | Candidate | Create or retrieve sole attempt |
| `POST` | `/interviews/start` | Candidate | Start or recover AI interview |
| `GET` | `/interviews/current` | Candidate | Retrieve interview progress |
| `POST` | `/interviews/answer` | Candidate | Submit numbered answer |
| `POST` | `/admin/auth/login` | Password + TOTP | Create administrator session |
| `GET` | `/admin/auth/me` | Administrator | Current administrator profile |
| `POST` | `/admin/auth/logout` | Administrator | Revoke administrator session |
| `GET` | `/admin/interviews` | Administrator | List completed interviews |
| `GET` | `/admin/interviews/{attempt_id}` | Administrator | Retrieve transcript and details |
| `POST` | `/admin/interviews/{attempt_id}/summary` | Administrator | Generate or retrieve summary |
| `POST` | `/admin/interviews/{attempt_id}/feedback` | Administrator | Generate or retrieve feedback |

### Administrator review errors

| Status | Meaning |
| --- | --- |
| `401 Unauthorized` | Missing or invalid administrator session |
| `404 Not Found` | Requested completed interview does not exist |
| `409 Conflict` | Feedback generation prerequisites are not satisfied |
| `502 Bad Gateway` | AI feedback failed validation |
| `503 Service Unavailable` | Interview content or AI engine operation is unavailable |

## Technology Stack

| Component | Technology |
| --- | --- |
| AI interview engine | Python 3.12, FastAPI, Pydantic |
| Local inference | Ollama, `gemma3:1b` |
| InterviewHub backend | Python, FastAPI, HTTPX, Pydantic |
| Relational persistence | PostgreSQL 17, SQLAlchemy, Psycopg, Alembic |
| Authentication | Argon2id, PyOTP, Fernet, hashed session tokens |
| Development email | SMTP, Mailpit |
| Interview persistence | JSON files, file locking, atomic replacement |
| Testing | pytest, FastAPI TestClient, HTTPX, PostgreSQL integration tests |
| Local orchestration | Docker Compose |
| Planned web interfaces | React, TypeScript |

## Run Locally

> These instructions assume Linux or WSL, Python 3.12, Docker with Compose, and synthetic test data. Never commit secrets, authentication tokens, or real candidate records.

### 1. Configure the Python environment

From the repository root:

```bash
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements.txt
python -m pip install -r interview-hub/backend/requirements-dev.txt
```

### 2. Configure environment files

Generate a shared internal API key:

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Create a repository-root `.env`:

```dotenv
AI_ENGINE_INTERNAL_KEY=<random-shared-internal-key>
```

Generate a Fernet key:

```bash
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

Create `interview-hub/.env`:

```dotenv
POSTGRES_DB=interviewhub
POSTGRES_USER=interviewhub
POSTGRES_PASSWORD=<strong-local-password>
AI_ENGINE_INTERNAL_KEY=<same-random-shared-internal-key>
AI_ENGINE_URL=http://127.0.0.1:8000
INTERVIEW_TOPIC=Software Engineering
ADMIN_MFA_ENCRYPTION_KEY=<fernet-key-generated-locally>
SESSION_COOKIE_SECURE=false
SMTP_HOST=127.0.0.1
SMTP_PORT=1025
MAIL_FROM=no-reply@interviewhub.local
```

Replace placeholders with locally generated values. Never overwrite an existing Fernet key protecting administrator MFA secrets without a planned rotation. `SESSION_COOKIE_SECURE=false` is for local HTTP testing only.

Check that both files are ignored by Git:

```bash
git check-ignore .env interview-hub/.env
```

### 3. Start Ollama and the AI engine

From the repository root:

```bash
docker compose up -d --build ollama backend
docker exec ai-interviewer-ollama ollama list
```

If `gemma3:1b` is not installed:

```bash
docker exec ai-interviewer-ollama ollama pull gemma3:1b
```

The AI engine listens on `http://127.0.0.1:8000`. Its internal API is not intended for direct browser use.

### 4. Start PostgreSQL and Mailpit

From `interview-hub/`:

```bash
docker compose up -d db mailpit
docker compose ps
```

PostgreSQL listens on `127.0.0.1:5433`. Mailpit provides a local test inbox at `http://127.0.0.1:8025` and SMTP on port `1025`.

### 5. Start InterviewHub

From `interview-hub/backend/`, with the virtual environment active:

```bash
python -m alembic upgrade head
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8001
```

Open [InterviewHub Swagger UI](http://127.0.0.1:8001/docs) to use the candidate and administrator endpoints.

### 6. Set up an administrator

In another terminal, with the virtual environment active, run from `interview-hub/backend/`:

```bash
python -m app.scripts.create_admin
python -m app.scripts.enroll_admin_mfa
```

Follow the local prompts to configure credentials and enroll the TOTP secret in an authenticator application. Keep credentials and enrollment secrets private. Additional scripts support password changes and MFA rotation.

### 7. Run automated tests

AI engine tests, from the repository root:

```bash
python -m pytest tests/ -q
```

InterviewHub's PostgreSQL integration tests require a separate local database named `interviewhub_test`. If it does not exist, create it using the configured PostgreSQL user (the command below assumes the example user `interviewhub`):

```bash
docker exec interview-hub-db createdb -U interviewhub interviewhub_test
```

Do not use the development or production database as the test database.

Run InterviewHub tests from `interview-hub/backend/`:

```bash
python -m pytest -q
```

The suites cover interview state transitions, idempotency, authentication, access restrictions, database constraints, structured output validation, and error handling. Tests use synthetic data and mock model responses where appropriate.

### 8. Manual end-to-end verification

**Candidate workflow**

1. Register a synthetic candidate in Swagger UI.
2. Retrieve the email verification token from Mailpit and verify the email.
3. Start the interview and submit each of the five numbered answers.
4. Check `/interviews/current` during the interview and after completion.
5. Confirm that another interview attempt cannot be started after completion.
6. Log out of the candidate session.

**Administrator workflow**

1. Log in using the administrator password and current TOTP code.
2. List completed interviews and select the candidate's attempt ID.
3. Retrieve the transcript and verify its questions and answers.
4. Confirm that requesting feedback before summary generation returns `409`.
5. Generate a summary, then generate structured feedback.
6. Repeat both requests and confirm that the stored results are returned.
7. Compare feedback evidence with the original transcript.
8. Log out and confirm that unauthenticated and candidate sessions cannot access administrator review endpoints.

The core backend milestone was manually verified with the local LLM before integration into `main`. This does not constitute production or evaluation-quality certification.

## Roadmap

### Completed backend milestones

- Interview engine and structured, evidence-linked feedback.
- InterviewHub foundation, candidate registration and authentication.
- Administrator authentication and MFA management.
- Secure interview lifecycle, single-attempt enforcement and recovery.
- Administrator transcript review, summary and feedback integration.

### Upcoming milestones

| Milestone | Scope |
| --- | --- |
| 6 — Candidate frontend | React and TypeScript; registration, verification, login, interview progress, recovery and completion |
| 7 — Administrator dashboard | MFA login, completed-interview list, transcript and AI-assisted review |
| 8 — Security and reliability | CSRF defenses, abuse prevention, audit logs, cross-service recovery, prompt-injection safeguards, privacy and retention controls |
| 9 — CI/CD and release preparation | Automated checks, reproducible deployment, monitoring, documentation and demo for the first portfolio release |
| 10 — Written and oral modes | Candidate choice of text or speech, local speech processing, transcript correction and text fallback |

Speech features are planned for accessibility and interaction, not for assessing accent, emotion or personality.

## Known Limitations

- **Prototype only:** Not suitable for real recruitment or employment decisions.
- **Frontend:** Both dedicated user interfaces remain planned; Swagger UI is the current entry point.
- **Administrator list:** Returns at most 100 completed interviews; pagination and advanced filtering remain to be implemented.
- **Split persistence:** PostgreSQL stores accounts and attempts while the engine stores interview content in JSON. Reconciliation, backup and recovery workflows remain incomplete.
- **Operational security:** Rate limiting, CSRF defenses, detailed audit logs, HTTPS deployment and private production networking are not yet complete. Ollama's development port is published by the root Compose configuration.
- **Evaluation quality:** Evidence references do not guarantee accurate reasoning. Model consistency, fairness and suitability for real-world assessment have not been established.
- **Privacy:** Candidate age is collected by the prototype schema. Its necessity should be reviewed; age and experimental sentiment analysis must not be used for ranking or rejection. Retention and deletion controls are still needed.
- **Deployment:** Production-grade CI/CD, monitoring, disaster recovery and GDPR-aligned operational processes remain planned.

## Development Workflow

The core InterviewHub backend was integrated into `main` through the `feature/interview-hub-setup` pull request. Subsequent milestones are developed on separate feature branches, with automated tests and manual verification before merging. Documentation is updated when application behavior changes.

---

*Originally a Mini AI Interviewer assignment, now evolving into InterviewHub: an AI-assisted interview prototype built around secure workflows, reliable application state, and human oversight.*
