import { http } from './http'

export type DirectoryKind = 'resources' | 'projects' | 'ideas' | 'groups' | 'events'
export type RecordData = Record<string, unknown>
export interface DirectoryPage { items: RecordData[]; page: number; lastPage: number }

/** Laravel returns either an envelope containing a paginator or a resource paginator. */
export function parseDirectoryPage(payload: unknown): DirectoryPage {
  if (!payload || typeof payload !== 'object') throw new Error('Unexpected response from the server.')
  const root = payload as RecordData
  let page: RecordData = root
  if (root.data && !Array.isArray(root.data) && typeof root.data === 'object') page = root.data as RecordData
  if (!Array.isArray(page.data)) throw new Error('Unexpected paginated response from the server.')
  const meta = page.meta && typeof page.meta === 'object' ? page.meta as RecordData : page
  const current = Number(meta.current_page ?? 1)
  const last = Number(meta.last_page ?? 1)
  return { items: page.data as RecordData[], page: current, lastPage: last }
}

export async function listDirectory(kind: DirectoryKind, page: number): Promise<DirectoryPage> {
  return parseDirectoryPage(await http.get<unknown>(`/${kind}?page=${page}`))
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
