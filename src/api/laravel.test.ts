import { afterEach, describe, expect, it, vi } from 'vitest'
import { asList, listDirectory, parseDirectoryPage, parsePage, registerForEvent, requestGroupJoin, requestIdeaCollaboration, unwrap } from './laravel'
import { clearAccessToken, http, setAccessToken } from './http'

afterEach(() => { vi.unstubAllGlobals(); clearAccessToken() })
describe('Laravel response and request contracts', () => {
  it('reads Laravel paginator nested in a JSON envelope', () => {
    expect(parseDirectoryPage({ data: { data: [{ group_id: 4 }], current_page: 2, last_page: 3 } })).toEqual({ items: [{ group_id: 4 }], page: 2, lastPage: 3 })
  })
  it('reads Laravel resource collections with top-level metadata', () => {
    expect(parseDirectoryPage({ data: [{ id: 3 }], meta: { current_page: 1, last_page: 2 } })).toEqual({ items: [{ id: 3 }], page: 1, lastPage: 2 })
  })
  it('rejects invalid response shapes rather than returning an empty list', () => {
    expect(() => parseDirectoryPage({ data: {} })).toThrow()
  })
  it('requests a real paginated public endpoint', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: { data: [], current_page: 2, last_page: 3 } }), { status: 200 }))
    vi.stubGlobal('fetch', fetcher)
    expect((await listDirectory('resources', 2)).page).toBe(2)
    expect(fetcher.mock.calls[0][0]).toBe('/api/v1/resources?page=2')
  })
  it('sends backend request payloads with bearer authentication', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: { status: 'pending', request_status: 'pending', registration_status: 'registered' } }), { status: 201 }))
    vi.stubGlobal('fetch', fetcher); setAccessToken('test-token')
    await requestGroupJoin('7', 'Hello'); await requestIdeaCollaboration('8', 'Help'); await registerForEvent('9')
    expect(fetcher.mock.calls.map(c => c[0])).toEqual(['/api/v1/groups/7/join-requests', '/api/v1/ideas/8/request-collaboration', '/api/v1/events/9/register'])
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({ message: 'Hello' })
    expect(JSON.parse(fetcher.mock.calls[1][1].body)).toEqual({ request_message: 'Help' })
    expect(fetcher.mock.calls[0][1].headers.Authorization).toBe('Bearer test-token')
  })
})
it('rejects a malformed group detail instead of presenting an empty record', async () => {
  const { getDirectoryItem } = await import('./laravel')
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: {} }), { status: 200 })))
  await expect(getDirectoryItem('groups', '1')).rejects.toThrow('Unexpected detail response')
})

it('reads the ApiResponse::paginatedPaginator envelope used by the development backend', () => {
  expect(parsePage({ success: true, data: [{ content_report_id: 1 }], meta: { pagination: { current_page: 2, last_page: 4, total: 31 } } }))
    .toEqual({ items: [{ content_report_id: 1 }], page: 2, lastPage: 4 })
})

it('reads a named collection and unwraps the data envelope', () => {
  const payload = { success: true, data: { groups: [{ group_id: 2 }] } }
  expect(unwrap<{ groups: unknown[] }>(payload)).toEqual({ groups: [{ group_id: 2 }] })
  expect(asList(payload)).toEqual([{ group_id: 2 }])
})

it('sends multipart uploads without a JSON content type', async () => {
  const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: { publication_status: 'pending_review' } }), { status: 201 }))
  vi.stubGlobal('fetch', fetcher)
  const form = new FormData()
  form.append('file', new File(['hello'], 'notes.pdf', { type: 'application/pdf' }))
  await http.form('POST', '/resources', form)
  const options = fetcher.mock.calls[0][1] as RequestInit
  expect(options.method).toBe('POST')
  expect(options.body).toBe(form)
  expect((options.headers as Record<string, string>)['Content-Type']).toBeUndefined()
})
