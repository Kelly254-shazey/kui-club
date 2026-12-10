import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { Button, IconButton } from './Button'

describe('Button', () => {
  it('renders a button that fires onClick', async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Save</Button>)
    await userEvent.click(screen.getByRole('button', { name: /save/i }))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('renders a link when `to` is set', () => {
    render(
      <MemoryRouter>
        <Button to="/resources">Resources</Button>
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: /resources/i })).toHaveAttribute('href', '/resources')
  })

  it('disables itself while loading and keeps the label', () => {
    render(<Button loading>Signing in</Button>)
    const button = screen.getByRole('button')
    expect(button).toBeDisabled()
    expect(button).toHaveTextContent('Signing in')
  })

  it('blocks pointer events when disabled with `to`', () => {
    render(
      <MemoryRouter>
        <Button to="/admin" disabled>
          Admin
        </Button>
      </MemoryRouter>,
    )
    expect(screen.getByRole('link')).toHaveAttribute('aria-disabled', 'true')
  })
})

describe('IconButton', () => {
  it('has an accessible name and triggers the handler', async () => {
    const onClick = vi.fn()
    render(<IconButton label="Close menu" onClick={onClick}>×</IconButton>)
    const button = screen.getByRole('button', { name: 'Close menu' })
    await userEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
  })
})
