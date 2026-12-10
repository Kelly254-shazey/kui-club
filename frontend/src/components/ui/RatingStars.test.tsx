import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RatingStars } from './RatingStars'

describe('RatingStars', () => {
  it('announces the current rating as an image when read only', () => {
    render(<RatingStars value={4} readOnly />)
    expect(screen.getByRole('img', { name: /rated 4 out of 5/i })).toBeInTheDocument()
    expect(screen.queryByRole('radio')).toBeNull()
  })

  it('exposes one radio per star when interactive', () => {
    render(<RatingStars value={2} onChange={() => {}} />)
    expect(screen.getAllByRole('radio')).toHaveLength(5)
    expect(screen.getByRole('radio', { name: '2 stars' })).toHaveAttribute('aria-checked', 'true')
  })

  it('calls onChange with the clicked star', async () => {
    const onChange = vi.fn()
    render(<RatingStars value={0} onChange={onChange} />)
    await userEvent.click(screen.getByRole('radio', { name: '4 stars' }))
    expect(onChange).toHaveBeenCalledWith(4)
  })

  it('shows the numeric value when requested', () => {
    render(<RatingStars value={4.25} readOnly showValue />)
    expect(screen.getByText('4.3')).toBeInTheDocument()
  })
})
