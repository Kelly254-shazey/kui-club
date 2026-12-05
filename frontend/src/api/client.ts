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

async function parseResponse<T>(response: Response, isLoginRequest = false): Promise<T> {
  if (response.status === 204) return undefined as T;
  const contentType = response.headers.get('content-type') || '';
  const body: unknown = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const fieldErrors = typeof body === 'object' && body !== null && 'errors' in body
      ? (body.errors as Record<string, string[]>)
      : {};
    const safeStatusMessage: Record<number, string> = {
      401: 'Your session is no longer valid. Please sign in again.',
      403: 'You do not have permission to perform this action.',
      404: 'The requested KUI resource was not found.',
      429: 'Too many requests. Please wait and try again.',
    };
    if (response.status === 401 && isLoginRequest) {
      throw new ApiError('The registration number or password is incorrect.', response.status, fieldErrors);
    }
    const validationMessage = typeof body === 'object' && body !== null && 'message' in body
      ? String(body.message)
      : typeof body === 'object' && body !== null && 'detail' in body
        ? String(body.detail)
        : 'The submitted information is invalid.';
    const message = response.status >= 500
      ? 'The KUI API could not complete this request. Please try again later.'
      : safeStatusMessage[response.status]
        || (response.status === 422 ? validationMessage : `Request failed (${response.status})`);
    throw new ApiError(message, response.status, fieldErrors);
  }

  return body as T;
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  const isLoginRequest = path.split('?')[0] === '/auth/login';
  if (!(init.body instanceof FormData) && init.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('Accept', 'application/json');

  const token = sessionStorage.getItem(ACCESS_TOKEN_KEY);
  if (token && !isLoginRequest) headers.set('Authorization', `Bearer ${token}`);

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

  if (response.status === 401 && !isLoginRequest) {
    clearTokens();
    window.dispatchEvent(new Event('kui:unauthorized'));
  } else if (response.status === 403) {
    window.dispatchEvent(new Event('kui:forbidden'));
  }

  return parseResponse<T>(response, isLoginRequest);
}

export const apiGet = <T>(path: string) => apiRequest<T>(path);
export const apiPost = <T>(path: string, body?: unknown) =>
  apiRequest<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) });
export const apiPatch = <T>(path: string, body: unknown) =>
  apiRequest<T>(path, { method: 'PATCH', body: JSON.stringify(body) });
export const apiPut = <T>(path: string, body: unknown) =>
  apiRequest<T>(path, { method: 'PUT', body: JSON.stringify(body) });
export const apiDelete = (path: string) => apiRequest<void>(path, { method: 'DELETE' });

export function apiUpload<T>(path: string, formData: FormData) {
  return apiRequest<T>(path, { method: 'POST', body: formData });
}

export async function apiDownload(path: string): Promise<string> {
  const headers = new Headers({ Accept: 'application/json, application/octet-stream' });
  const token = sessionStorage.getItem(ACCESS_TOKEN_KEY);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { headers, credentials: 'omit' });
  } catch {
    throw new ApiError('Unable to reach the KUI API. Check your connection and API URL.', 0);
  }
  if (response.status === 401) {
    clearTokens();
    window.dispatchEvent(new Event('kui:unauthorized'));
  } else if (response.status === 403) {
    window.dispatchEvent(new Event('kui:forbidden'));
  }
  if (!response.ok) {
    await parseResponse<unknown>(response);
    throw new ApiError('Unable to download this resource.', response.status);
  }
  if ((response.headers.get('content-type') || '').includes('application/json')) {
    const result = await response.json() as { data?: { download_url?: unknown } };
    if (typeof result.data?.download_url !== 'string') throw new ApiError('The API did not provide a download link.', response.status);
    return result.data.download_url;
  }
  return URL.createObjectURL(await response.blob());
}
