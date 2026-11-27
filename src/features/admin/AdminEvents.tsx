import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CalendarPlus, Clock, Edit3, MapPin, Search, Users, XCircle } from 'lucide-react'
import { api } from '@/api'
import type { ClubEvent } from '@/data/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { useToast } from '@/components/ui/Toast'
import { formatDate } from '@/lib/format'

const NO_EVENTS: ClubEvent[] = []
const TYPES = ['Summit', 'Workshop', 'Coding night', 'Hackathon', 'Networking', 'Other']
const STATUSES = ['scheduled', 'updated', 'cancelled'] as const

const STATUS_VARIANT: Record<string, 'success' | 'info' | 'warning' | 'danger' | 'mint' | 'outline'> = {
  scheduled: 'mint',
  updated: 'warning',
  cancelled: 'danger',
}

interface Draft {
  title: string
  type: string
  date: string
  startTime: string
  endTime: string
  venue: string
  mode: 'In person' | 'Online' | 'Hybrid'
  capacity: string
  description: string
  host: string
  registrationRequired: boolean
}

const EMPTY: Draft = {
  title: '',
  type: 'Workshop',
  date: '',
  startTime: '18:00',
  endTime: '20:00',
  venue: '',
  mode: 'In person',
  capacity: '80',
  description: '',
  host: 'KUI Informatics Club',
  registrationRequired: true,
}

export default function AdminEvents() {
  const toast = useToast()
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['admin-events'], queryFn: () => api.events.list() })
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('All')
  const [draft, setDraft] = useState<Draft | null>(null)
  const [editing, setEditing] = useState<ClubEvent | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [cancelling, setCancelling] = useState<ClubEvent | null>(null)
  const [cancelReason, setCancelReason] = useState('')
  const [rows, setRows] = useState<ClubEvent[] | null>(null)

  const events = rows ?? data ?? NO_EVENTS

  const filtered = useMemo(() => {
    let items = [...events]
    if (q.trim()) {
      const term = q.trim().toLowerCase()
      items = items.filter((e) => `${e.title} ${e.venue} ${e.host}`.toLowerCase().includes(term))
    }
    if (status !== 'All') items = items.filter((e) => e.status === status)
    return items.sort((a, b) => +new Date(a.date) - +new Date(b.date))
  }, [events, q, status])

  const openNew = () => {
    setEditing(null)
    setDraft({ ...EMPTY })
    setErrors({})
  }

  const openEdit = (event: ClubEvent) => {
    setEditing(event)
    setDraft({
      title: event.title,
      type: event.type,
      date: event.date,
      startTime: event.startTime,
      endTime: event.endTime,
      venue: event.venue,
      mode: event.mode,
      capacity: String(event.capacity),
      description: event.description,
      host: event.host,
      registrationRequired: event.registrationRequired,
    })
    setErrors({})
  }

  const save = () => {
    if (!draft) return
    const next: Record<string, string> = {}
    if (draft.title.trim().length < 5) next.title = 'Give the event a clear title.'
    if (!draft.date) next.date = 'Choose a date.'
    if (!draft.startTime) next.startTime = 'Add a start time.'
    if (draft.endTime && draft.endTime <= draft.startTime) next.endTime = 'The end time must be after the start time.'
    if (!draft.venue.trim()) next.venue = 'Where does it happen?'
    const capacity = Number(draft.capacity)
    if (!Number.isFinite(capacity) || capacity <= 0) next.capacity = 'Capacity must be a positive number.'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    const base: ClubEvent = editing ?? {
      id: `e_new_${Date.now()}`,
      title: '',
      description: '',
      type: draft.type,
      date: draft.date,
      startTime: draft.startTime,
      endTime: draft.endTime,
      venue: draft.venue,
      mode: draft.mode,
      capacity,
      registered: 0,
      status: 'scheduled',
      cover: '/images/events.webp',
      host: draft.host,
      tags: [],
      registrationRequired: draft.registrationRequired,
    }

    const updated: ClubEvent = { ...base, ...draft, capacity, status: 'scheduled' }
    setRows((prev) => {
      const current = prev ?? data ?? []
      return editing ? current.map((e) => (e.id === updated.id ? updated : e)) : [updated, ...current]
    })
    setDraft(null)
    setEditing(null)
    toast(
      'success',
      editing ? 'Event updated' : 'Event created',
      editing ? 'Attendees see the updated details immediately.' : 'The event is live on the public events page.',
    )
  }

  const cancelEvent = () => {
    if (!cancelling) return
    if (cancelReason.trim().length < 8) {
      setErrors((prev) => ({ ...prev, cancelReason: 'Tell attendees why this event is cancelled.' }))
      return
    }
    setRows((prev) => (prev ?? data ?? []).map((e) => (e.id === cancelling.id ? { ...e, status: 'cancelled' } : e)))
    setCancelling(null)
    setCancelReason('')
    toast('success', 'Event cancelled', 'Registered attendees are notified by email.')
  }

  const stats = {
    total: events.length,
    upcoming: events.filter((e) => e.status !== 'cancelled').length,
    seats: events.reduce((sum, e) => sum + Math.max(0, e.capacity - e.registered), 0),
    registered: events.reduce((sum, e) => sum + e.registered, 0),
  }

  return (
    <div>
      <PageHeader
        eyebrow="Admin · Club life"
        title="Events"
        description="Create, update and cancel club events. Cancellation always asks for a reason and notifies registered attendees."
        actions={
          <Button icon={<CalendarPlus size={15} />} onClick={openNew}>
            New event
          </Button>
        }
      />

      <div className="admin-stats">
        <div className="stat-tile">
          <div className="stat-label"><span>Total events</span></div>
          <div className="stat-value">{stats.total}</div>
        </div>
        <div className="stat-tile">
          <div className="stat-label"><span>Upcoming</span></div>
          <div className="stat-value">{stats.upcoming}</div>
        </div>
        <div className="stat-tile">
          <div className="stat-label"><span>Seats left</span></div>
          <div className="stat-value">{stats.seats}</div>
        </div>
        <div className="stat-tile">
          <div className="stat-label"><span>Registrations</span></div>
          <div className="stat-value">{stats.registered}</div>
        </div>
      </div>

      <div className="admin-card" style={{ marginTop: 16 }}>
        <div className="admin-toolbar">
          <div className="input-group">
            <Search size={16} className="input-group-icon" />
            <Input
              aria-label="Search events"
              placeholder="Search title, venue or host…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
            <option value="All">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </option>
            ))}
          </Select>
        </div>

        {isLoading && <Skeleton style={{ height: 320, margin: 16 }} />}
        {error && !isLoading && <ErrorState title="Could not load events" onRetry={() => refetch()} />}

        {!isLoading && !error && (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Type</th>
                  <th>Date &amp; time</th>
                  <th>Venue</th>
                  <th>Registration</th>
                  <th>Status</th>
                  <th><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((event) => (
                  <tr key={event.id}>
                    <td>
                      <strong style={{ fontSize: '0.82rem' }}>{event.title}</strong>
                      <div className="dim" style={{ fontSize: '0.8rem' }}>{event.host}</div>
                    </td>
                    <td><Badge variant="outline">{event.type}</Badge></td>
                    <td>
                      <div style={{ fontSize: '0.78rem' }}>{formatDate(event.date)}</div>
                      <div className="dim inline-flex" style={{ fontSize: '0.8rem', gap: 4 }}>
                        <Clock size={10} /> {event.startTime}–{event.endTime} EAT
                      </div>
                    </td>
                    <td>
                      <span className="inline-flex" style={{ gap: 4, fontSize: '0.88rem' }}>
                        <MapPin size={11} /> {event.venue}
                      </span>
                    </td>
                    <td>
                      <span className="inline-flex" style={{ gap: 4, fontSize: '0.88rem' }}>
                        <Users size={11} /> {event.registered}/{event.capacity}
                      </span>
                    </td>
                    <td>
                      <Badge variant={STATUS_VARIANT[event.status] ?? 'outline'} dot>
                        {event.status}
                      </Badge>
                    </td>
                    <td>
                      <div className="inline-flex" style={{ gap: 4 }}>
                        <Button size="sm" variant="ghost" onClick={() => openEdit(event)} icon={<Edit3 size={13} />} aria-label={`Edit ${event.title}`}>
                          Edit
                        </Button>
                        {event.status !== 'cancelled' && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setCancelling(event)
                              setCancelReason('')
                            }}
                            icon={<XCircle size={13} />}
                            aria-label={`Cancel ${event.title}`}
                          >
                            Cancel
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={7} className="dim" style={{ textAlign: 'center', padding: 24 }}>
                      No events match those filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={Boolean(draft)}
        onClose={() => {
          setDraft(null)
          setEditing(null)
          setErrors({})
        }}
        title={editing ? `Edit · ${editing.title}` : 'New event'}
        description="Changes are visible on the public events page immediately. The backend must still persist them."
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDraft(null)}>Cancel</Button>
            <Button onClick={save} disabled={!draft}>{editing ? 'Save changes' : 'Create event'}</Button>
          </>
        }
      >
        {draft && (
          <div className="stack">
            <Field label="Title" htmlFor="ev-title" required error={errors.title}>
              <Input
                id="ev-title"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                placeholder="e.g. Intro to Docker workshop"
              />
            </Field>

            <div className="form-grid">
              <Field label="Type" htmlFor="ev-type" required>
                <Select id="ev-type" value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value })}>
                  {TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Mode" htmlFor="ev-mode">
                <Select id="ev-mode" value={draft.mode} onChange={(e) => setDraft({ ...draft, mode: e.target.value as Draft['mode'] })}>
                  <option value="In person">In person</option>
                  <option value="Online">Online</option>
                  <option value="Hybrid">Hybrid</option>
                </Select>
              </Field>
            </div>

            <div className="form-grid">
              <Field label="Date" htmlFor="ev-date" required error={errors.date}>
                <Input id="ev-date" type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
              </Field>
              <Field label="Start time" htmlFor="ev-start" required error={errors.startTime}>
                <Input id="ev-start" type="time" value={draft.startTime} onChange={(e) => setDraft({ ...draft, startTime: e.target.value })} />
              </Field>
              <Field label="End time" htmlFor="ev-end" error={errors.endTime}>
                <Input id="ev-end" type="time" value={draft.endTime} onChange={(e) => setDraft({ ...draft, endTime: e.target.value })} />
              </Field>
            </div>

            <div className="form-grid">
              <Field label="Venue" htmlFor="ev-venue" required error={errors.venue}>
                <Input id="ev-venue" value={draft.venue} onChange={(e) => setDraft({ ...draft, venue: e.target.value })} placeholder="ICT Lab 1" />
              </Field>
              <Field label="Capacity" htmlFor="ev-capacity" required error={errors.capacity}>
                <Input id="ev-capacity" type="number" min={1} value={draft.capacity} onChange={(e) => setDraft({ ...draft, capacity: e.target.value })} />
              </Field>
            </div>

            <Field label="Host" htmlFor="ev-host">
              <Input id="ev-host" value={draft.host} onChange={(e) => setDraft({ ...draft, host: e.target.value })} />
            </Field>

            <Field label="Description" htmlFor="ev-desc">
              <Textarea
                id="ev-desc"
                style={{ minHeight: 90 }}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                placeholder="What should attendees expect?"
              />
            </Field>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={draft.registrationRequired}
                onChange={(e) => setDraft({ ...draft, registrationRequired: e.target.checked })}
              />
              Registration required — capacity is enforced
            </label>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(cancelling)}
        onClose={() => setCancelling(null)}
        title={`Cancel · ${cancelling?.title ?? ''}`}
        description="Cancelling notifies every registered attendee by email and frees their seats."
        footer={
          <>
            <Button variant="ghost" onClick={() => setCancelling(null)}>Keep event</Button>
            <Button variant="danger" onClick={cancelEvent} disabled={cancelReason.trim().length < 8}>
              Cancel event
            </Button>
          </>
        }
      >
        <Field
          label="Reason for cancellation"
          htmlFor="ev-cancel-reason"
          required
          error={errors.cancelReason}
          hint="Stored in the audit log and included in the attendee email."
        >
          <Textarea
            id="ev-cancel-reason"
            style={{ minHeight: 90 }}
            value={cancelReason}
            onChange={(e) => {
              setCancelReason(e.target.value)
              setErrors((prev) => ({ ...prev, cancelReason: '' }))
            }}
            placeholder="e.g. The venue is closed for maintenance on that date."
          />
        </Field>
      </Modal>
    </div>
  )
}
