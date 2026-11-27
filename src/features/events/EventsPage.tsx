import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { CalendarDays, LayoutList, SearchX } from 'lucide-react'
import { api } from '@/api'
import { PageHeader } from '@/components/ui/PageHeader'
import { Chip } from '@/components/ui/Badge'
import { SearchBox, Select } from '@/components/ui/Field'
import { Tabs } from '@/components/ui/Tabs'
import { EventRow } from '@/components/domain/EventRow'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'

const TYPES = ['All', 'Summit', 'Coding Night', 'Workshop', 'Campaign', 'Conference', 'Hackathon', 'Talk']

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function EventsPage() {
  const [params, setParams] = useSearchParams()
  const view = params.get('view') ?? 'list'
  const q = params.get('q') ?? ''
  const type = params.get('type') ?? 'All'
  const status = params.get('status') ?? 'upcoming'

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['events', q, type, status],
    queryFn: () => api.events.list({ q, type, status }),
  })

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (!value || value === 'All' || (key === 'view' && value === 'list') || (key === 'status' && value === 'upcoming')) {
      next.delete(key)
    } else {
      next.set(key, value)
    }
    setParams(next, { replace: true })
  }

  const monthEvents = (data ?? []).filter((event) => new Date(event.date).getMonth() === 10 && new Date(event.date).getFullYear() === 2026)
  const novemberFirst = new Date(2026, 10, 1)
  const startOffset = novemberFirst.getDay()
  const daysInNovember = 30
  const cells: (number | null)[] = [
    ...Array.from<number | null>({ length: startOffset }).fill(null),
    ...Array.from({ length: daysInNovember }, (_, i) => i + 1),
  ]

  return (
    <div className="container page">
      <PageHeader
        eyebrow="Domain C · Club life"
        title="Events & announcements"
        description="Summits, workshops, coding nights and the annual hackathon. All times are East Africa Time (EAT). Register, add to calendar, show up."
        actions={
          <Tabs
            value={view}
            onChange={(value) => update('view', value)}
            items={[
              { id: 'list', label: 'List', icon: <LayoutList size={14} /> },
              { id: 'calendar', label: 'Calendar', icon: <CalendarDays size={14} /> },
            ]}
          />
        }
      />

      <div className="stack" style={{ gap: 14 }}>
        <div className="browse-toolbar" style={{ marginBottom: 0 }}>
          <SearchBox value={q} onChange={(value) => update('q', value)} placeholder="Search events or venues…" id="event-search" />
          <div style={{ minWidth: 150 }}>
            <Select value={status} onChange={(e) => update('status', e.target.value)} aria-label="Event status">
              <option value="upcoming">Upcoming</option>
              <option value="past">Past</option>
              <option value="all">All</option>
            </Select>
          </div>
        </div>
        <div className="chip-row" aria-label="Filter by event type">
          {TYPES.map((item) => (
            <Chip key={item} active={type === item} onClick={() => update('type', item)}>
              {item}
            </Chip>
          ))}
        </div>
      </div>

      {view === 'list' ? (
        <>
          {isLoading && (
            <div className="stack" style={{ marginTop: 20 }}>
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} style={{ height: 92 }} />
              ))}
            </div>
          )}
          {error && !isLoading && <ErrorState title="Could not load events" onRetry={() => refetch()} />}
          {data && data.length === 0 && (
            <EmptyState
              icon={<SearchX size={24} />}
              title="No events match that"
              message="Try another type or check back later — the club adds events every month."
            />
          )}
          {data && data.length > 0 && (
            <div className="event-list" style={{ marginTop: 20 }}>
              {data.map((event) => (
                <EventRow key={event.id} event={event} />
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="card" style={{ marginTop: 20 }}>
          <div className="dash-card-head">
            <h2 className="h3">November 2026</h2>
            <span className="dim" style={{ fontSize: '0.84rem' }}>Africa/Nairobi · EAT</span>
          </div>
          <div className="calendar-grid">
            {WEEKDAYS.map((day) => (
              <div key={day} className="calendar-day-head">
                {day}
              </div>
            ))}
            {cells.map((day, index) => (
              <div key={index} className="calendar-day" data-outside={day === null} data-today={day === 24}>
                {day !== null && <span className="calendar-num">{day}</span>}
                {day !== null &&
                  monthEvents
                    .filter((event) => new Date(event.date).getDate() === day)
                    .map((event) => (
                      <Link key={event.id} to={`/events/${event.id}`} className="calendar-event" style={{ display: 'block' }}>
                        {event.title}
                      </Link>
                    ))}
              </div>
            ))}
          </div>
          <p className="hint" style={{ marginTop: 10 }}>
            {monthEvents.length} events in {MONTH_NAMES[10]} 2026. Use the list view for filters and registration.
          </p>
        </div>
      )}

      <div className="notice notice-info" style={{ marginTop: 24 }}>
        <CalendarDays size={17} />
        <span>
          Registration is free for club members unless stated. If an event is updated or cancelled, everyone
          registered gets a notification and the page shows a banner.
        </span>
      </div>
    </div>
  )
}
