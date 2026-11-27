/**
 * Calendar helpers.
 *
 * Club events are stored in East Africa Time (UTC+3, no DST), because that is
 * what the campus runs on. Both export paths must convert to a real instant —
 * a bare local timestamp in an .ics or a Google Calendar link is interpreted
 * in whatever timezone the *reader's* device uses, which quietly shifts the
 * event for anyone not in Nairobi.
 */

const EAT_OFFSET_MINUTES = 3 * 60

interface CalendarEvent {
  title: string
  description?: string
  date: string
  startTime: string
  endTime: string
  venue: string
}

/** `2026-11-26` + `18:00` -> `20261126T150000Z` (UTC, basic ISO format). */
export function toUtcBasic(date: string, time: string): string {
  const [year, month, day] = date.split('-').map(Number)
  const [hour, minute] = (time.includes('T') ? time.split('T')[1] : time).split(':').map(Number)
  const utc = new Date(Date.UTC(year, month - 1, day, hour - EAT_OFFSET_MINUTES / 60, minute))
  const pad = (n: number) => String(n).padStart(2, '0')
  return (
    `${utc.getUTCFullYear()}${pad(utc.getUTCMonth() + 1)}${pad(utc.getUTCDate())}` +
    `T${pad(utc.getUTCHours())}${pad(utc.getUTCMinutes())}00Z`
  )
}

/**
 * Opens the reader's own Google Calendar with the event pre-filled.
 *
 * This is the documented "render" template link: it needs no API key, no OAuth
 * client and no backend token exchange — the reader is already signed in to
 * Google, so the event lands in *their* calendar after one confirmation click.
 * We cannot silently write to someone's calendar without a Google Cloud client
 * ID and an OAuth consent screen, and that must not be faked in the frontend.
 */
export function googleCalendarUrl(event: CalendarEvent): string {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${toUtcBasic(event.date, event.startTime)}/${toUtcBasic(event.date, event.endTime)}`,
    details: event.description ?? '',
    location: event.venue,
    // Display the event in Nairobi time even if the reader is elsewhere.
    ctz: 'Africa/Nairobi',
  })
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

/** iCalendar body for Outlook / Apple Calendar, with UTC timestamps. */
export function icsContent(event: CalendarEvent & { id: string }): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0]
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//KUI Informatics Club//EN',
    'BEGIN:VEVENT',
    `UID:${event.id}@kui.club`,
    `DTSTAMP:${stamp}Z`,
    `DTSTART:${toUtcBasic(event.date, event.startTime)}`,
    `DTEND:${toUtcBasic(event.date, event.endTime)}`,
    `SUMMARY:${event.title.replace(/([,;])/g, '\\$1')}`,
    `LOCATION:${event.venue.replace(/([,;])/g, '\\$1')}`,
    `DESCRIPTION:${(event.description ?? '').replace(/\n/g, ' ').replace(/([,;])/g, '\\$1')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return lines.join('\r\n')
}

/** Triggers an .ics download (Outlook, Apple Calendar, Thunderbird). */
export function downloadIcs(event: CalendarEvent & { id: string }): void {
  const blob = new Blob([icsContent(event)], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `${event.title.replace(/\s+/g, '-').toLowerCase()}.ics`
  anchor.click()
  URL.revokeObjectURL(url)
}
