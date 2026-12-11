const API_BASE_URL = import.meta.env.DEV
  ? '/api/v1'
  : import.meta.env.VITE_API_BASE_URL;
const ACCESS_TOKEN_KEY = 'kui_access_token';
const REFRESH_TOKEN_KEY = 'kui_refresh_token';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function saveTokens(access: string, refresh?: string) {
  sessionStorage.setItem(ACCESS_TOKEN_KEY, access);
  if (refresh) sessionStorage.setItem(REFRESH_TOKEN_KEY, refresh);
}

export function clearTokens() {
  sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  sessionStorage.removeItem(REFRESH_TOKEN_KEY);
}

export function hasAccessToken() {
  return Boolean(sessionStorage.getItem(ACCESS_TOKEN_KEY));
}

let refreshRequest: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refresh = sessionStorage.getItem(REFRESH_TOKEN_KEY);
  if (!refresh) return null;

  if (!refreshRequest) {
    refreshRequest = fetch(`${API_BASE_URL}/auth/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    })
      .then(async (response) => {
        if (!response.ok) return null;
        const data = (await response.json()) as { access?: string; refresh?: string };
        if (!data.access) return null;
        saveTokens(data.access, data.refresh || refresh);
        return data.access;
      })
      .catch(() => null)
      .finally(() => {
        refreshRequest = null;
      });
  }

  return refreshRequest;
}

async function parseResponse<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;
  const contentType = response.headers.get('content-type') || '';
  const body: unknown = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      typeof body === 'object' && body !== null && 'detail' in body
        ? String(body.detail)
        : typeof body === 'object' && body !== null && 'message' in body
          ? String(body.message)
          : typeof body === 'string' && body
            ? body
            : `Request failed (${response.status})`;
    throw new ApiError(message, response.status);
  }

  if (typeof body === 'object' && body !== null && 'success' in body && 'data' in body) {
    return (body as { data: T }).data;
  }

  return body as T;
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
  retryAfterRefresh = true,
): Promise<T> {
  const headers = new Headers(init.headers);
  if (!(init.body instanceof FormData) && init.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('Accept', 'application/json');

  const token = sessionStorage.getItem(ACCESS_TOKEN_KEY);
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
      credentials: 'include',
    });
  } catch {
    throw new ApiError('Unable to reach the KUI API. Check your connection and API URL.', 0);
  }

  if (response.status === 401 && retryAfterRefresh && !path.includes('/auth/refresh/')) {
    const refreshedToken = await refreshAccessToken();
    if (refreshedToken) return apiRequest<T>(path, init, false);
    clearTokens();
    window.dispatchEvent(new Event('kui:unauthorized'));
  } else if (response.status === 403) {
    window.dispatchEvent(new Event('kui:forbidden'));
  }

  return parseResponse<T>(response);
}

export const apiGet = <T>(path: string) => apiRequest<T>(path);
export const apiPost = <T>(path: string, body?: unknown) =>
  apiRequest<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) });
export const apiPatch = <T>(path: string, body: unknown) =>
  apiRequest<T>(path, { method: 'PATCH', body: JSON.stringify(body) });
export const apiDelete = (path: string) => apiRequest<void>(path, { method: 'DELETE' });

export function apiUpload<T>(path: string, formData: FormData) {
  return apiRequest<T>(path, { method: 'POST', body: formData });
}
