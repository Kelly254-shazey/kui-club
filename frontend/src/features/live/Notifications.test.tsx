import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import Notifications from './Notifications'

afterEach(() => { cleanup(); vi.unstubAllGlobals() })
it('loads real notifications and sends a read request without a fabricated success', async () => {
  const fetcher = vi.fn().mockImplementation((_url: string, options: RequestInit) => Promise.resolve(new Response(JSON.stringify(options.method === 'PATCH' ? { message: 'ok' } : { data: { data: [{ notification_id: 3, title: 'Club event', body: 'A message', created_at: '2026-01-01', read_at: null }], current_page: 1, last_page: 1 } }), { status: 200 })))
  vi.stubGlobal('fetch', fetcher)
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><MemoryRouter><Notifications /></MemoryRouter></QueryClientProvider>)
  expect(await screen.findByText('Club event')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Mark read' }))
  await waitFor(() => expect(fetcher).toHaveBeenCalledWith('/api/v1/notifications/3/read', expect.objectContaining({ method: 'PATCH' })))
})
it('shows a server error instead of pretending a read succeeded', async () => {
  vi.stubGlobal('fetch', vi.fn().mockImplementation((_url: string, options: RequestInit) => Promise.resolve(new Response(JSON.stringify(options.method === 'PATCH' ? { message: 'Update rejected' } : { data: { data: [{ notification_id: 3, title: 'Club event', body: 'A message', created_at: '2026-01-01', read_at: null }], current_page: 1, last_page: 1 } }), { status: options.method === 'PATCH' ? 403 : 200 }))))
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><MemoryRouter><Notifications /></MemoryRouter></QueryClientProvider>)
  await userEvent.click(await screen.findByRole('button', { name: 'Mark read' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Update rejected')
  expect(screen.getByText(/Unread/)).toBeInTheDocument()
})
