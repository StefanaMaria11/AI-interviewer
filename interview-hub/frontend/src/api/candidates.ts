import { apiRequest } from './client';

import type { CandidateCreate, CandidateRegistrationResponse } from '../types/candidate';

export function registerCandidate(
    data: CandidateCreate
): Promise<CandidateRegistrationResponse> {
    return apiRequest<CandidateRegistrationResponse>('/candidates', {
        method: 'POST',
        body: data,
    });
}