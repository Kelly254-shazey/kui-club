import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Tabs } from './Tabs'

const items = [
  { id: 'all', label: 'All', count: 8 },
  { id: 'events', label: 'Events', count: 3 },
  { id: 'groups', label: 'Groups', count: 1 },
]

describe('Tabs', () => {
  it('marks the selected tab with aria-selected', () => {
    render(<Tabs items={items} value="events" onChange={() => {}} ariaLabel="Filter" />)
    const tablist = screen.getByRole('tablist', { name: 'Filter' })
    expect(tablist).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /events/i })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: /^all/i })).toHaveAttribute('aria-selected', 'false')
  })

  it('shows counts and calls onChange', async () => {
    const onChange = vi.fn()
    render(<Tabs items={items} value="all" onChange={onChange} />)
    expect(screen.getByText('8')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: /groups/i }))
    expect(onChange).toHaveBeenCalledWith('groups')
  })
})
