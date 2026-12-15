import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  AlarmClock,
  CalendarPlus,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  Info,
  MapPin,
  RefreshCw,
  Ticket,
  Users,
  Video,
} from 'lucide-react'
import { api } from '@/api'
import { useAuth } from '@/auth/AuthContext'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Avatar } from '@/components/ui/Avatar'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { useToast } from '@/components/ui/Toast'
import { formatLongDate } from '@/lib/format'
import { downloadIcs, googleCalendarUrl } from '@/lib/calendar'

export default function EventDetail() {
  const { id } = useParams()
  const { isAuthenticated } = useAuth()
  const toast = useToast()
  const [registered, setRegistered] = useState(false)
  const [count, setCount] = useState(0)
  const [loading, setLoading] = useState(false)

  const { data: event, isLoading, error } = useQuery({
    queryKey: ['event', id],
    queryFn: () => api.events.get(id ?? ''),
    enabled: Boolean(id),
  })

  const register = async () => {
    if (!isAuthenticated) {
      toast('info', 'Sign in to register', 'Create a free account to reserve a seat.')
      return
    }
    setLoading(true)
    const response = await api.events.register(id ?? '')
    setCount(response.registered)
    setRegistered(true)
    setLoading(false)
    toast('success', 'You are registered', `See you at ${event?.title}. A calendar file is available below.`)
  }

  const unregister = async () => {
    setLoading(true)
    const response = await api.events.unregister(id ?? '')
    setCount(response.registered)
    setRegistered(false)
    setLoading(false)
    toast('info', 'Registration cancelled', 'Your seat has been released.')
  }

  if (isLoading) {
    return (
      <div className="container page">
        <Skeleton style={{ height: 280, marginBottom: 18 }} />
        <Skeleton style={{ height: 44, width: '70%' }} />
      </div>
    )
  }

  if (error || !event) {
    return (
      <div className="container page">
        <ErrorState title="Event not found" message="It may have been cancelled or removed." />
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Button to="/events" variant="secondary">Back to events</Button>
        </div>
      </div>
    )
  }

  const currentCount = count || event.registered
  const full = currentCount >= event.capacity
  const cancelled = event.status === 'cancelled'

  return (
    <div className="container page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <ChevronRight size={12} />
        <Link to="/events">Events</Link>
        <ChevronRight size={12} />
        <span aria-current="page">{event.title}</span>
      </nav>

      <div style={{ marginTop: 18, position: 'relative', borderRadius: 20, overflow: 'hidden', border: '1px solid var(--line)' }}>
        <img src={event.cover} alt="" style={{ width: '100%', height: 280, objectFit: 'cover' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, transparent 30%, rgba(4,38,44,.9))' }} />
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 'clamp(18px, 4vw, 32px)' }}>
          <div className="inline-flex" style={{ gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
            <Badge variant="neutral">{event.type}</Badge>
            {event.status === 'cancelled' && <Badge variant="danger">Cancelled</Badge>}
            {event.status === 'updated' && <Badge variant="warning">Details updated</Badge>}
            <Badge variant="outline">{event.mode}</Badge>
          </div>
          <h1 className="h1" style={{ color: '#ffffff' }}>{event.title}</h1>
        </div>
      </div>

      {event.status === 'cancelled' && (
        <div className="notice notice-danger" style={{ marginTop: 16 }}>
          <Info size={17} />
          <span>
            This event was cancelled by the organisers. Registered attendees have been notified. You can still view
            the details for reference.
          </span>
        </div>
      )}
      {event.status === 'updated' && (
        <div className="notice notice-warning" style={{ marginTop: 16 }}>
          <RefreshCw size={17} />
          <span>
            The venue or time changed after publication. Double-check the details below before you travel.
          </span>
        </div>
      )}

      <div className="detail-hero" style={{ marginTop: 22 }}>
        <div className="detail-main">
          <div className="row" style={{ gap: 18, flexWrap: 'wrap' }}>
            <span className="inline-flex" style={{ gap: 6 }}>
              <CalendarPlus size={15} style={{ color: 'var(--accent-400)' }} />
              {formatLongDate(event.date)}
            </span>
            <span className="inline-flex" style={{ gap: 6 }}>
              <Clock size={15} style={{ color: 'var(--accent-400)' }} />
              {event.startTime} – {event.endTime.includes('T') ? '18:00' : event.endTime} EAT
            </span>
            <span className="inline-flex" style={{ gap: 6 }}>
              <MapPin size={15} style={{ color: 'var(--accent-400)' }} />
              {event.venue}
            </span>
            <span className="inline-flex" style={{ gap: 6 }}>
              <Users size={15} style={{ color: 'var(--accent-400)' }} />
              {currentCount} / {event.capacity} registered
            </span>
          </div>

          <div className="card card-pad-lg">
            <h2 className="h3" style={{ marginBottom: 10 }}>About this event</h2>
            <p className="muted" style={{ lineHeight: 1.75 }}>{event.description}</p>
            <div className="row" style={{ marginTop: 14 }}>
              {event.tags.map((tag) => (
                <span key={tag} className="tag">#{tag}</span>
              ))}
            </div>
          </div>

          <div className="card card-pad-lg">
            <h2 className="h3" style={{ marginBottom: 8 }}>Before you go</h2>
            <div className="check-list">
              {[
                event.mode === 'Online' ? 'Join link is shared on Discord 30 minutes before start.' : 'Bring your student ID for check-in at the venue.',
                'Registration is free unless the event says otherwise.',
                'If you cannot make it, unregister so someone else can take the seat.',
                event.mode !== 'In person' ? 'Online sessions are recorded and added to the archive.' : 'Arrive 10 minutes early for seating.',
              ].map((item) => (
                <div className="check-item" key={item}>
                  <span className="check-icon"><CheckCircle2 size={11} /></span>
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <aside className="detail-aside">
          <div className="card" style={{ borderColor: cancelled ? 'rgba(255,122,136,.3)' : 'color-mix(in srgb, var(--accent-500) 28%, transparent)' }}>
            <h2 className="card-title">Registration</h2>
            <div style={{ marginBlock: 12 }}>
              <div className="progress" aria-hidden="true">
                <span style={{ width: `${Math.min(100, (currentCount / event.capacity) * 100)}%` }} />
              </div>
              <p className="hint" style={{ marginTop: 6 }}>
                {event.capacity - currentCount > 0
                  ? `${event.capacity - currentCount} seats remaining`
                  : 'Event is full — join the waitlist'}
              </p>
            </div>

            {registered ? (
              <>
                <div className="notice notice-success" style={{ marginBottom: 10 }}>
                  <CheckCircle2 size={16} />
                  <span>You are registered. A confirmation email is on its way.</span>
                </div>
                <Button variant="danger" block onClick={unregister} loading={loading}>
                  Cancel registration
                </Button>
              </>
            ) : (
              <Button block onClick={register} loading={loading} disabled={cancelled || (full && !event.registrationRequired)} icon={<Ticket size={15} />}>
                {cancelled ? 'Event cancelled' : full ? 'Join waitlist' : event.registrationRequired ? 'Register now' : 'Register (optional)'}
              </Button>
            )}

            <Button
              variant="secondary"
              block
              style={{ marginTop: 8 }}
              icon={<CalendarPlus size={15} />}
              href={googleCalendarUrl(event)}
            >
              Add to Google Calendar
            </Button>
            <Button
              variant="ghost"
              block
              style={{ marginTop: 8 }}
              icon={<Download size={15} />}
              onClick={() => {
                downloadIcs(event)
                toast('success', 'Calendar file downloaded', 'Import it into Outlook or Apple Calendar.')
              }}
            >
              Download .ics for Outlook / Apple
            </Button>
            {event.mode !== 'In person' && (
              <Button variant="ghost" block style={{ marginTop: 8 }} to="/discord" icon={<Video size={15} />}>
                Open Discord
              </Button>
            )}
            <p className="hint" style={{ marginTop: 10 }}>
              <AlarmClock size={11} style={{ display: 'inline', marginRight: 3 }} />
              Registration closes 2 hours before start or when capacity is reached.
            </p>
          </div>

          <div className="card">
            <h2 className="card-title">Host</h2>
            <div className="inline-flex" style={{ marginTop: 10 }}>
              <Avatar name={event.host} tone="blue" />
              <div style={{ marginLeft: 9 }}>
                <strong style={{ fontSize: '0.84rem' }}>{event.host}</strong>
                <div className="dim" style={{ fontSize: '0.8rem' }}>Event organiser</div>
              </div>
            </div>
          </div>

          <div className="card">
            <h2 className="card-title">Details</h2>
            <div className="meta-grid" style={{ marginTop: 12 }}>
              <div className="meta-item"><span>Type</span><strong>{event.type}</strong></div>
              <div className="meta-item"><span>Mode</span><strong>{event.mode}</strong></div>
              <div className="meta-item"><span>Capacity</span><strong>{event.capacity}</strong></div>
              <div className="meta-item"><span>Time zone</span><strong>Africa/Nairobi</strong></div>
            </div>
          </div>

          <div className="card">
            <h2 className="card-title">Share this event</h2>
            <p className="hint">Send the link to a friend in your class.</p>
            <Button
              variant="outline"
              size="sm"
              block
              style={{ marginTop: 10 }}
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href)
                toast('success', 'Link copied', 'Share it with your classmates.')
              }}
            >
              Copy event link
            </Button>
          </div>
        </aside>
      </div>
    </div>
  )
}
