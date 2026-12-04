export interface VerifyEmailRequest {
    token: string;
}

export interface LoginRequest {
    email: string;
}

export interface CompleteLoginRequest {
    token: string;
}

export interface AdminLoginRequest {
    email: string;
    password: string;
    totp_code: string;
}

export interface AdminProfile {
    admin_id: string;
    email: string;
    is_active: boolean;
    mfa_enabled: boolean;
    last_login_at: string | null;
}