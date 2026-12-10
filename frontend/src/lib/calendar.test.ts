import { describe, expect, it } from 'vitest'
import { googleCalendarUrl, icsContent, toUtcBasic } from './calendar'

const event = {
  id: 'e_01',
  title: 'React Coding Night',
  description: 'Live coding\nSecond line',
  date: '2026-12-03',
  startTime: '19:00',
  endTime: '21:30',
  venue: 'Online · KUI Discord',
}

describe('toUtcBasic()', () => {
  it('converts East Africa Time to a UTC basic timestamp', () => {
    expect(toUtcBasic('2026-12-03', '19:00')).toBe('20261203T160000Z')
  })

  it('subtracts three hours, not the reader\'s local offset', () => {
    expect(toUtcBasic('2026-11-26', '18:00')).toBe('20261126T150000Z')
    expect(toUtcBasic('2026-11-26', '00:30')).toBe('20261125T213000Z')
  })

  it('accepts an ISO-style time that already carries a T', () => {
    expect(toUtcBasic('2026-12-03', '19:00')).toBe(toUtcBasic('2026-12-03', 'T19:00'))
  })
})

describe('googleCalendarUrl()', () => {
  const url = new URL(googleCalendarUrl(event))

  it('uses the documented render endpoint so no API key is needed', () => {
    expect(url.origin).toBe('https://calendar.google.com')
    expect(url.pathname).toBe('/calendar/render')
    expect(url.searchParams.get('action')).toBe('TEMPLATE')
  })

  it('carries the event as a UTC range so it lands on the right wall-clock time', () => {
    expect(url.searchParams.get('dates')).toBe('20261203T160000Z/20261203T183000Z')
  })

  it('presents the event in Nairobi time', () => {
    expect(url.searchParams.get('ctz')).toBe('Africa/Nairobi')
  })

  it('escapes separators in the title instead of breaking the query string', () => {
    const tricky = googleCalendarUrl({ ...event, title: 'Workshop: React & Node, part 2' })
    expect(new URL(tricky).searchParams.get('text')).toBe('Workshop: React & Node, part 2')
  })
})

describe('icsContent()', () => {
  const ics = icsContent(event)

  it('emits UTC timestamps', () => {
    expect(ics).toContain('DTSTART:20261203T160000Z')
    expect(ics).toContain('DTEND:20261203T183000Z')
  })

  it('escapes commas and semicolons per RFC 5545', () => {
    const withComma = icsContent({ ...event, venue: 'Room 1, Block C; floor 2' })
    expect(withComma).toContain('LOCATION:Room 1\\, Block C\\; floor 2')
  })

  it('flattens newlines in the description', () => {
    expect(ics).toContain('DESCRIPTION:Live coding Second line')
  })
})
