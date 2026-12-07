import { apiRequest } from './client';

import type { MessageResponse } from '../types/api';
import type { VerifyEmailRequest, LoginRequest, CompleteLoginRequest } from '../types/auth';
import type { CandidateProfile } from '../types/candidate';

export function verifyEmail(
    data: VerifyEmailRequest
): Promise<MessageResponse> {
    return apiRequest<MessageResponse>('/auth/verify-email', {
        method: 'POST',
        body: data,
    });
}

export function requestLogin(
    data: LoginRequest
): Promise<MessageResponse> {
    return apiRequest<MessageResponse>('/auth/request-login', {
        method: 'POST',
        body: data,
    });
}

export function completeLogin(
    data: CompleteLoginRequest
): Promise<MessageResponse> {
    return apiRequest<MessageResponse>('/auth/complete-login', {
        method: 'POST',
        body: data,
    });
}

export function getCandidateProfile(
    signal?: AbortSignal
): Promise<CandidateProfile> {
    return apiRequest<CandidateProfile>('/auth/me', {
        signal,
    });
}

export function logoutCandidate(): Promise<MessageResponse> {
    return apiRequest<MessageResponse>('/auth/logout', {
        method: 'POST',
    });
}