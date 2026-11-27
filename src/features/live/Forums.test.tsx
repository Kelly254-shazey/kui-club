import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ForumDetail, ForumList } from './Forums'

vi.mock('@/auth/AuthContext', () => ({ useAuth: () => ({ isAuthenticated: true, can: () => true }) }))
afterEach(() => { cleanup(); vi.unstubAllGlobals() })
function wrap(element: React.ReactNode, path = '/forums') {
  return <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter initialEntries={[path]}><Routes><Route path="/forums" element={element} /><Route path="/forums/:id" element={element} /></Routes></MemoryRouter></QueryClientProvider>
}
it('loads discussions from the backend', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: { data: [{ thread_id: 2, thread_title: 'Actual discussion', thread_description: null, author: 'Member' }], current_page: 1, last_page: 1 } }), { status: 200 })))
  render(wrap(<ForumList />))
  expect(await screen.findByRole('link', { name: 'Actual discussion' })).toHaveAttribute('href', '/forums/2')
})
it('displays a failed reply without showing success', async () => {
  vi.stubGlobal('fetch', vi.fn().mockImplementation((_url: string, opts: RequestInit) => Promise.resolve(new Response(JSON.stringify(opts.method === 'POST' ? { message: 'Reply denied' } : { data: { data: [], current_page: 1, last_page: 1 } }), { status: opts.method === 'POST' ? 403 : 200 }))))
  render(wrap(<ForumDetail />, '/forums/2'))
  await userEvent.type(await screen.findByLabelText(/your reply/i), 'Test reply')
  await userEvent.click(screen.getByRole('button', { name: 'Submit reply' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Reply denied')
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
})
