import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Landing from './Landing'

const auth = vi.hoisted(() => ({ isAuthenticated: false }))
vi.mock('@/auth/AuthContext', () => ({ useAuth: () => auth }))
afterEach(() => { cleanup(); auth.isAuthenticated = false })

it('immediately explains the club and directs new students to registration and real resources', () => {
  render(<MemoryRouter><Landing /></MemoryRouter>)
  expect(screen.getByText(/KUI Informatics Club/)).toHaveTextContent('Kibabii University')
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Learn tech. Build together.')
  expect(screen.getByText(/community for students/)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Join the club' })).toHaveAttribute('href', '/signup')
  expect(screen.getByRole('link', { name: 'Explore resources' })).toHaveAttribute('href', '/resources')
  expect(screen.getByText(/Register with your Kibabii student email/)).toBeInTheDocument()
})

it('takes signed-in visitors to their dashboard rather than registration', () => {
  auth.isAuthenticated = true
  render(<MemoryRouter><Landing /></MemoryRouter>)
  expect(screen.getByRole('link', { name: 'Go to dashboard' })).toHaveAttribute('href', '/dashboard')
  expect(screen.queryByRole('link', { name: 'Join the club' })).not.toBeInTheDocument()
})
