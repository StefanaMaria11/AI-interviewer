import { apiRequest } from './client';

import type { MessageResponse } from '../types/api';
import type { AdminLoginRequest, AdminProfile } from '../types/auth';

export function loginAdmin(
    data: AdminLoginRequest
): Promise<MessageResponse> {
    return apiRequest<MessageResponse>('/admin/auth/login', {
        method: 'POST',
        body: data,
    });
}

export function getAdminProfile(
    signal?: AbortSignal
): Promise<AdminProfile> {
    return apiRequest<AdminProfile>('/admin/auth/me', {
        signal,
    });
}

export function logoutAdmin(): Promise<MessageResponse> {
    return apiRequest<MessageResponse>('/admin/auth/logout', {
        method: 'POST',
    });
}