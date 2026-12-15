import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { App } from '@/App'
import { INTENTS, answer, greeting, guideSuggestions, isNoMatch, type GuideIdentity } from '@/features/assistant/guide'

const auth = vi.hoisted(() => ({
  current: {
    isAuthenticated: true,
    isMember: false,
    can: () => true,
    user: {
      id: '1', name: 'Admin User', email: 'admin@example.invalid', regNo: '', department: '', year: '',
      roles: ['admin'], accountStatus: 'active', membership: 'none', skills: [], bio: '', joinedAt: '',
    },
    signIn: async () => ({ ok: true, home: '/admin' }),
    signOut: () => {},
  } as Record<string, unknown>,
}))

vi.mock('@/auth/AuthContext', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/auth/AuthContext')>()
  return { ...actual, useAuth: () => auth.current }
})

function LocationProbe() {
  const location = useLocation()
  return <span data-testid="current-path">{location.pathname}</span>
}

function stub(url: string) {
  if (url.includes('/users/profile')) return { data: {
    user: { display_name: 'Admin User', first_name: 'Admin', last_name: 'User', email: 'admin@example.invalid', registration_no: 'COM/1234/25', account_status: 'active' },
    department: null, profile: { bio: null },
    preferences: { email_notifications_enabled: true, in_app_notifications_enabled: true, digest_frequency: 'daily', timezone_name: 'Africa/Nairobi' },
  } }
  if (url.includes('/departments')) return { data: [{ department_id: 1, department_code: 'COM', department_name: 'Computer Science' }] }
  if (url.includes('/admin/dashboard')) return { data: { active_users: 3, upcoming_events: 2 } }
  if (url.includes('/resources/categories')) return { data: [{ category_id: 7, category_key: 'notes', category_name: 'Lecture notes' }] }
  if (url.includes('/admin/settings') && !url.includes('/feature-flags')) return { data: [{ setting_key: 'platform_name', setting_value: 'KUI Club' }] }
  if (url.includes('/membership/plans')) return { data: [] }
  return { data: [], meta: { pagination: { current_page: 1, last_page: 1 } } }
}

function wrap(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <LocationProbe />
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const ROUTES = [
  '/', '/resources', '/projects', '/groups', '/events', '/ideas', '/forums', '/discord',
  '/discord/recordings', '/search', '/signin', '/signup', '/verify-email',
  '/resend-verification', '/forgot-password', '/reset-password', '/pending-approval',
  '/dashboard', '/resources/upload', '/projects/new', '/notifications', '/membership',
  '/profile', '/settings', '/moderation', '/my/reports', '/admin', '/admin/users',
  '/admin/payments', '/admin/reports', '/admin/events', '/admin/audit', '/admin/settings',
  '/403', '/offline', '/sign-up', '/sign-in', '/library/upload', '/admin/roles',
  '/moderation/queue', '/moderation/appeals',
  '/resources/1', '/resources/1', '/projects/1', '/projects/1/edit', '/groups/1',
  '/groups/1/manage', '/events/1', '/ideas/1', '/forums/1',
]
const PATTERNS = [
  /^\/resources\/\d+$/, /^\/projects\/\d+$/, /^\/projects\/\d+\/edit$/,
  /^\/groups\/\d+$/, /^\/groups\/\d+\/manage$/, /^\/events\/\d+$/,
  /^\/ideas\/\d+$/, /^\/forums\/\d+$/,
]

function resolves(path: string): boolean {
  const clean = path.split('?')[0].split('#')[0] || '/'
  return ROUTES.includes(clean) || PATTERNS.some((pattern) => pattern.test(clean))
}

const FORBIDDEN = [
  /Laravel/i, /\/api\//i, /endpoint/i, /backend/i, /sp_[a-z]/i, /v_[a-z]/i,
  /scan_status/i, /quarantin/i, /simulat/i, /invent/i, /routes\/api/i,
  /RBAC/i, /user_role_id/i, /department_id/i, /Not connected yet/i,
  /read-all/i, /permission:/i, /Current platform statistics/i,
  /Activity and personal statistics/i, /read-only audit data/i,
]

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.dataset.theme = ''
})

it('every route opens without broken or robotic copy', async () => {
  vi.stubGlobal('fetch', vi.fn().mockImplementation((url: string) =>
    Promise.resolve(new Response(JSON.stringify(stub(String(url))), { status: 200 }))))
  const paths = [
    '/', '/resources', '/resources/1', '/projects', '/projects/1', '/groups', '/groups/1',
    '/events', '/events/1', '/ideas', '/ideas/1', '/forums', '/forums/1', '/discord',
    '/discord/recordings', '/search', '/dashboard', '/resources/upload', '/projects/new',
    '/projects/1/edit', '/notifications', '/membership', '/profile', '/settings',
    '/moderation', '/my/reports', '/groups/1/manage', '/admin', '/admin/users',
    '/admin/payments', '/admin/reports', '/admin/events', '/admin/audit', '/admin/settings',
  ]
  for (const path of paths) {
    const view = wrap(path)
    await waitFor(() => expect(document.body.textContent?.length ?? 0).toBeGreaterThan(30))
    // Give lazy route chunks a moment to replace the loading fallback.
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 60)) })
    const text = document.body.textContent ?? ''
    for (const pattern of FORBIDDEN) expect(text, `${path} contains "${pattern}"`).not.toMatch(pattern)
    expect(screen.getByTestId('current-path')).toBeInTheDocument()
    view.unmount()
  }
})

it('every visible navigation link leads to a real page', async () => {
  vi.stubGlobal('fetch', vi.fn().mockImplementation((url: string) =>
    Promise.resolve(new Response(JSON.stringify(stub(String(url))), { status: 200 }))))
  for (const start of ['/', '/dashboard', '/admin']) {
    const view = wrap(start)
    await waitFor(() => expect(document.querySelectorAll('a').length).toBeGreaterThan(2))
    const hrefs = Array.from(document.querySelectorAll<HTMLAnchorElement>('a[href^="/"]'))
      .map((a) => a.getAttribute('href') ?? '')
      .filter(Boolean)
    expect(hrefs.length).toBeGreaterThan(2)
    for (const href of hrefs) expect(resolves(href), `broken link on ${start}: ${href}`).toBe(true)
    view.unmount()
  }
})

it('the guide answers every chip it offers and points only to real pages', () => {
  const identities: GuideIdentity[] = [
    { name: null, signedIn: false, isAdmin: false },
    { name: 'Brian', signedIn: true, isAdmin: false },
    { name: 'Dr. Grace', signedIn: true, isAdmin: true },
  ]
  for (const identity of identities) {
    const suggestions = guideSuggestions(identity)
    expect(suggestions.length).toBeGreaterThanOrEqual(8)
    for (const suggestion of suggestions) {
      const reply = answer(suggestion, identity)
      expect(isNoMatch(reply), `guide gave up on "${suggestion}"`).toBe(false)
      for (const action of reply.actions ?? []) {
        expect(resolves(action.to), `guide links to a missing page: ${action.to}`).toBe(true)
      }
    }
    for (const intent of INTENTS) {
      const reply = intent.reply(identity)
      for (const action of reply.actions ?? []) {
        expect(resolves(action.to), `${intent.id} links to a missing page: ${action.to}`).toBe(true)
      }
    }
    expect(greeting(identity).text.length).toBeGreaterThan(10)
  }
})

it('switching theme from the app shell changes the page theme', async () => {
  vi.stubGlobal('fetch', vi.fn().mockImplementation((url: string) =>
    Promise.resolve(new Response(JSON.stringify(stub(String(url))), { status: 200 }))))
  wrap('/dashboard')
  const toggle = await screen.findByRole('button', { name: 'Switch to light mode' })
  fireEvent.click(toggle)
  await waitFor(() => expect(document.documentElement.dataset.theme).toBe('light'))
  expect(document.body.dataset.theme).toBe('light')
  expect(await screen.findByRole('button', { name: 'Switch to dark mode' })).toBeInTheDocument()
})
