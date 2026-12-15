import { afterEach, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { DirectoryDetail } from './Directory'

vi.mock('@/auth/AuthContext', () => ({ useAuth: () => ({ isAuthenticated: false }) }))
afterEach(() => vi.unstubAllGlobals())
it('does not request an authenticated project detail while signed out', () => {
  const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher)
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/projects/12']}><Routes><Route path="/projects/:id" element={<DirectoryDetail kind="projects" />} /></Routes></MemoryRouter></QueryClientProvider>)
  expect(screen.getByRole('link', { name: 'Sign in to view projects' })).toHaveAttribute('href', '/signin')
  expect(fetcher).not.toHaveBeenCalled()
})
