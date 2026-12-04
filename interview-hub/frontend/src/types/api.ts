export interface MessageResponse {
    message: string;
}

export interface HealthResponse {
    status: 'healthy';
    service: 'interview-hub';
}

export interface DatabaseHealthResponse {
    status: 'healthy';
    database: 'connected';
}

export interface ValidationError {
    loc: (string | number)[];
    msg: string;
    type: string;
}

export interface ApiErrorResponse {
    detail: string | ValidationError[];
}