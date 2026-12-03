from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field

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

class AdminFeedbackPoint(BaseModel):
    observation: str = Field(min_length=1, pattern=r"\S")
    evidence: str = Field(min_length=1, pattern=r"\S")
    suggestion: str | None = None

class InterviewFeedbackData(BaseModel):
    strengths: list[AdminFeedbackPoint]
    improvements: list[AdminFeedbackPoint]
    overall_feedback: str = Field(min_length=1, pattern=r"\S")

class AdminInterviewFeedback(BaseModel):
    attempt_id: UUID
    feedback: InterviewFeedbackData