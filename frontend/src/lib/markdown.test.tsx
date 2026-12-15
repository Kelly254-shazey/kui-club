import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MarkdownView } from './markdown'

describe('MarkdownView', () => {
  it('renders paragraphs and inline emphasis', () => {
    render(<MarkdownView content={'First paragraph.\n\nSecond with **bold** and `code`.'} />)
    expect(screen.getByText('First paragraph.')).toBeInTheDocument()
    expect(screen.getByText('bold')).toBeInTheDocument()
    expect(screen.getByText('code')).toBeInTheDocument()
  })

  it('renders fenced code blocks as preformatted text', () => {
    render(<MarkdownView content={'```js\nconst x = 1\n```'} />)
    const code = screen.getByText('const x = 1')
    expect(code.tagName).toBe('CODE')
    expect(code.closest('pre')).not.toBeNull()
  })

  it('renders dash lists', () => {
    render(<MarkdownView content={'- one\n- two'} />)
    expect(screen.getByRole('list')).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })

  it('never renders raw HTML from user content', () => {
    const { container } = render(<MarkdownView content={'<script>alert(1)</script><img src=x onerror=alert(2)>'} />)
    expect(container.querySelector('script')).toBeNull()
    expect(container.querySelector('img')).toBeNull()
    expect(container.textContent).toContain('<script>alert(1)</script>')
  })

  it('only links to http(s) or root-relative urls', () => {
    render(<MarkdownView content={'[ok](https://example.com) [bad](javascript:alert(1)) [rel](/resources)'} />)
    const links = screen.getAllByRole('link')
    expect(links[0]).toHaveAttribute('href', 'https://example.com')
    expect(links[0]).toHaveAttribute('rel', 'noopener noreferrer')
    expect(links[1]).toHaveAttribute('href', '#')
    expect(links[2]).toHaveAttribute('href', '/resources')
  })
})
