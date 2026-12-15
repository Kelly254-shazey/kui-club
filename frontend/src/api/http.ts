import type { ApiError } from './types'

const BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '/api/v1'
const REFRESH_ENDPOINT = import.meta.env.VITE_AUTH_REFRESH_ENDPOINT as string | undefined

/** Fired on `window` when the session cannot be recovered. */
export const UNAUTHORIZED_EVENT = 'kui:unauthorized'

export class HttpError extends Error {
  status: number
  code?: string
  details?: Record<string, string[]>
  constructor(message: string, status: number, code?: string, details?: Record<string, string[]>) {
    super(message)
    this.name = 'HttpError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export function formatHttpError(error: unknown, fallback: string): string {
  if (error instanceof HttpError && error.details) {
    const messages = Object.values(error.details).flat().filter((value): value is string => typeof value === 'string' && value.length > 0)
    if (messages.length) return [...new Set(messages)].join(' ')
  }
  return error instanceof Error ? error.message : fallback
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown
  timeoutMs?: number
  signal?: AbortSignal
  /** Set by the 401 retry so a second 401 is final and cannot loop. */
  _retried?: boolean
}

let accessToken = ''

export function setAccessToken(token: string) {
  accessToken = token
}

export function clearAccessToken() {
  accessToken = ''
}

export function getAccessToken() {
  return accessToken
}

let csrfToken = ''
export function setCsrfToken(token: string) {
  csrfToken = token
}

let refreshInFlight: Promise<boolean> | null = null

async function tryRefresh(): Promise<boolean> {
  if (!REFRESH_ENDPOINT) return false
  if (refreshInFlight) return refreshInFlight

  refreshInFlight = (async () => {
    try {
      const response = await fetch(REFRESH_ENDPOINT, {
        method: 'POST',
        credentials: 'include',
        headers: { Accept: 'application/json' },
      })
      if (!response.ok) return false
      const payload = await response.json().catch(() => null)
      const next = payload?.token ?? payload?.access_token
      if (typeof next === 'string' && next) setAccessToken(next)
      return true
    } catch {
      return false
    } finally {
      refreshInFlight = null
    }
  })()

  return refreshInFlight
}

function reportUnauthorized() {
  clearAccessToken()
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, timeoutMs = 15000, headers, _retried, ...rest } = options
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), timeoutMs)
  rest.signal?.addEventListener('abort', () => controller.abort())

  try {
    const response = await fetch(`${BASE_URL}${path}`, {
      ...rest,
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        // Let the browser set the multipart boundary for file uploads.
        ...(body !== undefined && !isForm ? { 'Content-Type': 'application/json' } : {}),
        ...(csrfToken ? { 'X-XSRF-TOKEN': csrfToken } : {}),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
      signal: controller.signal,
    })

    if (response.status === 204) {
      return undefined as T
    }

    const payload = await response.json().catch(() => null)

    if (!response.ok) {
      if (response.status === 401 && !_retried) {
        const recovered = await tryRefresh()
        if (recovered) return request<T>(path, { ...options, _retried: true })
        reportUnauthorized()
      }

      if (response.status === 401 && _retried) reportUnauthorized()

      const apiError: ApiError = {
        status: response.status,
        message: payload?.message ?? fallbackMessage(response.status),
        code: payload?.code ?? payload?.error,
        details: payload?.errors,
      }
      throw new HttpError(apiError.message, apiError.status, apiError.code, apiError.details)
    }

    return payload as T
  } catch (error) {
    if (error instanceof HttpError) throw error
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new HttpError('The request took too long. Check your connection and try again.', 0, 'TIMEOUT')
    }
    throw new HttpError(
      'We could not reach the server. Check your connection and try again.',
      0,
      'NETWORK_ERROR',
    )
  } finally {
    clearTimeout(timeout)
  }
}

function fallbackMessage(status: number): string {
  switch (status) {
    case 401:
      return 'Your session has expired. Please sign in again.'
    case 403:
      return 'You do not have permission to do that.'
    case 404:
      return 'We could not find that.'
    case 409:
      return 'This changed while you were working. Refresh and try again.'
    case 422:
      return 'Please check the highlighted fields.'
    case 429:
      return 'You are doing that a little too fast. Wait a moment and try again.'
    default:
      return status >= 500 ? 'Something went wrong on our side. Please try again.' : 'Request failed.'
  }
}

export const http = {
  get: <T>(path: string, options?: RequestOptions) => request<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'POST', body }),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'PATCH', body }),
  delete: <T>(path: string, options?: RequestOptions) => request<T>(path, { ...options, method: 'DELETE' }),
  /** Multipart submission. Laravel validates `file` uploads on these endpoints. */
  form: <T>(method: 'POST' | 'PUT' | 'PATCH', path: string, data: FormData, options?: RequestOptions) =>
    request<T>(path, { ...options, method, body: data }),
}

export { BASE_URL }
