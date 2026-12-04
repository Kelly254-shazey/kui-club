const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '');
const ACCESS_TOKEN_KEY = 'kui_access_token';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly errors: Record<string, string[]> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function saveTokens(access: string) {
  sessionStorage.setItem(ACCESS_TOKEN_KEY, access);
}

export function clearTokens() {
  sessionStorage.removeItem(ACCESS_TOKEN_KEY);
}

export function hasAccessToken() {
  return Boolean(sessionStorage.getItem(ACCESS_TOKEN_KEY));
}

async function parseResponse<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;
  const contentType = response.headers.get('content-type') || '';
  const body: unknown = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const validationErrors =
      typeof body === 'object' && body !== null && 'errors' in body && typeof body.errors === 'object' && body.errors !== null
        ? Object.fromEntries(Object.entries(body.errors).map(([field, messages]) => [field, Array.isArray(messages) ? messages.map(String) : [String(messages)]]))
        : {};
    const message =
      typeof body === 'object' && body !== null && 'detail' in body
        ? String(body.detail)
        : typeof body === 'object' && body !== null && 'message' in body
          ? String(body.message)
          : typeof body === 'string' && body
            ? body
            : `Request failed (${response.status})`;
    throw new ApiError(message, response.status, validationErrors);
  }

  return body as T;
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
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
      credentials: 'omit',
    });
  } catch {
    throw new ApiError('Unable to reach the KUI API. Check your connection and API URL.', 0);
  }

  if (response.status === 401) {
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
