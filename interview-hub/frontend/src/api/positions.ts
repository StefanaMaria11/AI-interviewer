import { apiRequest } from './client';

import type { PositionResponse } from '../types/position';

export function getCurrentPosition(
    signal?: AbortSignal
): Promise<PositionResponse> {
    return apiRequest<PositionResponse>('/positions/current', {
        signal,
    });
}