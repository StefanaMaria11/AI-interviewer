export type InterviewStatus =
    | 'pending'
    | 'in_progress'
    | 'completed';

export type InterviewStage =
    | 'START'
    | 'BACKGROUND'
    | 'MOTIVATION'
    | 'EXPERIENCE'
    | 'TECHNICAL_FOUNDATION'
    | 'PROBLEM_SOLVING'
    | 'SUMMARY'
    | 'END';

export interface InterviewAttemptResponse {
    id: string;
    status: InterviewStatus;
    created_at: string;
    started_at: string | null;
    completed_at: string | null;
}

export interface CurrentInterviewResponse
    extends InterviewAttemptResponse {

    stage: InterviewStage | null;
    question: string | null;
    question_number: number | null;
}

export interface InterviewStartResponse {
    attempt_id: string;
    interview_id: string;
    status: 'in_progress';
    stage: InterviewStage;
    question: string | null;
}

export interface CandidateAnswerRequest {
    question_number: number;
    answer: string;
}

export interface InterviewAnswerResponse {
    attempt_id: string;
    status: 'in_progress' | 'completed';
    stage: InterviewStage;
    question: string | null;
    question_number: number | null;
    completed: boolean;
}