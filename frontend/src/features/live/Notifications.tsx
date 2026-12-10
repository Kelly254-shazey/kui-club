import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { http } from '@/api/http'
import { Button } from '@/components/ui/Button'
import { PageHeader } from '@/components/ui/PageHeader'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'

type Notification = { notification_id: number; title: string; body: string; created_at: string; read_at: string | null }
type Inbox = { data: { data: Notification[]; current_page: number; last_page: number } }

export default function Notifications() {
  const [page, setPage] = useState(1)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const client = useQueryClient()
  const inbox = useQuery({ queryKey: ['laravel', 'notifications', page], queryFn: () => http.get<Inbox>(`/notifications?page=${page}`), refetchInterval: 30000, refetchOnWindowFocus: true })
  async function markRead(id?: number) {
    setActionError(''); setBusy(true)
    try {
      await http.patch(id == null ? '/notifications/read-all' : `/notifications/${id}/read`)
      await client.invalidateQueries({ queryKey: ['laravel', 'notifications'] })
    } catch (error) { setActionError(error instanceof Error ? error.message : 'Could not update notifications.') }
    finally { setBusy(false) }
  }
  const items = inbox.data?.data.data
  return <div className="container page">
    <PageHeader title="Notifications" description="Your club updates." actions={<Button variant="secondary" onClick={() => void markRead()} disabled={busy || !items?.length}>Mark all read</Button>} />
    {inbox.isLoading && <Skeleton style={{ height: 100 }} />}
    {inbox.error && <ErrorState title="Could not load notifications" message={inbox.error instanceof Error ? inbox.error.message : undefined} onRetry={() => void inbox.refetch()} />}
    {actionError && <p role="alert">{actionError}</p>}
    {items?.length === 0 && <p className="muted">You have no notifications.</p>}
    <div className="stack">{items?.map(item => <article className="card card-pad-lg" key={item.notification_id}>
      <h2 className="h3">{item.title}</h2><p>{item.body}</p><p className="hint">{item.created_at}{item.read_at ? ' · Read' : ' · Unread'}</p>
      {!item.read_at && <Button size="sm" variant="secondary" disabled={busy} onClick={() => void markRead(item.notification_id)}>Mark read</Button>}
    </article>)}</div>
    {inbox.data && inbox.data.data.last_page > 1 && <div className="row" style={{ marginTop: 20 }}><Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button><span>Page {inbox.data.data.current_page} of {inbox.data.data.last_page}</span><Button variant="secondary" disabled={page >= inbox.data.data.last_page} onClick={() => setPage(page + 1)}>Next</Button></div>}
  </div>
}
