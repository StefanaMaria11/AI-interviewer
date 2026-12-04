from fastapi.testclient import TestClient

from app.main import app
from app.services.position_service import get_interview_topic


def test_get_current_position(monkeypatch):
    monkeypatch.delenv("INTERVIEW_TOPIC", raising=False)

    with TestClient(app) as client:
        response = client.get("/positions/current")

    assert response.status_code == 200

    position = response.json()

    assert position["title"] == "Junior Software Engineer"
    assert position["question_count"] == 5
    assert position["is_demo"] is True


def test_position_matches_configured_topic(monkeypatch):
    monkeypatch.setenv(
        "INTERVIEW_TOPIC",
        "Data Engineering",
    )

    with TestClient(app) as client:
        response = client.get("/positions/current")

    assert response.status_code == 200
    assert response.json()["title"] == get_interview_topic()
    assert response.json()["title"] == "Data Engineering"