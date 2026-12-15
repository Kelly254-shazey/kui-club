import { Link } from 'react-router-dom'
import { Calendar, Clock, MapPin, Users } from 'lucide-react'
import type { ClubEvent } from '@/data/types'
import { Badge } from '@/components/ui/Badge'
import { CapacityBar } from '@/components/ui/CapacityBar'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function EventRow({ event }: { event: ClubEvent }) {
  const date = new Date(event.date)
  const month = MONTHS[date.getMonth()] ?? ''
  const day = date.getDate()
  const full = Math.round((event.registered / event.capacity) * 100) >= 98

  return (
    <div className="event-row">
      <div className="event-date">
        <div className="event-date-month">{month}</div>
        <div className="event-date-day">{day}</div>
      </div>
      <div className="event-body">
        <div className="event-title">
          <Link to={`/events/${event.id}`}>{event.title}</Link>
        </div>
        <div className="event-meta">
          <span>
            <Calendar size={12} /> {event.type}
          </span>
          <span>
            <Clock size={12} /> {event.startTime}
          </span>
          <span>
            <MapPin size={12} /> {event.venue}
          </span>
          <span>
            <Users size={12} /> {event.registered}/{event.capacity}
          </span>
        </div>
      </div>
      <div className="event-action">
        {event.status === 'cancelled' ? (
          <Badge variant="danger">Cancelled</Badge>
        ) : event.status === 'updated' ? (
          <Badge variant="warning">Updated</Badge>
        ) : full ? (
          <Badge variant="warning">Waitlist</Badge>
        ) : (
          <Badge variant="mint">Open</Badge>
        )}
        <Link to={`/events/${event.id}`} className="btn btn-ghost btn-sm">
          View event
        </Link>
      </div>
    </div>
  )
}

export function EventCapacity({ event }: { event: ClubEvent }) {
  return (
    <div>
      <CapacityBar current={event.registered} capacity={event.capacity} />
      <p className="hint" style={{ marginTop: 4 }}>
        {event.capacity - event.registered} seats remaining
      </p>
    </div>
  )
}
