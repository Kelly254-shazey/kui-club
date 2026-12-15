import { afterEach, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { App } from '@/App'

function renderApp(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  return render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[path]}><App /></MemoryRouter></QueryClientProvider>)
}
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })
it('opens a fresh verification form after a successful registration', async () => {
  const fetcher = vi.fn().mockImplementation((url: string) => Promise.resolve(new Response(JSON.stringify(url.endsWith('/departments') ? { data: [{ department_id: 1, department_code: 'COM', department_name: 'Computer Science' }] } : { data: { account_status: 'pending_verification' } }), { status: url.endsWith('/departments') ? 200 : 201 })))
  vi.stubGlobal('fetch', fetcher); renderApp('/signup')
  const user = userEvent.setup()
  await user.type(screen.getByLabelText(/first name/i), 'Test')
  await user.type(screen.getByLabelText(/last name/i), 'Student')
  await user.type(screen.getByLabelText(/registration number/i), 'com/1234/25')
  await screen.findByText(/We will work out your department from it/i)
  await user.type(screen.getByLabelText(/university email/i), 'com123425@student.kibu.ac.ke')
  await user.type(screen.getByLabelText(/^password/i), 'test-password-123')
  await user.type(screen.getByLabelText(/confirm password/i), 'test-password-123')
  await user.click(screen.getByRole('button', { name: 'Create account' }))
  await user.click(await screen.findByRole('link', { name: 'Continue' }))
  expect(await screen.findByLabelText(/verification token/i)).toBeInTheDocument()
  expect(screen.queryByText(/Registration submitted/)).not.toBeInTheDocument()
})
it('offers a reset-token form after requesting a password reset', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ message: 'ok' }), { status: 200 })))
  renderApp('/forgot-password')
  const user = userEvent.setup()
  await user.type(screen.getByLabelText(/^Email/i), 'test@example.invalid')
  await user.click(screen.getByRole('button', { name: 'Forgot password' }))
  await user.click(await screen.findByRole('link', { name: 'Enter reset token' }))
  expect(await screen.findByLabelText(/reset token/i)).toBeInTheDocument()
})
