import { describe, expect, it } from 'vitest'
import { compactNumber, formatCurrency, initials, readingTime, slugify, timeAgo, truncate } from './format'

describe('compactNumber', () => {
  it('leaves small numbers alone', () => {
    expect(compactNumber(0)).toBe('0')
    expect(compactNumber(999)).toBe('999')
  })

  it('abbreviates thousands and millions', () => {
    expect(compactNumber(1_000)).toBe('1k')
    expect(compactNumber(12_480)).toBe('12.5k')
    expect(compactNumber(1_200_000)).toBe('1.2M')
  })
})

describe('formatCurrency', () => {
  it('formats Kenya Shillings without decimals', () => {
    expect(formatCurrency(500)).toMatch(/500/)
    expect(formatCurrency(500)).toMatch(/KES|Shilling|KSh/i)
    expect(formatCurrency(0)).toMatch(/0/)
  })
})

describe('initials', () => {
  it('takes the first letter of the first two words', () => {
    expect(initials('Brian Kiprop')).toBe('BK')
    expect(initials('Faith Wanjiru Kamau')).toBe('FW')
    expect(initials('  Grace   Nyongese ')).toBe('GN')
  })

  it('handles single names', () => {
    expect(initials('Chirchir')).toBe('C')
  })
})

describe('slugify', () => {
  it('produces url-safe slugs', () => {
    expect(slugify('Campus Cart: Green Delivery')).toBe('campus-cart-green-delivery')
    expect(slugify('  --React & Laravel--  ')).toBe('react-laravel')
  })
})

describe('readingTime', () => {
  it('never returns zero for short text', () => {
    expect(readingTime('hello')).toBe(1)
  })

  it('scales with word count', () => {
    const text = Array.from({ length: 600 }, () => 'word').join(' ')
    expect(readingTime(text)).toBe(3)
  })
})

describe('truncate', () => {
  it('keeps short strings untouched', () => {
    expect(truncate('short', 20)).toBe('short')
  })

  it('adds an ellipsis past the limit', () => {
    const out = truncate('a'.repeat(50), 10)
    expect(out.endsWith('…')).toBe(true)
    expect(out.length).toBeLessThan(50)
  })
})

describe('timeAgo', () => {
  it('returns just now for the present', () => {
    expect(timeAgo(new Date().toISOString())).toBe('just now')
  })

  it('describes past intervals', () => {
    const twoDaysAgo = new Date(Date.now() - 2 * 86_400_000).toISOString()
    expect(timeAgo(twoDaysAgo)).toBe('2 days ago')
  })

  it('passes through unparseable values', () => {
    expect(timeAgo('not a date')).toBe('not a date')
  })
})
