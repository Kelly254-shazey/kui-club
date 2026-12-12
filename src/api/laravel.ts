import { http } from './http'

export type DirectoryKind = 'resources' | 'projects' | 'ideas' | 'groups' | 'events'
export type RecordData = Record<string, unknown>
export interface DirectoryPage<T = RecordData> { items: T[]; page: number; lastPage: number }

/** Unwrap the `{ success, message, data }` envelope used by the Laravel API. */
export function unwrap<T = unknown>(payload: unknown): T {
  if (payload && typeof payload === 'object' && 'data' in (payload as RecordData)) {
    return (payload as { data: T }).data
  }
  return payload as T
}

/** Read a list out of an envelope, a Laravel paginator, or a plain array. */
export function asList<T = RecordData>(payload: unknown): T[] {
  const data = unwrap<unknown>(payload)
  if (Array.isArray(data)) return data as T[]
  if (data && typeof data === 'object' && Array.isArray((data as RecordData).data)) {
    return (data as { data: T[] }).data
  }
  // Some endpoints nest the collection under a named key (e.g. notifications).
  if (data && typeof data === 'object') {
    for (const value of Object.values(data as RecordData)) {
      if (Array.isArray(value)) return value as T[]
    }
  }
  throw new Error('Unexpected response from the server.')
}

/**
 * The development backend uses three pagination shapes:
 *  - `{ data: T[], meta: { pagination: { current_page, last_page } } }` (ApiResponse::paginatedPaginator)
 *  - `{ data: { data: T[], current_page, last_page } }` (Laravel resource collections)
 *  - `{ data: T[] }` (a plain list, one page)
 * This normalises all of them without inventing data when the shape is wrong.
 */
export function parsePage<T = RecordData>(payload: unknown): DirectoryPage<T> {
  if (!payload || typeof payload !== 'object') throw new Error('Unexpected response from the server.')
  const root = payload as RecordData
  const outer = unwrap<unknown>(root)
  const inner = outer && typeof outer === 'object' && !Array.isArray(outer) ? (outer as RecordData) : null
  const items = Array.isArray(outer)
    ? (outer as T[])
    : inner && Array.isArray(inner.data)
      ? (inner.data as T[])
      : null
  if (!items) throw new Error('Unexpected paginated response from the server.')

  const meta = (value: unknown): RecordData => {
    if (!value || typeof value !== 'object') return {}
    const object = value as RecordData
    const nested = object.meta && typeof object.meta === 'object' ? (object.meta as RecordData) : null
    const pagination = nested?.pagination && typeof nested.pagination === 'object'
      ? (nested.pagination as RecordData)
      : nested
    return { ...object, ...(pagination ?? {}) }
  }
  const info = { ...meta(root), ...meta(outer), ...(inner ? meta(inner) : {}) }
  const page = Number(info.current_page ?? info.page ?? 1)
  const lastPage = Number(info.last_page ?? info.lastPage ?? 1)
  return {
    items,
    page: Number.isFinite(page) && page > 0 ? page : 1,
    lastPage: Number.isFinite(lastPage) && lastPage > 0 ? lastPage : 1,
  }
}

/** Backwards-compatible name used by the directory screens. */
export const parseDirectoryPage = parsePage

export async function listDirectory(kind: DirectoryKind, page: number): Promise<DirectoryPage> {
  return parsePage(await http.get<unknown>(`/${kind}?page=${page}`))
}
export async function getDirectoryItem(kind: DirectoryKind, id: string): Promise<RecordData> {
  const result = await http.get<{ data: RecordData }>(`/${kind}/${encodeURIComponent(id)}`)
  if (!result.data || typeof result.data !== 'object' || Array.isArray(result.data)) throw new Error('Unexpected response from the server.')
  const item = kind === 'groups' ? result.data.group : result.data
  if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('Unexpected detail response from the server.')
  return item as RecordData
}
export async function registerForEvent(id: string) {
  return http.post<{ data: { event_registration_id: number; registration_status: string } }>(`/events/${encodeURIComponent(id)}/register`)
}
export async function requestGroupJoin(id: string, message: string) {
  return http.post<{ data: { status: string } }>(`/groups/${encodeURIComponent(id)}/join-requests`, { message })
}
export async function requestIdeaCollaboration(id: string, message: string) {
  return http.post<{ data: { request_status: string } }>(`/ideas/${encodeURIComponent(id)}/request-collaboration`, { request_message: message })
}

/** Shared helpers for the screens added in this completion pass. */
export function text(value: unknown): string {
  return typeof value === 'string' || typeof value === 'number' ? String(value) : ''
}
export function time(value: unknown): string {
  const raw = text(value)
  if (!raw) return ''
  const date = new Date(raw)
  return Number.isNaN(date.getTime())
    ? raw
    : date.toLocaleString('en-KE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Nairobi' }) + ' EAT'
}
