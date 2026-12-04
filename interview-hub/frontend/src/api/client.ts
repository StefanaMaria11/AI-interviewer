const API_BASE_URL = '/api';

type ApiRequestOptions = Omit<RequestInit, 'body'> & {
    body?: unknown;
};

export class ApiError extends Error {
    readonly status: number;
    readonly detail: unknown;

    constructor(status: number, message: string, detail: unknown) {
        super(message);

        this.name = 'ApiError';
        this.status = status;
        this.detail = detail;
    }
}

function getErrorMessage(detail: unknown, status: number): string {
    if (typeof detail === 'string') {
        return detail;
    }

    if (Array.isArray(detail)) {
        const messages = detail
            .map((error) => error?.msg)
            .filter((message) => typeof message === 'string');

        if (messages.length > 0) {
            return messages.join('; ');
        }
    }

    return `Request failed with status ${status}`;
}

export async function apiRequest<T>(
    path: string,
    options: ApiRequestOptions = {}
): Promise<T> {
    const { body, headers, ...requestOptions } = options;

    const requestHeaders = new Headers(headers);

    requestHeaders.set('Accept', 'application/json');

    if (body !== undefined) {
        requestHeaders.set('Content-Type', 'application/json');
    }

    const response = await fetch(`${API_BASE_URL}${path}`, {
        ...requestOptions,
        headers: requestHeaders,
        credentials: 'same-origin',
        body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
        const data: unknown = await response.json().catch(() => null);

        const detail = typeof data === 'object'
            && data !== null
            && 'detail' in data
            ? data.detail
            : null;

        throw new ApiError(
            response.status,
            getErrorMessage(detail, response.status),
            detail
        );
    }

    return await response.json() as T;
}