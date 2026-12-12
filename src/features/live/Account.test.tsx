import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Account from './Account'

afterEach(() => { cleanup(); vi.unstubAllGlobals() })
function renderRegister() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><MemoryRouter><Account mode="register" /></MemoryRouter></QueryClientProvider>)
}
const departments = { data: [
  { department_id: 2, department_code: 'COM', department_name: 'Computer Science' },
  { department_id: 3, department_code: 'BIT', department_name: 'IT' },
  { department_id: 4, department_code: 'OTHERS', department_name: 'Others' },
] }

it('auto-selects the matching department for COM, BIT and other prefixes', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(departments), { status: 200 })))
  renderRegister()
  const user = userEvent.setup()
  const registration = screen.getByLabelText(/Registration number/)
  await user.type(registration, 'COM/1234/25')
  expect(await screen.findByText('Category: Computer Science')).toBeInTheDocument()
  expect(screen.getByRole('combobox')).toHaveValue('2')
  await user.clear(registration); await user.type(registration, 'bit/1234/25')
  expect(screen.getByText('Category: IT')).toBeInTheDocument()
  expect(screen.getByRole('combobox')).toHaveValue('3')
  await user.clear(registration); await user.type(registration, 'xyz/1234/25')
  expect(screen.getByText('Category: Others')).toBeInTheDocument()
  expect(screen.getByRole('combobox')).toHaveValue('4')
})

it('sends the department_id required by the development backend RegisterRequest', async () => {
  const fetcher = vi.fn().mockImplementation((url: string) => Promise.resolve(new Response(JSON.stringify(url.endsWith('/departments') ? departments : { message: 'Registration submitted' }), { status: url.endsWith('/departments') ? 200 : 201 })))
  vi.stubGlobal('fetch', fetcher); renderRegister()
  const user = userEvent.setup()
  await user.type(screen.getByLabelText(/First name/), 'Test')
  await user.type(screen.getByLabelText(/Last name/), 'Student')
  await user.type(screen.getByLabelText(/Registration number/), 'xyz/1234/25')
  await screen.findByText('Category: Others')
  await user.type(screen.getByLabelText(/University email/), 'xyz123425@student.kibu.ac.ke')
  await user.type(screen.getByLabelText(/^Password/), 'test-password-123')
  await user.type(screen.getByLabelText(/Confirm password/), 'test-password-123')
  await user.click(screen.getByRole('button', { name: 'Create account' }))
  await waitFor(() => expect(fetcher).toHaveBeenCalledWith('/api/v1/auth/register', expect.objectContaining({ method: 'POST' })))
  const call = fetcher.mock.calls.find((c) => String(c[0]).endsWith('/auth/register'))
  expect(call).toBeDefined()
  const request = (call as [string, RequestInit])[1]
  expect(JSON.parse(request.body as string)).toMatchObject({ department_id: 4, registration_no: 'xyz/1234/25' })
  expect(await screen.findByText(/Registration submitted/)).toBeInTheDocument()
})

it('lets an administrator-selected department override the preview', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(departments), { status: 200 })))
  renderRegister()
  const user = userEvent.setup()
  await screen.findByRole('combobox')
  await user.type(screen.getByLabelText(/Registration number/), 'com/1234/25')
  await screen.findByText('Category: Computer Science')
  await user.selectOptions(screen.getByRole('combobox'), '3')
  expect(screen.getByRole('combobox')).toHaveValue('3')
})

it('blocks a category that is not configured on the server', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: [departments.data[0]] }), { status: 200 })))
  renderRegister()
  await userEvent.type(screen.getByLabelText(/Registration number/), 'xyz/1234/25')
  expect(await screen.findByText(/category is not configured/i)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Create account' })).toBeDisabled()
})

it('does not offer registration if no eligible departments are configured', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: [] }), { status: 200 })))
  renderRegister()
  expect(await screen.findByText(/registration is unavailable/i)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Create account' })).toBeDisabled()
})

it('blocks submission while the required department list cannot load', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network unavailable')))
  renderRegister()
  expect(await screen.findByText(/Could not load departments/)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Create account' })).toBeDisabled()
})

it('requests a replacement verification token without exposing account status', async () => {
  const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ message: 'If your account needs verification, check your email for instructions.' }), { status: 200 }))
  vi.stubGlobal('fetch', fetcher)
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><MemoryRouter><Account mode="resend" /></MemoryRouter></QueryClientProvider>)
  const user = userEvent.setup()
  await user.type(screen.getByLabelText(/Email/), 'test@example.invalid')
  await user.click(screen.getByRole('button', { name: 'Resend verification' }))
  expect(await screen.findByRole('status')).toHaveTextContent('If your account needs verification')
  expect(fetcher).toHaveBeenCalledWith('/api/v1/auth/resend-verification', expect.objectContaining({ method: 'POST' }))
})

it('shows password confirmation errors before sending registration', async () => {
  const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify(departments), { status: 200 }))
  vi.stubGlobal('fetch', fetcher); renderRegister()
  const user = userEvent.setup()
  await user.type(screen.getByLabelText(/First name/), 'Test')
  await user.type(screen.getByLabelText(/Last name/), 'Student')
  await user.type(screen.getByLabelText(/Registration number/), 'com/1234/25')
  await screen.findByText('Category: Computer Science')
  await user.type(screen.getByLabelText(/University email/), 'com123425@student.kibu.ac.ke')
  await user.type(screen.getByLabelText(/^Password/), 'test-password-123')
  await user.type(screen.getByLabelText(/Confirm password/), 'different-password')
  await user.click(screen.getByRole('button', { name: 'Create account' }))
  expect(screen.getByRole('alert')).toHaveTextContent('Passwords do not match')
  expect(fetcher).toHaveBeenCalledTimes(1)
})
