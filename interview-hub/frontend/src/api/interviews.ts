import { apiRequest } from './client';

import type { CurrentInterviewResponse } from '../types/interview';

export function getCurrentInterview(
    signal?: AbortSignal
): Promise<CurrentInterviewResponse> {
    return apiRequest<CurrentInterviewResponse>(
        '/interviews/current',
        { signal }
    );
}