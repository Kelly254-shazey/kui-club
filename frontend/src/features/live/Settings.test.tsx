import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import Settings from './Settings'

afterEach(() => { cleanup(); vi.unstubAllGlobals() })
it('loads settings and saves profile changes through Laravel', async () => {
  const profile = { data: { user: { first_name: 'Test', last_name: 'Student' }, profile: { bio: 'Old bio' }, preferences: { email_notifications_enabled: true, in_app_notifications_enabled: true, digest_frequency: 'daily', timezone_name: 'Africa/Nairobi' } } }
  const fetcher = vi.fn().mockImplementation((_url: string, options: RequestInit) => Promise.resolve(new Response(JSON.stringify(options.method === 'PATCH' ? { message: 'ok' } : profile), { status: 200 })))
  vi.stubGlobal('fetch', fetcher)
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><MemoryRouter><Settings /></MemoryRouter></QueryClientProvider>)
  const bio = await screen.findByLabelText('Bio')
  await userEvent.clear(bio); await userEvent.type(bio, 'New bio')
  await userEvent.click(screen.getByRole('button', { name: 'Save profile' }))
  await waitFor(() => expect(fetcher).toHaveBeenCalledWith('/api/v1/users/profile', expect.objectContaining({ method: 'PATCH', body: JSON.stringify({ first_name: 'Test', last_name: 'Student', bio: 'New bio' }) })))
  expect(await screen.findByRole('status')).toHaveTextContent('Profile saved.')
})
it('surfaces individual Laravel validation errors', async () => {
  const profile = { data: { user: { first_name: 'Test', last_name: 'Student' }, profile: null, preferences: { email_notifications_enabled: true, in_app_notifications_enabled: true, digest_frequency: 'daily', timezone_name: 'Africa/Nairobi' } } }
  vi.stubGlobal('fetch', vi.fn().mockImplementation((_url: string, options: RequestInit) => Promise.resolve(new Response(JSON.stringify(options.method === 'PATCH' ? { message: 'Invalid data', errors: { timezone_name: ['The timezone is invalid.'] } } : profile), { status: options.method === 'PATCH' ? 422 : 200 }))))
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><MemoryRouter><Settings /></MemoryRouter></QueryClientProvider>)
  const input = await screen.findByLabelText('Time zone')
  await userEvent.clear(input); await userEvent.type(input, 'Invalid/Zone')
  await userEvent.click(screen.getByRole('button', { name: 'Save preferences' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('The timezone is invalid.')
})
