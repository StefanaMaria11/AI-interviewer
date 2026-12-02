from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel

class AdminInterviewListItem(BaseModel):
    attempt_id: UUID
    candidate_name: str
    candidate_email: str
    profession: str
    status: Literal["completed"]
    completed_at: datetime | None

class AdminTranscriptEntry(BaseModel):
    question_number: int
    question: str
    answer: str

class AdminInterviewDetail(AdminInterviewListItem):
    topic: str
    stage: Literal["SUMMARY", "END"]
    transcript: list[AdminTranscriptEntry]

class AdminInterviewSummary(BaseModel):
    attempt_id: UUID
    summary: str