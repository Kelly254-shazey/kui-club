import { expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { CommandPaletteProvider, useCommandPalette } from './CommandPalette'

function Open() { const { openSearch } = useCommandPalette(); return <button onClick={openSearch}>Open navigation</button> }
it('filters only navigation links and does not present unavailable search as real results', async () => {
  const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher)
  render(<MemoryRouter><CommandPaletteProvider><Open /></CommandPaletteProvider></MemoryRouter>)
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: 'Open navigation' }))
  expect(screen.getByText(/Searching inside content is coming soon/)).toBeInTheDocument()
  await user.type(screen.getByRole('textbox', { name: 'Find a page' }), 'resources')
  expect(screen.getByRole('option', { name: /Academic resources/ })).toBeInTheDocument()
  await user.clear(screen.getByRole('textbox', { name: 'Find a page' }))
  await user.type(screen.getByRole('textbox', { name: 'Find a page' }), 'unmatched page')
  expect(screen.getByText(/No pages found/)).toBeInTheDocument()
  expect(fetcher).not.toHaveBeenCalled()
  vi.unstubAllGlobals()
})

it('does not offer the removed Q&A page in navigation search', async () => {
  render(<MemoryRouter><CommandPaletteProvider><Open /></CommandPaletteProvider></MemoryRouter>)
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: 'Open navigation' }))
  await user.type(screen.getByRole('textbox', { name: 'Find a page' }), 'questions')
  expect(screen.getByText(/No pages found/)).toBeInTheDocument()
  expect(screen.queryByRole('option', { name: /questions/i })).not.toBeInTheDocument()
})
