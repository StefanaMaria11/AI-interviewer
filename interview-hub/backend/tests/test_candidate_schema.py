import pytest
from pydantic import ValidationError

from app.schemas.candidate import CandidateCreate

def test_valid_candidate_registration():
    candidate = CandidateCreate(
        first_name="Adelina",
        last_name="Gonzalez",
        email="Adelina.Gonzalez@Example.com",
        age=24,
        profession="Software Engineer",
        location="Cluj-Napoca, Cluj, Romania"
    )

    assert candidate.first_name == "Adelina"
    assert candidate.last_name == "Gonzalez"
    assert candidate.email == "adelina.gonzalez@example.com"
    assert candidate.age == 24
    assert candidate.location == "Cluj-Napoca, Cluj, Romania"

def test_invalid_candidate_email():
    with pytest.raises(ValidationError):
        CandidateCreate(
            first_name="Adelina",
            last_name="Gonzalez",
            email="invalid-email",
            age=24,
            profession="Software Engineer",
            location="Cluj-Napoca, Cluj, Romania"
        )

def test_candidate_under_minimum_age():
    with pytest.raises(ValidationError):
        CandidateCreate(
            first_name="Adelina",
            last_name="Gonzalez",
            email="adelina.gonzalez@example.com",
            age=17,
            profession="Software Engineer",
            location="Cluj-Napoca, Cluj, Romania"
        )

@pytest.mark.parametrize(
    "first_name, last_name",
    [
        ("A", "Gonzalez"),
        ("Adelina", "Go"),
    ]
)
def test_invalid_candidate_name(first_name, last_name):
    with pytest.raises(ValidationError):
        CandidateCreate(
            first_name=first_name,
            last_name=last_name,
            email="adelina.gonzalez@example.com",
            age=24,
            profession="Software Engineer",
            location="Cluj-Napoca, Cluj, Romania"
        )

def test_full_name_exceeds_maximum_length():
    with pytest.raises(ValidationError):
        CandidateCreate(
            first_name="A" * 60,
            last_name="G" * 60,
            email="adelina.gonzalez@example.com",
            age=24,
            profession="Software Engineer",
            location="Cluj-Napoca, Cluj, Romania"
        )