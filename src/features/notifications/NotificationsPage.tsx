import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Bell,
  BellOff,
  Calendar,
  CheckCheck,
  CreditCard,
  Handshake,
  Settings,
  Shield,
  Users,
} from 'lucide-react'
import { api } from '@/api'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Tabs } from '@/components/ui/Tabs'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { useToast } from '@/components/ui/Toast'
import { timeAgo } from '@/lib/format'
import type { Notification } from '@/data/types'

const TYPE_ICON: Record<string, typeof Bell> = {
  event: Calendar,
  join: Users,
  collaboration: Handshake,
  payment: CreditCard,
  system: Settings,
  moderation: Shield,
}

export default function NotificationsPage() {
  const toast = useToast()
  const [filter, setFilter] = useState('all')
  const [items, setItems] = useState<Notification[]>([])
  const [emailEvents, setEmailEvents] = useState(true)
  const [emailJoins, setEmailJoins] = useState(false)

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.notifications(),
    refetchInterval: 45_000,
    refetchOnWindowFocus: true,
  })

  useEffect(() => {
    if (data) setItems(data)
  }, [data])

  const unread = items.filter((n) => !n.read).length
  const filtered = filter === 'all' ? items : items.filter((n) => n.type === filter)

  const markRead = async (id: string) => {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
    await api.markNotificationRead(id)
  }

  const markAll = async () => {
    setItems((prev) => prev.map((n) => ({ ...n, read: true })))
    await api.markAllNotificationsRead()
    toast('success', 'All caught up', 'Every notification has been marked as read.')
  }

  return (
    <div className="container page">
      <PageHeader
        eyebrow="Your inbox"
        title="Notifications"
        description="Event reminders, collaboration requests, payment updates and moderation decisions — all in one place."
        actions={
          <>
            <Badge variant={unread > 0 ? 'mint' : 'outline'} dot>
              {unread} unread
            </Badge>
            <Button variant="secondary" size="sm" onClick={markAll} disabled={unread === 0} icon={<CheckCheck size={15} />}>
              Mark all read
            </Button>
          </>
        }
      />

      <div className="dash-columns">
        <div>
          <Tabs
            value={filter}
            onChange={setFilter}
            ariaLabel="Notification type"
            items={[
              { id: 'all', label: 'All', count: items.length },
              { id: 'event', label: 'Events', count: items.filter((n) => n.type === 'event').length },
              { id: 'collaboration', label: 'Collaboration', count: items.filter((n) => n.type === 'collaboration').length },
              { id: 'join', label: 'Groups', count: items.filter((n) => n.type === 'join').length },
              { id: 'payment', label: 'Payments', count: items.filter((n) => n.type === 'payment').length },
              { id: 'moderation', label: 'Moderation', count: items.filter((n) => n.type === 'moderation').length },
            ]}
          />

          <div className="stack" style={{ marginTop: 16 }}>
            {isLoading &&
              Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} style={{ height: 78 }} />)}

            {error && !isLoading && <ErrorState title="Could not load notifications" onRetry={() => refetch()} />}

            {filtered.length === 0 && !isLoading && (
              <EmptyState
                icon={<BellOff size={24} />}
                title="Nothing here"
                message="You are all caught up for this filter."
              />
            )}

            {filtered.map((item) => {
              const Icon = TYPE_ICON[item.type] ?? Bell
              return (
                <article key={item.id} className="notif-item" data-read={item.read}>
                  <span className="notif-icon" data-type={item.type}>
                    <Icon size={16} />
                  </span>
                  <div className="notif-body">
                    <div className="notif-title">{item.title}</div>
                    <p className="notif-msg">{item.message}</p>
                    <div className="notif-time">{timeAgo(item.createdAt)}</div>
                  </div>
                  {!item.read && <span className="unread-dot" role="img" aria-label="Unread" />}
                  {item.href ? (
                    <Link
                      to={item.href}
                      className="btn btn-ghost btn-sm"
                      style={{ padding: '4px 8px' }}
                      onClick={() => markRead(item.id)}
                    >
                      Open
                    </Link>
                  ) : (
                    !item.read && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ padding: '4px 8px' }}
                        onClick={() => markRead(item.id)}
                        aria-label={`Mark “${item.title}” as read`}
                      >
                        Mark read
                      </button>
                    )
                  )}
                </article>
              )
            })}
          </div>
        </div>

        <aside className="dash-stack">
          <div className="card">
            <h2 className="card-title">Delivery preferences</h2>
            <p className="hint" style={{ marginTop: 4, marginBottom: 12 }}>
              Choose what reaches your inbox and what also goes to email.
            </p>
            <div className="settings-row">
              <div className="settings-row-text">
                <strong>Event reminders</strong>
                <span>New events, reminders and changes</span>
              </div>
              <button
                type="button"
                className="switch"
                data-on={emailEvents}
                role="switch"
                aria-checked={emailEvents}
                aria-label="Event reminders by email"
                onClick={() => {
                  setEmailEvents((v) => !v)
                  toast('info', 'Preference saved', 'Event email reminders updated.')
                }}
              />
            </div>
            <div className="settings-row">
              <div className="settings-row-text">
                <strong>Group join requests</strong>
                <span>Only for groups you lead</span>
              </div>
              <button
                type="button"
                className="switch"
                data-on={emailJoins}
                role="switch"
                aria-checked={emailJoins}
                aria-label="Join requests by email"
                onClick={() => {
                  setEmailJoins((v) => !v)
                  toast('info', 'Preference saved', 'Join request emails updated.')
                }}
              />
            </div>
            <p className="hint" style={{ marginTop: 10 }}>
              Notifications are polled every 45 seconds while the tab is open. No push channel is configured yet.
            </p>
          </div>

          <div className="card">
            <h2 className="card-title">Notification triggers</h2>
            <div className="check-list" style={{ marginTop: 10 }}>
              {[
                'Event registration, reminders and cancellations',
                'Group join requests and leader decisions',
                'Collaboration requests and invitations',
                'Payment confirmation and membership expiry',
                'Moderation decisions on your reports',
              ].map((item) => (
                <div className="check-item" key={item}>
                  <span className="check-icon"><CheckCheck size={10} /></span>
                  <span style={{ fontSize: '0.88rem' }}>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h2 className="card-title">Need quiet?</h2>
            <p className="dim" style={{ fontSize: '0.88rem' }}>
              Turn off email above. In-app notifications still arrive, but nothing will interrupt your studies.
            </p>
            <Button variant="ghost" size="sm" block style={{ marginTop: 8 }} icon={<Settings size={14} />}>
              Notification settings
            </Button>
          </div>
        </aside>
      </div>
    </div>
  )
}
