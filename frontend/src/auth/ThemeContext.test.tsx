import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ThemeProvider, useTheme } from './AuthContext'
import { ThemeToggle } from '@/components/ui/ThemeToggle'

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
  it('applies light mode to the document, body and browser chrome when the visible switch is used', () => {
    const meta = document.createElement('meta')
    meta.setAttribute('name', 'theme-color')
    document.head.appendChild(meta)
    render(<ThemeProvider><ThemeToggle /></ThemeProvider>)
    fireEvent.click(screen.getByRole('button', { name: 'Switch to light mode' }))
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(document.body.dataset.theme).toBe('light')
    expect(document.documentElement.style.colorScheme).toBe('light')
    expect(meta.content).toBe('#f5f6f7')
    expect(screen.getByText('Dark')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Switch to dark mode' }))
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(document.body.dataset.theme).toBe('dark')
    expect(meta.content).toBe('#071f2b')
    meta.remove()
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
