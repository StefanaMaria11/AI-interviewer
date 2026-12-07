export interface CandidateCreate {
    first_name: string;
    last_name: string;
    email: string;
    age: number;
    profession: string;
    location: string;
}

export interface CandidateRegistrationResponse {
    candidate_id: string;
    message: string;
    email_verified: boolean;
}

export interface CandidateProfile {
    candidate_id: string;
    full_name: string;
    email: string;
    profession: string;
    location: string;
    email_verified: boolean;
}