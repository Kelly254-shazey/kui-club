import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import Notifications from './Notifications'

const inbox = {
  data: {
    notifications: [{ notification_id: 3, title: 'Club event', body: 'A message', created_at: '2026-01-01', read_at: null }],
    unread_count: 1,
  },
  meta: { pagination: { current_page: 1, last_page: 1 } },
}
const preferences = { data: { preferences: [] } }

function response(url: string, options: RequestInit) {
  if (url.includes('/notifications/preferences')) return new Response(JSON.stringify(preferences), { status: 200 })
  if (options.method === 'POST') return new Response(JSON.stringify({ data: { updated_count: 1 } }), { status: 200 })
  return new Response(JSON.stringify(inbox), { status: 200 })
}

function wrap() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}><MemoryRouter><Notifications /></MemoryRouter></QueryClientProvider>)
}

afterEach(() => { cleanup(); vi.unstubAllGlobals() })

it('loads the Laravel notification envelope and marks all read through POST /notifications/read-all', async () => {
  const fetcher = vi.fn().mockImplementation((url: string, options: RequestInit) => Promise.resolve(response(url, options)))
  vi.stubGlobal('fetch', fetcher)
  wrap()
  expect(await screen.findByText('Club event')).toBeInTheDocument()
  expect(screen.getByText(/1 unread/)).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Mark all read' }))
  await waitFor(() => expect(fetcher).toHaveBeenCalledWith('/api/v1/notifications/read-all', expect.objectContaining({ method: 'POST' })))
  expect(await screen.findByRole('status')).toHaveTextContent('All notifications marked as read.')
})

it('shows a server error instead of pretending the read succeeded', async () => {
  const fetcher = vi.fn().mockImplementation((url: string, options: RequestInit) => {
    if (url.includes('/notifications/preferences')) return Promise.resolve(new Response(JSON.stringify(preferences), { status: 200 }))
    if (options.method === 'POST') return Promise.resolve(new Response(JSON.stringify({ message: 'Update rejected' }), { status: 403 }))
    return Promise.resolve(new Response(JSON.stringify(inbox), { status: 200 }))
  })
  vi.stubGlobal('fetch', fetcher)
  wrap()
  await userEvent.click(await screen.findByRole('button', { name: 'Mark all read' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Update rejected')
  expect(screen.getByText(/Unread/)).toBeInTheDocument()
})

it('does not offer a single-notification read control when it is not available', async () => {
  vi.stubGlobal('fetch', vi.fn().mockImplementation((url: string, options: RequestInit) => Promise.resolve(response(url, options))))
  wrap()
  await screen.findByText('Club event')
  expect(screen.queryByRole('button', { name: 'Mark read' })).not.toBeInTheDocument()
  expect(screen.getByText(/Marking a single message as read is coming later/i)).toBeInTheDocument()
})
