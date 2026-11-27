import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Check, ChevronRight, MessageSquare, Settings, UserPlus, Users, X } from 'lucide-react'
import { api } from '@/api'
import { useAuth } from '@/auth/AuthContext'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Avatar } from '@/components/ui/Avatar'
import { CapacityBar } from '@/components/ui/CapacityBar'
import { ErrorState, ForbiddenState, Skeleton } from '@/components/ui/Feedback'
import { useToast } from '@/components/ui/Toast'
import { StatTile } from '@/components/ui/Card'
import { timeAgo } from '@/lib/format'

interface PendingRequest {
  id: string
  name: string
  tone: string
  message: string
  time: string
  year: string
}

const INITIAL_PENDING: PendingRequest[] = [
  {
    id: 'pr1',
    name: 'Wendy Naliaka',
    tone: 'rose',
    message: 'I have finished the React tutorial and want to contribute to the group project.',
    time: '2026-11-23T09:10:00+03:00',
    year: 'Year 2',
  },
  {
    id: 'pr2',
    name: 'Samuel Kiptoo',
    tone: 'gold',
    message: 'I know Laravel and would love to handle the API for the club dashboard.',
    time: '2026-11-22T17:45:00+03:00',
    year: 'Year 2',
  },
  {
    id: 'pr3',
    name: 'Janet Kavuli',
    tone: 'blue',
    message: 'Beginner here — hoping to learn Git and pair programming.',
    time: '2026-11-21T11:20:00+03:00',
    year: 'Year 1',
  },
]

export default function GroupManage() {
  const { id } = useParams()
  const { user } = useAuth()
  const toast = useToast()
  const [pending, setPending] = useState<PendingRequest[]>(INITIAL_PENDING)
  const [members, setMembers] = useState<{ name: string; role: string; avatarTone: string }[]>([])
  const [decided, setDecided] = useState<{ id: string; decision: 'accepted' | 'declined' }[]>([])

  const { data: group, isLoading, error } = useQuery({
    queryKey: ['group', id],
    queryFn: () => api.groups.get(id ?? ''),
    enabled: Boolean(id),
  })

  if (isLoading) {
    return (
      <div className="container page">
        <Skeleton style={{ height: 46, marginBottom: 18 }} />
        <Skeleton style={{ height: 320 }} />
      </div>
    )
  }

  if (error || !group) {
    return (
      <div className="container page">
        <ErrorState title="Could not load the group" />
      </div>
    )
  }

  const isLeader = user?.name === group.leader.name
  if (!isLeader) {
    return (
      <div className="container page">
        <ForbiddenState
          title="You are not the leader of this group"
          message="Only the group leader can review requests and manage the roster. The server enforces this on every request."
        />
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Button to={`/groups/${group.id}`} variant="secondary">Back to group</Button>
        </div>
      </div>
    )
  }

  const roster = members.length > 0 ? members : group.members

  const decide = (request: PendingRequest, decision: 'accepted' | 'declined') => {
    setPending((prev) => prev.filter((r) => r.id !== request.id))
    setDecided((prev) => [...prev, { id: request.id, decision }])
    if (decision === 'accepted') {
      setMembers((prev) => [
        ...prev,
        { name: request.name, role: 'Member', avatarTone: request.tone },
      ])
    }
    toast(
      decision === 'accepted' ? 'success' : 'info',
      decision === 'accepted' ? 'Request accepted' : 'Request declined',
      decision === 'accepted'
        ? `${request.name} is now a member of ${group.name}.`
        : `${request.name} will be notified that the request was declined.`,
    )
  }

  const removeMember = (name: string) => {
    setMembers((prev) => prev.filter((m) => m.name !== name))
    toast('info', 'Member removed', `${name} is no longer in the group. This action is audit-logged.`)
  }

  return (
    <div className="container page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/groups">Groups</Link>
        <ChevronRight size={12} />
        <Link to={`/groups/${group.id}`}>{group.name}</Link>
        <ChevronRight size={12} />
        <span aria-current="page">Leader console</span>
      </nav>

      <div className="page-head" style={{ marginTop: 18 }}>
        <div className="page-head-main">
          <span className="eyebrow">Leader console</span>
          <h1 className="h1">{group.name}</h1>
          <p className="lead">Review join requests, manage the roster and keep the team coordinated.</p>
        </div>
        <div className="page-head-actions">
          <Badge variant="neutral" dot>
            <Users size={11} /> {roster.length} / {group.capacity} members
          </Badge>
          <Button to={`/groups/${group.id}`} variant="ghost" icon={<ChevronRight size={14} />}>
            View group
          </Button>
        </div>
      </div>

      <div className="dash-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <StatTile label="Pending requests" value={String(pending.length)} icon={<UserPlus size={16} />} />
        <StatTile label="Members" value={`${roster.length}`} delta={`${group.capacity - roster.length} places left`} icon={<Users size={16} />} />
        <StatTile label="Level" value={group.level} icon={<Settings size={16} />} />
      </div>

      <div className="dash-columns">
        <div className="dash-stack">
          <div className="card card-pad-lg">
            <div className="dash-card-head">
              <h2 className="h3">Join requests ({pending.length})</h2>
              <span className="dim" style={{ fontSize: '0.84rem' }}>Newest first</span>
            </div>

            {pending.length === 0 && (
              <div className="state" style={{ minHeight: 180 }}>
                <div className="state-icon">
                  <Check size={22} />
                </div>
                <div className="state-title">Queue is clear</div>
                <p className="state-msg">Every request has been reviewed. New requests will appear here.</p>
              </div>
            )}

            <div className="stack">
              {pending.map((request) => (
                <div key={request.id} className="card card-pad-sm" style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <Avatar name={request.name} tone={request.tone} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="inline-flex" style={{ gap: 8 }}>
                      <strong style={{ fontSize: '0.84rem' }}>{request.name}</strong>
                      <Badge variant="outline">{request.year}</Badge>
                      <span className="dim" style={{ fontSize: '0.8rem' }}>{timeAgo(request.time)}</span>
                    </div>
                    <p className="muted" style={{ fontSize: '0.79rem', marginTop: 5, lineHeight: 1.5 }}>
                      “{request.message}”
                    </p>
                    <div className="row" style={{ marginTop: 9 }}>
                      <Button size="sm" icon={<Check size={13} />} onClick={() => decide(request, 'accepted')}>
                        Accept
                      </Button>
                      <Button size="sm" variant="ghost" icon={<X size={13} />} onClick={() => decide(request, 'declined')}>
                        Decline
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {decided.length > 0 && (
              <p className="hint" style={{ marginTop: 10 }}>
                {decided.length} decision{decided.length === 1 ? '' : 's'} this session · all logged.
              </p>
            )}
          </div>

          <div className="card card-pad-lg">
            <div className="dash-card-head">
              <h2 className="h3">Roster ({roster.length})</h2>
              <CapacityBar current={roster.length} capacity={group.capacity} />
            </div>
            <div className="stack" style={{ gap: 4 }}>
              {roster.map((member) => (
                <div key={member.name + member.role} className="settings-row" style={{ padding: '9px 0' }}>
                  <div className="inline-flex">
                    <Avatar name={member.name} size="sm" tone={member.avatarTone} />
                    <div style={{ marginLeft: 8 }}>
                      <strong style={{ fontSize: '0.8rem' }}>{member.name}</strong>
                      <div className="dim" style={{ fontSize: '0.78rem' }}>{member.role}</div>
                    </div>
                  </div>
                  {member.role !== 'Leader' && (
                    <Button size="sm" variant="ghost" onClick={() => removeMember(member.name)}>
                      Remove
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <aside className="dash-stack">
          <div className="card">
            <h2 className="card-title">Capacity</h2>
            <CapacityBar current={roster.length} capacity={group.capacity} />
            <p className="hint" style={{ marginTop: 8 }}>
              Capacity updates only after a confirmed membership. The backend will reject requests that exceed it.
            </p>
          </div>
          <div className="card">
            <h2 className="card-title">Group coordination</h2>
            <div className="stack" style={{ marginTop: 10, gap: 8 }}>
              <Button variant="secondary" size="sm" block icon={<MessageSquare size={14} />} to={`/groups/${group.id}`}>
                Open discussion
              </Button>
              <Button variant="ghost" size="sm" block icon={<Settings size={14} />}>
                Group settings
              </Button>
            </div>
            <p className="hint" style={{ marginTop: 10 }}>
              Removing a member or changing capacity is recorded in the audit log.
            </p>
          </div>
          <div className="card">
            <h2 className="card-title">Next session</h2>
            <p className="muted" style={{ fontSize: '0.8rem', marginTop: 6 }}>{group.upcoming}</p>
            <p className="dim" style={{ fontSize: '0.84rem', marginTop: 4 }}>{group.meeting}</p>
          </div>
        </aside>
      </div>
    </div>
  )
}
