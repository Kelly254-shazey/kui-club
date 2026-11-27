import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Calendar,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Link2,
  Lock,
  MessageSquare,
  Send,
  Settings,
  Users,
} from 'lucide-react'
import { api } from '@/api'
import { useAuth } from '@/auth/AuthContext'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Avatar } from '@/components/ui/Avatar'
import { AvatarStack } from '@/components/ui/Avatar'
import { CapacityBar } from '@/components/ui/CapacityBar'
import { Modal } from '@/components/ui/Modal'
import { Field, Textarea } from '@/components/ui/Field'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { useToast } from '@/components/ui/Toast'
import { formatDate } from '@/lib/format'

export default function GroupDetail() {
  const { id } = useParams()
  const { isAuthenticated, user, can } = useAuth()
  const toast = useToast()
  const [joinOpen, setJoinOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [requestStatus, setRequestStatus] = useState<string | null>(null)

  const { data: group, isLoading, error } = useQuery({
    queryKey: ['group', id],
    queryFn: () => api.groups.get(id ?? ''),
    enabled: Boolean(id),
  })

  if (isLoading) {
    return (
      <div className="container page">
        <Skeleton style={{ height: 240, marginBottom: 18 }} />
        <div className="grid-2">
          <Skeleton style={{ height: 260 }} />
          <Skeleton style={{ height: 260 }} />
        </div>
      </div>
    )
  }

  if (error || !group) {
    return (
      <div className="container page">
        <ErrorState title="Group not found" message="It may have been disbanded or made private." />
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Button to="/groups" variant="secondary">Back to groups</Button>
        </div>
      </div>
    )
  }

  const isLeader = user?.name === group.leader.name
  const isFull = group.members.length >= group.capacity
  const hasRequested = requestStatus === 'pending' || group.requestStatus === 'pending'

  const requestJoin = async () => {
    if (!isAuthenticated) {
      toast('info', 'Sign in to join', 'Create a free account to request a place in a group.')
      return
    }
    setSending(true)
    await api.groups.join(group.id, message)
    setSending(false)
    setRequestStatus('pending')
    setJoinOpen(false)
    setMessage('')
    toast('success', 'Request sent', `Your request to join ${group.name} is waiting for the leader.`)
  }

  return (
    <div className="container page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <ChevronRight size={12} />
        <Link to="/groups">Groups</Link>
        <ChevronRight size={12} />
        <span aria-current="page">{group.name}</span>
      </nav>

      <div style={{ marginTop: 18, position: 'relative', borderRadius: 20, overflow: 'hidden', border: '1px solid var(--line)' }}>
        <img src={group.cover} alt="" style={{ width: '100%', height: 230, objectFit: 'cover' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, transparent 20%, rgba(4,38,44,.92))' }} />
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 'clamp(18px, 4vw, 34px)' }}>
          <div className="inline-flex" style={{ gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
            <Badge variant={group.status === 'full' ? 'warning' : 'mint'}>
              {group.status === 'full' ? 'Full' : 'Recruiting'}
            </Badge>
            <Badge variant="outline">{group.level}</Badge>
            {hasRequested && <Badge variant="info">Request pending</Badge>}
          </div>
          <h1 className="h1" style={{ color: '#ffffff' }}>{group.name}</h1>
          <p style={{ color: 'rgba(236,248,245,.7)', marginTop: 4, maxWidth: 640 }}>{group.description}</p>
        </div>
      </div>

      <div className="detail-hero" style={{ marginTop: 24 }}>
        <div className="detail-main">
          <div className="card card-pad-lg">
            <h2 className="h3" style={{ marginBottom: 10 }}>About the group</h2>
            <p className="muted" style={{ lineHeight: 1.7 }}>{group.description}</p>
            <div className="check-list" style={{ marginTop: 16 }}>
              <div className="check-item">
                <span className="check-icon"><Calendar size={11} /></span>
                <span>Meets {group.meeting}</span>
              </div>
              <div className="check-item">
                <span className="check-icon"><Users size={11} /></span>
                <span>{group.members.length} of {group.capacity} places filled</span>
              </div>
              <div className="check-item">
                <span className="check-icon"><CheckCircle2 size={11} /></span>
                <span>Founded {formatDate(group.createdAt)}</span>
              </div>
            </div>
            <div style={{ marginTop: 16 }}>
              <CapacityBar current={group.members.length} capacity={group.capacity} />
            </div>
          </div>

          <div className="card card-pad-lg">
            <div className="dash-card-head">
              <h2 className="h3">Upcoming session</h2>
              <Badge variant="mint">Next</Badge>
            </div>
            <div className="inline-flex" style={{ alignItems: 'flex-start', gap: 12 }}>
              <span className="feature-icon" style={{ width: 40, height: 40, marginBottom: 0 }}>
                <Calendar size={18} />
              </span>
              <div>
                <strong style={{ fontSize: '0.9rem' }}>{group.upcoming.split('·')[0]}</strong>
                <div className="dim" style={{ fontSize: '0.88rem', marginTop: 2 }}>
                  {group.upcoming.split('·')[1] ?? ''} · {group.meeting.split('·')[1] ?? ''}
                </div>
              </div>
            </div>
          </div>

          <div className="card card-pad-lg">
            <div className="dash-card-head">
              <h2 className="h3">Group discussion</h2>
              <span className="dim" style={{ fontSize: '0.84rem' }}>Members only</span>
            </div>
            <div className="notice notice-warning">
              <Lock size={16} />
              <span>
                Group discussions are private to approved members. The backend checks membership before returning
                messages.
              </span>
            </div>
            <div className="stack" style={{ marginTop: 14 }}>
              {[
                { author: group.leader.name, text: 'Reminder: bring your laptop on Thursday. We will deploy the club API together.', time: '2h' },
                { author: group.members[1]?.name ?? 'Member', text: 'I can host the Git walkthrough before the main session.', time: '5h' },
              ].map((item) => (
                <div key={item.author} className="inline-flex" style={{ alignItems: 'flex-start', gap: 9 }}>
                  <Avatar name={item.author} size="sm" tone="cyan" />
                  <div>
                    <div className="inline-flex" style={{ gap: 6 }}>
                      <strong style={{ fontSize: '0.88rem' }}>{item.author}</strong>
                      <span className="dim" style={{ fontSize: '0.78rem' }}>{item.time} ago</span>
                    </div>
                    <p className="muted" style={{ fontSize: '0.78rem' }}>{item.text}</p>
                  </div>
                </div>
              ))}
            </div>
            <Button variant="secondary" size="sm" style={{ marginTop: 14 }} icon={<MessageSquare size={14} />}>
              Open discussion
            </Button>
          </div>
        </div>

        <aside className="detail-aside">
          <div className="card" style={{ borderColor: 'color-mix(in srgb, var(--accent-500) 28%, transparent)' }}>
            <h2 className="card-title">Join this group</h2>
            <p className="hint" style={{ marginTop: 4 }}>
              {isFull ? 'This group is full. You can still send a request in case a place opens.' : 'Send a request with a short message. The leader reviews requests personally.'}
            </p>
            <div style={{ marginBlock: 14 }}>
              <CapacityBar current={group.members.length} capacity={group.capacity} />
            </div>
            <Button block disabled={hasRequested} onClick={() => setJoinOpen(true)} icon={<Send size={15} />}>
              {hasRequested ? 'Request pending' : isFull ? 'Join waitlist' : 'Request to join'}
            </Button>
            {isLeader && (
              <Button to={`/groups/${group.id}/manage`} variant="secondary" block style={{ marginTop: 8 }} icon={<Settings size={15} />}>
                Manage group
              </Button>
            )}
            {isLeader && (
              <p className="hint" style={{ marginTop: 8 }}>
                You are the leader of this group. Accept or decline requests in the leader console.
              </p>
            )}
          </div>

          <div className="card">
            <div className="dash-card-head">
              <h2 className="card-title">Members ({group.members.length})</h2>
              <AvatarStack people={group.members.slice(0, 3).map((m) => ({ name: m.name, tone: m.avatarTone }))} />
            </div>
            <div className="stack" style={{ gap: 8, marginTop: 10 }}>
              {group.members.slice(0, 6).map((member) => (
                <div key={member.name + member.role} className="inline-flex">
                  <Avatar name={member.name} size="sm" tone={member.avatarTone} />
                  <div style={{ marginLeft: 8 }}>
                    <strong style={{ fontSize: '0.78rem' }}>{member.name}</strong>
                    <div className="dim" style={{ fontSize: '0.78rem' }}>{member.role}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h2 className="card-title">Group lead</h2>
            <div className="inline-flex" style={{ marginTop: 10 }}>
              <Avatar name={group.leader.name} tone="blue" />
              <div style={{ marginLeft: 9 }}>
                <strong style={{ fontSize: '0.84rem' }}>{group.leader.name}</strong>
                <div className="dim" style={{ fontSize: '0.8rem' }}>Group leader</div>
              </div>
            </div>
            <div className="row" style={{ marginTop: 12 }}>
              {group.technologies.map((tech) => (
                <span key={tech} className="tag">{tech}</span>
              ))}
            </div>
          </div>

          <div className="card">
            <h2 className="card-title">Shared links</h2>
            <div className="stack" style={{ marginTop: 8, gap: 7 }}>
              <a href="#repo" onClick={(e) => e.preventDefault()} className="inline-flex dim" style={{ fontSize: '0.88rem', gap: 6 }}>
                <Link2 size={13} /> Group repository
              </a>
              <a href="#notes" onClick={(e) => e.preventDefault()} className="inline-flex dim" style={{ fontSize: '0.88rem', gap: 6 }}>
                <ExternalLink size={13} /> Session notes
              </a>
              <a href="#discord" onClick={(e) => e.preventDefault()} className="inline-flex dim" style={{ fontSize: '0.88rem', gap: 6 }}>
                <MessageSquare size={13} /> Discord channel
              </a>
            </div>
          </div>

          <p className="hint" style={{ padding: '0 4px' }}>
            Group membership is managed by {group.leader.name}. Only approved members see the private discussion.
            Your role: {user ? (isLeader ? 'leader' : 'student') : 'guest'}.
            {can('manage_groups') && !isLeader ? ' You also hold group-leader rights on other groups.' : ''}
          </p>
        </aside>
      </div>

      <Modal
        open={joinOpen}
        onClose={() => setJoinOpen(false)}
        title={`Request to join ${group.name}`}
        description="Introduce yourself and tell the leader what you want to learn."
        footer={
          <>
            <Button variant="ghost" onClick={() => setJoinOpen(false)}>Cancel</Button>
            <Button onClick={requestJoin} loading={sending} icon={<Send size={14} />}>Send request</Button>
          </>
        }
      >
        <Field label="Message to the leader" htmlFor="join-message" hint="Keep it short — what you can contribute and why this group.">
          <Textarea
            id="join-message"
            style={{ minHeight: 110 }}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={`Hi ${group.leader.name.split(' ')[0]}, I'm interested in ${group.name} because…`}
          />
        </Field>
        <div className="notice notice-info" style={{ marginTop: 14 }}>
          <Users size={16} />
          <span>
            {group.members.length} / {group.capacity} places filled. Joining updates capacity only after the leader
            accepts.
          </span>
        </div>
      </Modal>
    </div>
  )
}
