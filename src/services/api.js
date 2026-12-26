const RAW_BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';
export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '');

const TOKEN_KEY = 'assignly_token';

export function getToken() {
    return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
    if (token) {
        localStorage.setItem(TOKEN_KEY, token);
    }
}

export function clearToken() {
    localStorage.removeItem(TOKEN_KEY);
}

function extractErrorMessage(data, status) {
    if (!data) return `Request failed (HTTP ${status})`;
    if (typeof data.detail === 'string') return data.detail;
    if (Array.isArray(data.detail)) {
        return data.detail
            .map(err => {
                const field = Array.isArray(err.loc) ? err.loc[err.loc.length - 1] : '';
                return field ? `${field}: ${err.msg}` : err.msg;
            })
            .join(', ');
    }
    if (typeof data.message === 'string') return data.message;
    return `Request failed (HTTP ${status})`;
}

export async function apiRequest(path, options = {}) {
    const token = getToken();
    const headers = { ...(options.headers || {}) };

    if (token && !headers.Authorization) {
        headers.Authorization = `Bearer ${token}`;
    }

    let body = options.body;
    if (body !== undefined && body !== null && typeof body === 'object' && !(body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify(body);
    }

    const res = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers,
        body,
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
        const err = new Error(extractErrorMessage(data, res.status));
        err.status = res.status;
        err.data = data;
        throw err;
    }

    return data;
}

export const api = {
    get: (path) => apiRequest(path, { method: 'GET' }),
    post: (path, body) => apiRequest(path, { method: 'POST', body }),
    patch: (path, body) => apiRequest(path, { method: 'PATCH', body }),
    put: (path, body) => apiRequest(path, { method: 'PUT', body }),
    del: (path) => apiRequest(path, { method: 'DELETE' }),
    delete: (path) => apiRequest(path, { method: 'DELETE' }),
};