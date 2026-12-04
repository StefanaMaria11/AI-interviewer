import os

from app.schemas.position import PositionResponse


def get_interview_topic() -> str:
    return os.getenv(
        "INTERVIEW_TOPIC",
        "Software Engineering",
    )


def get_current_position() -> PositionResponse:
    topic = get_interview_topic()

    if topic == "Software Engineering":
        return PositionResponse(
            title="Junior Software Engineer",
            department="Engineering",
            level="Entry level",
            description=(
                "We're looking for curious minds who enjoy solving "
                "problems, learning new technologies and building "
                "meaningful software."
            ),
            skills=[
                "Python",
                "Software development",
                "Problem solving",
            ],
            question_count=5,
            is_demo=True,
        )

    return PositionResponse(
        title=topic,
        department="Not specified",
        level="Not specified",
        description=(
            "Demonstrate your knowledge, experience "
            "and problem-solving skills."
        ),
        skills=[],
        question_count=5,
        is_demo=True,
    )