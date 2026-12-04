from pydantic import BaseModel


class PositionResponse(BaseModel):
    title: str
    department: str
    level: str
    description: str
    skills: list[str]
    question_count: int
    is_demo: bool