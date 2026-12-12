import { useState, type FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { http } from '@/api/http'
import { text, type RecordData } from '@/api/laravel'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Field'
import { PageHeader } from '@/components/ui/PageHeader'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { ActionFeedback } from './shared'
import { useAction } from './useAction'

type Notification = {
  notification_id: number
  notification_type?: string | null
  title: string
  body: string
  created_at: string
  read_at: string | null
}
type Inbox = { data: { notifications: Notification[]; unread_count: number }; meta?: { pagination?: { current_page: number; last_page: number } } }
type Preferences = { data: { preferences: RecordData[] } }

/**
 * GET /api/v1/notifications returns `{ data: { notifications, unread_count }, meta: { pagination } }`.
 * POST /notifications/read-all marks everything read. This backend does NOT expose
 * a single-notification read route, so no per-item button is offered.
 */
export default function Notifications() {
  const [page, setPage] = useState(1)
  const client = useQueryClient()
  const { busy, error, message, run } = useAction()
  const [prefType, setPrefType] = useState('')
  const [prefChannel, setPrefChannel] = useState('in_app')
  const [prefEnabled, setPrefEnabled] = useState(true)

  const inbox = useQuery({
    queryKey: ['laravel', 'notifications', page],
    queryFn: () => http.get<Inbox>(`/notifications?page=${page}&per_page=15`),
    refetchInterval: 30000,
    refetchOnWindowFocus: true,
  })
  const preferences = useQuery({
    queryKey: ['laravel', 'notification-preferences'],
    queryFn: () => http.get<Preferences>('/notifications/preferences'),
  })

  async function markAllRead() {
    await run(async () => {
      await http.post('/notifications/read-all')
      await client.invalidateQueries({ queryKey: ['laravel', 'notifications'] })
    }, 'All notifications marked as read.')
  }

  async function savePreference(event: FormEvent) {
    event.preventDefault()
    await run(async () => {
      await http.put('/notifications/preferences', {
        preferences: [{ notification_type: prefType, channel: prefChannel, is_enabled: prefEnabled }],
      })
      await client.invalidateQueries({ queryKey: ['laravel', 'notification-preferences'] })
    }, 'Notification preference saved.')
  }

  const items = inbox.data?.data?.notifications ?? []
  const pagination = inbox.data?.meta?.pagination
  const currentPage = pagination?.current_page ?? page
  const lastPage = pagination?.last_page ?? 1
  const unread = inbox.data?.data?.unread_count ?? 0
  const prefList = preferences.data?.data?.preferences ?? []

  return (
    <div className="container page">
      <PageHeader
        title="Notifications"
        description={`Your club updates. ${unread} unread.`}
        actions={<Button variant="secondary" onClick={() => void markAllRead()} disabled={busy || !unread}>Mark all read</Button>}
      />
      {inbox.isLoading && <Skeleton style={{ height: 100 }} />}
      {inbox.error && (
        <ErrorState title="Could not load notifications" message={inbox.error instanceof Error ? inbox.error.message : undefined} onRetry={() => void inbox.refetch()} />
      )}
      {inbox.data && items.length === 0 && <p className="muted">You have no notifications.</p>}
      <div className="stack">
        {items.map((item) => (
          <article className="card card-pad-lg" key={item.notification_id}>
            <h2 className="h3">{item.title}</h2>
            <p>{item.body}</p>
            <p className="hint">{item.created_at}{item.read_at ? ' · Read' : ' · Unread'}</p>
          </article>
        ))}
      </div>
      {lastPage > 1 && (
        <div className="row" style={{ marginTop: 20 }}>
          <Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
          <span>Page {currentPage} of {lastPage}</span>
          <Button variant="secondary" disabled={page >= lastPage} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      )}
      <p className="hint" style={{ marginTop: 16 }}>
        This backend exposes only mark-all-read; there is no single-notification read endpoint, so
        individual "mark read" controls are not shown.
      </p>

      <section className="card card-pad-lg stack" style={{ marginTop: 24 }}>
        <h2 className="h2">Notification preferences</h2>
        {preferences.isLoading && <Skeleton style={{ height: 60 }} />}
        {preferences.error && (
          <ErrorState title="Could not load preferences" message={preferences.error instanceof Error ? preferences.error.message : undefined} onRetry={() => void preferences.refetch()} />
        )}
        {preferences.data && prefList.length === 0 && <p className="muted">No explicit preferences are configured; database defaults apply.</p>}
        <div className="stack">
          {prefList.map((pref, index) => (
            <p key={index} className="hint">
              {text(pref.notification_type)} · {text(pref.channel)} · {pref.is_enabled ? 'enabled' : 'disabled'}
            </p>
          ))}
        </div>
        <form className="stack" onSubmit={(event) => void savePreference(event)}>
          <Field label="Notification type" htmlFor="notification-pref-type" required hint="A type key used by the platform, e.g. event.reminder.">
            <Input id="notification-pref-type" required maxLength={60} value={prefType} onChange={(e) => setPrefType(e.target.value)} />
          </Field>
          <Field label="Channel" htmlFor="notification-pref-channel">
            <Select id="notification-pref-channel" value={prefChannel} onChange={(e) => setPrefChannel(e.target.value)}>
              <option value="in_app">In-app</option><option value="email">Email</option><option value="sms">SMS</option><option value="push">Push</option>
            </Select>
          </Field>
          <label><input type="checkbox" checked={prefEnabled} onChange={(e) => setPrefEnabled(e.target.checked)} /> Enabled</label>
          <div><Button type="submit" loading={busy} disabled={busy || !prefType}>Save preference</Button></div>
        </form>
      </section>
      <ActionFeedback error={error} message={message} />
    </div>
  )
}
