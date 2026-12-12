import { useState, type FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { http } from '@/api/http'
import { asList, parsePage, text, time, type RecordData } from '@/api/laravel'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { PageHeader } from '@/components/ui/PageHeader'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { ActionFeedback } from './shared'
import { useAction } from './useAction'

const EVENT_TYPES = ['hackathon', 'coding_night', 'workshop', 'seminar', 'talk', 'competition', 'group_discussion', 'forum', 'other']

const toSqlDate = (value: string) => value ? value.replace('T', ' ') + (value.length === 16 ? ':00' : '') : ''

/** /admin/events — real Laravel event CRUD, publishing, invitations and invitation responses. */
export default function AdminEvents() {
  const client = useQueryClient()
  const { busy, error, message, run } = useAction()
  const [page, setPage] = useState(1)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [eventType, setEventType] = useState('workshop')
  const [startsAt, setStartsAt] = useState('')
  const [endsAt, setEndsAt] = useState('')
  const [venue, setVenue] = useState('')
  const [meetingUrl, setMeetingUrl] = useState('')
  const [organizerName, setOrganizerName] = useState('')
  const [visibility, setVisibility] = useState('public')
  const [registrationEnabled, setRegistrationEnabled] = useState(true)
  const [capacity, setCapacity] = useState('')
  const [opensAt, setOpensAt] = useState('')
  const [closesAt, setClosesAt] = useState('')
  const [cancelId, setCancelId] = useState('')
  const [cancelReason, setCancelReason] = useState('')
  const [inviteEventId, setInviteEventId] = useState('')
  const [invitedUserId, setInvitedUserId] = useState('')
  const [invitationMessage, setInvitationMessage] = useState('')

  const events = useQuery({
    queryKey: ['laravel', 'admin-events', page],
    queryFn: () => http.get<unknown>(`/events?page=${page}`),
  })
  const invitations = useQuery({
    queryKey: ['laravel', 'my-event-invitations'],
    queryFn: () => http.get<unknown>('/events/my-event-invitations'),
  })
  const sentInvitations = useQuery({
    queryKey: ['laravel', 'my-sent-event-invitations'],
    queryFn: () => http.get<unknown>('/events/my-sent-event-invitations'),
  })

  const eventList = events.data ? parsePage<RecordData>(events.data) : null
  const invitationList = invitations.data ? asList<RecordData>(invitations.data) : []
  const sentList = sentInvitations.data ? asList<RecordData>(sentInvitations.data) : []

  async function create(event: FormEvent) {
    event.preventDefault()
    await run(async () => {
      const payload: RecordData = {
        title,
        description: description || null,
        event_type: eventType,
        starts_at: toSqlDate(startsAt),
        ends_at: toSqlDate(endsAt),
        venue: venue || null,
        meeting_url: meetingUrl || null,
        organizer_name: organizerName || null,
        visibility,
        registration_enabled: registrationEnabled,
        capacity: capacity ? Number(capacity) : null,
      }
      if (opensAt) payload.registration_opens_at = toSqlDate(opensAt)
      if (closesAt) payload.registration_closes_at = toSqlDate(closesAt)
      await http.post('/events', payload)
      setTitle(''); setDescription(''); setStartsAt(''); setEndsAt(''); setCapacity('')
      await client.invalidateQueries({ queryKey: ['laravel', 'admin-events'] })
    }, 'Event created.')
  }

  async function publish(id: unknown) {
    await run(async () => {
      await http.patch(`/events/${encodeURIComponent(text(id))}/publish`)
      await client.invalidateQueries({ queryKey: ['laravel', 'admin-events'] })
    }, 'Event published.')
  }

  async function cancel(event: FormEvent) {
    event.preventDefault()
    await run(async () => {
      await http.patch(`/events/${encodeURIComponent(cancelId)}/cancel`, { reason: cancelReason })
      setCancelReason('')
      await client.invalidateQueries({ queryKey: ['laravel', 'admin-events'] })
    }, 'Event cancelled and registrations updated by the database.')
  }

  async function remove(id: unknown) {
    await run(async () => {
      await http.delete(`/events/${encodeURIComponent(text(id))}`)
      await client.invalidateQueries({ queryKey: ['laravel', 'admin-events'] })
    }, 'Event deleted.')
  }

  async function invite(event: FormEvent) {
    event.preventDefault()
    await run(async () => {
      await http.post(`/events/${encodeURIComponent(inviteEventId)}/invitations`, {
        invited_user_id: Number(invitedUserId),
        invitation_message: invitationMessage || null,
      })
      setInvitationMessage('')
      await client.invalidateQueries({ queryKey: ['laravel', 'my-sent-event-invitations'] })
    }, 'Invitation sent.')
  }

  async function respond(invitationId: unknown, response: 'accept' | 'decline') {
    await run(async () => {
      await http.patch(`/events/${encodeURIComponent(text(invitationId))}/respond`, { response })
      await client.invalidateQueries({ queryKey: ['laravel', 'my-event-invitations'] })
    }, `Invitation ${response}ed.`)
  }

  return (
    <div className="container page">
      <PageHeader title="Events" description="Upcoming public events from /api/v1/events, plus publishing, cancellation and invitations." />
      {events.isLoading && <Skeleton style={{ height: 100 }} />}
      {events.error && <ErrorState title="Could not load events" message={events.error instanceof Error ? events.error.message : undefined} onRetry={() => void events.refetch()} />}
      {eventList && eventList.items.length === 0 && <p className="muted">No upcoming public events.</p>}
      <div className="stack">
        {eventList?.items.map((item, index) => {
          const id = text(item.event_id ?? item.id ?? index)
          return (
            <article className="card card-pad-lg" key={id}>
              <h2 className="h3">{text(item.title)}</h2>
              <p>{time(item.starts_at)}{item.venue ? ` · ${text(item.venue)}` : ''}</p>
              <p className="hint">Status: {text(item.lifecycle_status ?? item.status)} · Visibility: {text(item.visibility)}</p>
              <div className="row">
                <Button size="sm" disabled={busy} onClick={() => void publish(id)}>Publish</Button>
                <Button size="sm" variant="secondary" onClick={() => setCancelId(id)}>Use for cancellation</Button>
                <Button size="sm" variant="secondary" onClick={() => setInviteEventId(id)}>Use for invitation</Button>
                <Button size="sm" variant="danger" disabled={busy} onClick={() => void remove(id)}>Delete</Button>
              </div>
            </article>
          )
        })}
      </div>
      {eventList && eventList.lastPage > 1 && (
        <div className="row" style={{ marginTop: 16 }}>
          <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
          <span>Page {eventList.page} of {eventList.lastPage}</span>
          <Button variant="secondary" size="sm" disabled={page >= eventList.lastPage} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      )}

      <form className="card card-pad-lg stack" style={{ marginTop: 24 }} onSubmit={(event) => void create(event)}>
        <h2 className="h2">Create an event</h2>
        <p className="hint">Requires the events.create permission in Laravel. Draft events are not public until published.</p>
        <Field label="Title" htmlFor="admin-event-title" required>
          <Input id="admin-event-title" required maxLength={300} value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Description" htmlFor="admin-event-description">
          <Textarea id="admin-event-description" value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <Field label="Event type" htmlFor="admin-event-type" required>
          <Select id="admin-event-type" value={eventType} onChange={(e) => setEventType(e.target.value)}>
            {EVENT_TYPES.map((type) => <option key={type} value={type}>{type.replace('_', ' ')}</option>)}
          </Select>
        </Field>
        <Field label="Starts at" htmlFor="admin-event-starts" required>
          <Input id="admin-event-starts" type="datetime-local" required value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
        </Field>
        <Field label="Ends at" htmlFor="admin-event-ends" required>
          <Input id="admin-event-ends" type="datetime-local" required value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
        </Field>
        <Field label="Venue" htmlFor="admin-event-venue">
          <Input id="admin-event-venue" maxLength={300} value={venue} onChange={(e) => setVenue(e.target.value)} />
        </Field>
        <Field label="Meeting URL" htmlFor="admin-event-meeting">
          <Input id="admin-event-meeting" type="url" maxLength={1000} value={meetingUrl} onChange={(e) => setMeetingUrl(e.target.value)} />
        </Field>
        <Field label="Organiser" htmlFor="admin-event-organizer">
          <Input id="admin-event-organizer" maxLength={180} value={organizerName} onChange={(e) => setOrganizerName(e.target.value)} />
        </Field>
        <Field label="Visibility" htmlFor="admin-event-visibility" required>
          <Select id="admin-event-visibility" value={visibility} onChange={(e) => setVisibility(e.target.value)}>
            <option value="public">Public</option><option value="members">Members</option><option value="private">Private</option>
          </Select>
        </Field>
        <Field label="Capacity" htmlFor="admin-event-capacity">
          <Input id="admin-event-capacity" type="number" min={1} value={capacity} onChange={(e) => setCapacity(e.target.value)} />
        </Field>
        <Field label="Registration opens at" htmlFor="admin-event-opens">
          <Input id="admin-event-opens" type="datetime-local" value={opensAt} onChange={(e) => setOpensAt(e.target.value)} />
        </Field>
        <Field label="Registration closes at" htmlFor="admin-event-closes">
          <Input id="admin-event-closes" type="datetime-local" value={closesAt} onChange={(e) => setClosesAt(e.target.value)} />
        </Field>
        <label><input type="checkbox" checked={registrationEnabled} onChange={(e) => setRegistrationEnabled(e.target.checked)} /> Registration enabled</label>
        <div><Button type="submit" loading={busy} disabled={busy}>Create event</Button></div>
      </form>

      <form className="card card-pad-lg stack" style={{ marginTop: 20 }} onSubmit={(event) => void cancel(event)}>
        <h2 className="h3">Cancel an event</h2>
        <Field label="Event id" htmlFor="admin-event-cancel-id" required>
          <Input id="admin-event-cancel-id" type="number" min={1} required value={cancelId} onChange={(e) => setCancelId(e.target.value)} />
        </Field>
        <Field label="Reason" htmlFor="admin-event-cancel-reason" required hint="Stored in event_change_logs by the database.">
          <Textarea id="admin-event-cancel-reason" required maxLength={1000} value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} />
        </Field>
        <div><Button type="submit" variant="danger" loading={busy} disabled={busy || !cancelId || !cancelReason}>Cancel event</Button></div>
      </form>

      <section className="stack" style={{ marginTop: 24 }}>
        <h2 className="h2">Invitations</h2>
        <form className="card card-pad-lg stack" onSubmit={(event) => void invite(event)}>
          <Field label="Event id" htmlFor="admin-invite-event" required>
            <Input id="admin-invite-event" type="number" min={1} required value={inviteEventId} onChange={(e) => setInviteEventId(e.target.value)} />
          </Field>
          <Field label="Invited user id" htmlFor="admin-invite-user" required>
            <Input id="admin-invite-user" type="number" min={1} required value={invitedUserId} onChange={(e) => setInvitedUserId(e.target.value)} />
          </Field>
          <Field label="Message" htmlFor="admin-invite-message">
            <Textarea id="admin-invite-message" maxLength={1500} value={invitationMessage} onChange={(e) => setInvitationMessage(e.target.value)} />
          </Field>
          <div><Button type="submit" loading={busy} disabled={busy || !inviteEventId || !invitedUserId}>Send invitation</Button></div>
        </form>
        <div className="stack">
          {invitationList.map((invitation, index) => {
            const id = text(invitation.invitation_id ?? invitation.event_invitation_id ?? index)
            return (
              <article className="card card-pad-lg" key={id}>
                <p>Invitation #{id} · {text(invitation.invitation_status ?? invitation.status)} · {text(invitation.title)}</p>
                <div className="row">
                  <Button size="sm" disabled={busy} onClick={() => void respond(id, 'accept')}>Accept</Button>
                  <Button size="sm" variant="secondary" disabled={busy} onClick={() => void respond(id, 'decline')}>Decline</Button>
                </div>
              </article>
            )
          })}
        </div>
        {sentList.length > 0 && <p className="hint">{sentList.length} invitation(s) sent by your account: {sentList.map((i) => text(i.invitation_id ?? i.event_invitation_id)).filter(Boolean).join(', ')}</p>}
      </section>
      <ActionFeedback error={error} message={message} />
    </div>
  )
}
