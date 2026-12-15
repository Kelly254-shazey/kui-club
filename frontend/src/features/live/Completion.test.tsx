import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { App } from '@/App'
import ResourceUpload from './ResourceUpload'
import AdminSettings from './AdminSettings'

// Keep the real providers, but present an authenticated admin to the router/guards.
vi.mock('@/auth/AuthContext', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/auth/AuthContext')>()
  return {
    ...actual,
    useAuth: () => ({
      isAuthenticated: true,
      isMember: false,
      can: () => true,
      user: {
        id: '1', name: 'Admin User', email: 'admin@example.invalid', regNo: '', department: '', year: '',
        roles: ['admin'], accountStatus: 'active', membership: 'none', skills: [], bio: '', joinedAt: '',
      },
      signIn: async () => ({ ok: true, home: '/admin' }),
      signOut: () => {},
    }),
  }
})

function wrap(element: React.ReactNode, path = '/') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[path]}>{element}</MemoryRouter></QueryClientProvider>)
}

function emptyResponse(url: string, options: RequestInit) {
  if (String(url).includes('/resources/categories')) {
    return new Response(JSON.stringify({ data: [{ category_id: 7, category_key: 'notes', category_name: 'Lecture notes' }] }), { status: 200 })
  }
  if (String(url).includes('/admin/settings') && (!options.method || options.method === 'GET')) {
    return new Response(JSON.stringify({ data: [{ setting_key: 'platform_name', setting_value: 'KUI Club', is_public: true }] }), { status: 200 })
  }
  if (options.method === 'POST' || options.method === 'PUT' || options.method === 'PATCH') {
    return new Response(JSON.stringify({ data: {} }), { status: 200 })
  }
  return new Response(JSON.stringify({ data: [] }), { status: 200 })
}

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks() })

it('submits a resource to POST /resources with a real category id and URL', async () => {
  const fetcher = vi.fn().mockImplementation((url: string, options: RequestInit) => Promise.resolve(emptyResponse(url, options)))
  vi.stubGlobal('fetch', fetcher)
  wrap(<ResourceUpload />)
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText(/Title/), 'Database systems notes')
  await user.selectOptions(await screen.findByLabelText(/Category/), '7')
  await user.type(screen.getByLabelText(/External URL/), 'https://example.invalid/notes.pdf')
  await user.click(screen.getByRole('button', { name: 'Submit resource' }))
  await waitFor(() => expect(fetcher).toHaveBeenCalledWith('/api/v1/resources', expect.objectContaining({ method: 'POST' })))
  const call = fetcher.mock.calls.find((c) => String(c[0]) === '/api/v1/resources')
  expect(call).toBeDefined()
  const body = JSON.parse(((call as [string, RequestInit])[1].body) as string)
  expect(body).toMatchObject({ category_id: 7, external_url: 'https://example.invalid/notes.pdf', title: 'Database systems notes' })
  expect(await screen.findByRole('status')).toHaveTextContent('Resource submitted')
})

it('loads site settings and writes a changed setting through PUT /admin/settings/{key}', async () => {
  const fetcher = vi.fn().mockImplementation((url: string, options: RequestInit) => Promise.resolve(emptyResponse(url, options)))
  vi.stubGlobal('fetch', fetcher)
  wrap(<AdminSettings />)
  const user = userEvent.setup()
  expect(await screen.findByText('KUI Club')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Edit this setting' }))
  const value = screen.getByLabelText(/Value/)
  await user.clear(value)
  await user.type(value, 'KUI Club Platform')
  await user.click(screen.getByRole('button', { name: 'Update setting' }))
  await waitFor(() => expect(fetcher).toHaveBeenCalledWith('/api/v1/admin/settings/platform_name', expect.objectContaining({ method: 'PUT' })))
})

it('shows honest, non-fabricated states for routes whose backend features are missing', async () => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  vi.stubGlobal('fetch', vi.fn().mockImplementation((url: string, options: RequestInit) => Promise.resolve(emptyResponse(url, options))))
  const cases: [string, RegExp][] = [
    ['/admin/payments', /Online payments are not open yet/i],
    ['/admin/audit', /there is no page for it yet/i],
    ['/search', /Search across everything is not ready yet/i],
    ['/discord', /has not opened its chat room here yet/i],
  ]
  for (const [path, expected] of cases) {
    const view = wrap(<App />, path)
    expect(await screen.findByText(expected)).toBeInTheDocument()
    expect(screen.getByText('Not available yet')).toBeInTheDocument()
    view.unmount()
  }
})
