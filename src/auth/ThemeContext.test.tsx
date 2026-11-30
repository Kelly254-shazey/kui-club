import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ThemeProvider, useTheme } from './AuthContext'

function ThemeProbe() {
  const { theme, toggleTheme } = useTheme()
  return <button onClick={toggleTheme}>{theme}</button>
}
beforeEach(() => { localStorage.clear(); delete document.documentElement.dataset.theme })
afterEach(() => { cleanup(); localStorage.clear(); vi.restoreAllMocks() })
describe('theme selection', () => {
  it('defaults to dark when there is no saved preference', () => {
    render(<ThemeProvider><ThemeProbe /></ThemeProvider>)
    expect(screen.getByRole('button', { name: 'dark' })).toBeInTheDocument()
    expect(document.documentElement.dataset.theme).toBe('dark')
  })
  it('allows light and remembers the explicit choice on remount', () => {
    const view = render(<ThemeProvider><ThemeProbe /></ThemeProvider>)
    fireEvent.click(screen.getByRole('button', { name: 'dark' }))
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(localStorage.getItem('kui-theme')).toBe('light')
    view.unmount()
    render(<ThemeProvider><ThemeProbe /></ThemeProvider>)
    expect(screen.getByRole('button', { name: 'light' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'light' }))
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('kui-theme')).toBe('dark')
  })
  it('uses dark when a saved preference is invalid or storage is blocked', () => {
    localStorage.setItem('kui-theme', 'invalid')
    const view = render(<ThemeProvider><ThemeProbe /></ThemeProvider>)
    expect(screen.getByRole('button', { name: 'dark' })).toBeInTheDocument()
    view.unmount()
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked') })
    render(<ThemeProvider><ThemeProbe /></ThemeProvider>)
    expect(screen.getByRole('button', { name: 'dark' })).toBeInTheDocument()
  })
})
