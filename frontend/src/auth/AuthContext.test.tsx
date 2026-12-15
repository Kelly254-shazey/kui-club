import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, cleanup } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider, useAuth } from './AuthContext'
import { clearAccessToken, getAccessToken } from '@/api/http'

function TestView() {
  const { user, can, signIn, signOut } = useAuth()
  return <><span>{user?.name ?? 'Guest'}</span><span>{can('admin') ? 'admin allowed' : 'admin denied'}</span><button onClick={() => void signIn('test@example.invalid','password')}>Sign in</button><button onClick={signOut}>Sign out</button></>
}
function setup() { const client = new QueryClient({ defaultOptions: { queries: { retry: false } } }); return render(<QueryClientProvider client={client}><AuthProvider><TestView /></AuthProvider></QueryClientProvider>) }
afterEach(() => { cleanup(); clearAccessToken(); vi.unstubAllGlobals() })

describe('real auth client', () => {
  it('uses the bearer token and Laravel effective permissions, and revokes on logout', async () => {
    const fetcher = vi.fn().mockImplementation(async (url: string) => {
      if (url.endsWith('/auth/login')) return new Response(JSON.stringify({ data: { access_token:'token', user:{ user_id:1, registration_no:'R1', email:'test@example.invalid', first_name:'Test', last_name:'User', display_name:'Test User', account_status:'active' } } }), { status:200 })
      if (url.endsWith('/rbac/my-access')) return new Response(JSON.stringify({ data:{ roles:[], permissions:[{ permission_key:'users.manage' }] } }), { status:200 })
      return new Response(JSON.stringify({ message:'Signed out' }), { status:200 })
    })
    vi.stubGlobal('fetch',fetcher);setup();fireEvent.click(screen.getByText('Sign in'))
    await screen.findByText('Test User');expect(screen.getByText('admin allowed')).toBeInTheDocument()
    expect(fetcher.mock.calls[1][1].headers.Authorization).toBe('Bearer token')
    fireEvent.click(screen.getByText('Sign out'));await screen.findByText('Guest');expect(getAccessToken()).toBe('')
    await waitFor(() => expect(fetcher.mock.calls.some(call => call[0].endsWith('/auth/logout'))).toBe(true))
  })
  it('sends the identifier field required by the development backend LoginRequest', async () => {
    const fetcher = vi.fn().mockImplementation(async (url: string) => {
      if (url.endsWith('/auth/login')) return new Response(JSON.stringify({ data: { access_token:'token', user:{ user_id:1, registration_no:'R1', email:'test@example.invalid', first_name:'Test', last_name:'User', display_name:'Test User', account_status:'active' } } }), { status:200 })
      if (url.endsWith('/rbac/my-access')) return new Response(JSON.stringify({ data:{ roles:[], permissions:[] } }), { status:200 })
      return new Response(JSON.stringify({ message:'ok' }), { status:200 })
    })
    vi.stubGlobal('fetch',fetcher);setup();fireEvent.click(screen.getByText('Sign in'))
    await screen.findByText('Test User')
    const loginCall = fetcher.mock.calls.find(call => String(call[0]).endsWith('/auth/login'))
    expect(loginCall).toBeDefined()
    expect(JSON.parse((loginCall as [string, RequestInit])[1].body as string)).toEqual({ identifier: 'test@example.invalid', password: 'password' })
  })
  it('does not authenticate if Laravel rejects the password', async () => {
    vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify({message:'Invalid email or password.'}),{status:401})))
    setup();fireEvent.click(screen.getByText('Sign in'));await waitFor(() => expect(screen.getByText('Guest')).toBeInTheDocument());expect(getAccessToken()).toBe('')
  })
})
