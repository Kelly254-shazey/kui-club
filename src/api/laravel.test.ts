import { afterEach, describe, expect, it, vi } from 'vitest'
import { listDirectory, parseDirectoryPage, registerForEvent, requestGroupJoin, requestIdeaCollaboration } from './laravel'
import { clearAccessToken, setAccessToken } from './http'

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
