import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowRight,
  Bell,
  BookOpen,
  Calendar,
  Clock,
  FolderKanban,
  Lightbulb,
  MessageCircle,
  Plus,
  Shield,
  Sparkles,
  Upload,
  Users,
} from 'lucide-react'
import { api } from '@/api'
import { useAuth } from '@/auth/AuthContext'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { StatTile } from '@/components/ui/Card'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { ResourceCard } from '@/components/domain/ResourceCard'
import { ProjectCard } from '@/components/domain/ProjectCard'

export default function Dashboard() {
  const { user, isMember, can } = useAuth()
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['dashboard', user?.id],
    queryFn: () => api.dashboard(user),
  })

  if (error) {
    return (
      <div className="container page">
        <ErrorState title="Dashboard did not load" onRetry={() => refetch()} />
      </div>
    )
  }

  const name = user?.name.split(' ')[0] ?? 'Student'

  return (
    <div className="container-wide page" style={{ paddingTop: 'clamp(22px, 3vw, 36px)' }}>
      <div className="dash-header">
        <div>
          <span className="eyebrow">Student dashboard</span>
          <h1 className="h1" style={{ marginTop: 6 }}>Welcome back, {name}</h1>
          <p className="lead" style={{ marginTop: 6 }}>Here is what has been happening while you were away.</p>
        </div>
        <div className="page-head-actions">
          <Button to="/resources/upload" icon={<Upload size={15} />}>
            Upload resource
          </Button>
          <Button to="/projects/new" variant="outline" icon={<Plus size={15} />}>
            Share project
          </Button>
        </div>
      </div>

      {user?.membership === 'expiring' && (
        <div className="notice notice-warning" style={{ marginBottom: 18 }}>
          <Clock size={17} />
          <span>
            Your membership expires on {user.membershipEnd}. Renew now to keep premium resources, recordings and
            priority event access. <Link to="/membership" style={{ color: 'var(--accent-300)', fontWeight: 600 }}>Renew membership</Link>
          </span>
        </div>
      )}

      {isLoading ? (
        <>
          <div className="dash-grid">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} style={{ height: 92 }} />
            ))}
          </div>
          <div className="dash-columns">
            <Skeleton style={{ height: 360 }} />
            <Skeleton style={{ height: 360 }} />
          </div>
        </>
      ) : (
        <>
          <div className="dash-grid">
            <StatTile label="Resources" value={String(data?.stats.resources)} delta="+6 this month" icon={<BookOpen size={16} />} />
            <StatTile label="Projects" value={String(data?.stats.projects)} delta="+3 this month" icon={<FolderKanban size={16} />} />
            <StatTile label="Questions" value={String(data?.stats.questions)} delta="24 unanswered" icon={<MessageCircle size={16} />} />
            <StatTile label="Club members" value={String(data?.stats.members)} delta="+23 this week" icon={<Users size={16} />} />
          </div>

          <div className="dash-columns">
            <div className="dash-stack">
              <div className="card card-pad-lg">
                <div className="dash-card-head">
                  <h2>Recent activity</h2>
                  <Link to="/notifications">View all <ArrowRight size={12} /></Link>
                </div>
                <div className="activity-list">
                  {data?.recentActivity.map((item) => (
                    <div className="activity-item" key={item.id}>
                      <span className="activity-dot" />
                      <span className="activity-text">{item.text}</span>
                      <span className="activity-time">{item.time}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card card-pad-lg">
                <div className="dash-card-head">
                  <h2>Announcements</h2>
                  <Badge variant="gold">Pinned</Badge>
                </div>
                {data?.announcements.map((item) => (
                  <div className="announcement" key={item.id}>
                    <h3>{item.title}</h3>
                    <p>{item.body}</p>
                    <time>{item.date}</time>
                  </div>
                ))}
              </div>

              <div className="card card-pad-lg">
                <div className="dash-card-head">
                  <h2>My resources</h2>
                  <Link to="/resources">Browse <ArrowRight size={12} /></Link>
                </div>
                <div className="stack">
                  {data?.myResources.map((resource) => (
                    <ResourceCard key={resource.id} resource={resource} showStatus />
                  ))}
                </div>
              </div>

              <div className="card card-pad-lg">
                <div className="dash-card-head">
                  <h2>My projects</h2>
                  <Link to="/projects">Showcase <ArrowRight size={12} /></Link>
                </div>
                <div className="card-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
                  {data?.myProjects.slice(0, 2).map((project) => (
                    <ProjectCard key={project.id} project={project} />
                  ))}
                </div>
              </div>
            </div>

            <aside className="dash-stack">
              <div className="profile-card" style={{ padding: 18 }}>
                <div className="inline-flex" style={{ alignItems: 'flex-start', width: '100%' }}>
                  <Avatar name={user?.name ?? 'Student'} size="lg" tone="mint" online />
                  <div style={{ marginLeft: 12 }}>
                    <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1rem' }}>{user?.name}</strong>
                    <div className="dim" style={{ fontSize: '0.84rem' }}>{user?.regNo}</div>
                    <div className="dim" style={{ fontSize: '0.84rem' }}>{user?.department} · {user?.year}</div>
                  </div>
                </div>
                <div className="row" style={{ gap: 5 }}>
                  {isMember ? <Badge variant="mint" dot>Member</Badge> : <Badge variant="outline">Free account</Badge>}
                  <Badge variant="outline">{user?.roles.includes('admin') ? 'Admin' : 'Student'}</Badge>
                  {user?.accountStatus === 'active' && <Badge variant="success">Verified</Badge>}
                </div>
                <Link to="/profile" className="btn btn-secondary btn-sm btn-block">
                  View profile
                </Link>
              </div>

              <div className="card">
                <div className="dash-card-head">
                  <h2>Quick actions</h2>
                </div>
                <div className="stack" style={{ gap: 7 }}>
                  <Link to="/resources/upload" className="dropdown-item" style={{ border: '1px solid var(--line)' }}>
                    <Upload size={15} /> Upload a resource
                  </Link>
                  <Link to="/projects/new" className="dropdown-item" style={{ border: '1px solid var(--line)' }}>
                    <FolderKanban size={15} /> Share a project
                  </Link>
                  <Link to="/questions/ask" className="dropdown-item" style={{ border: '1px solid var(--line)' }}>
                    <MessageCircle size={15} /> Ask a question
                  </Link>
                  <Link to="/groups" className="dropdown-item" style={{ border: '1px solid var(--line)' }}>
                    <Users size={15} /> Join a coding group
                  </Link>
                  <Link to="/discord" className="dropdown-item" style={{ border: '1px solid var(--line)' }}>
                    <Sparkles size={15} /> Discord coding nights
                  </Link>
                </div>
              </div>

              <div className="card">
                <div className="dash-card-head">
                  <h2>My groups</h2>
                  <Link to="/groups">All <ArrowRight size={12} /></Link>
                </div>
                <div className="stack" style={{ gap: 9 }}>
                  {data?.myGroups.map((group) => (
                    <div key={group.id} className="inline-flex">
                      <Avatar name={group.leader.name} size="sm" tone="blue" />
                      <div style={{ marginLeft: 8 }}>
                        <strong style={{ fontSize: '0.78rem' }}>{group.name}</strong>
                        <div className="dim" style={{ fontSize: '0.78rem' }}>{group.meeting.split('·')[0]}</div>
                      </div>
                      <Badge variant="outline" style={{ marginLeft: 'auto' }}>{group.members.length}/{group.capacity}</Badge>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card">
                <div className="dash-card-head">
                  <h2>Registered events</h2>
                  <Link to="/events">Calendar <ArrowRight size={12} /></Link>
                </div>
                <div className="stack" style={{ gap: 9 }}>
                  {data?.registeredEvents.map((event) => (
                    <div key={event.id} className="inline-flex" style={{ alignItems: 'flex-start' }}>
                      <span className="feature-icon" style={{ width: 34, height: 34, marginBottom: 0, borderRadius: 8 }}>
                        <Calendar size={15} />
                      </span>
                      <div style={{ marginLeft: 8 }}>
                        <strong style={{ fontSize: '0.78rem' }}>{event.title}</strong>
                        <div className="dim" style={{ fontSize: '0.78rem' }}>{event.date} · {event.startTime}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {can('admin') && (
                <Link to="/admin" className="card card-hover" style={{ borderColor: 'rgba(242,178,92,.3)' }}>
                  <div className="inline-flex" style={{ gap: 8, color: 'var(--gold-300)' }}>
                    <Shield size={16} />
                    <strong style={{ fontSize: '0.84rem' }}>Admin console</strong>
                  </div>
                  <p className="dim" style={{ fontSize: '0.86rem', marginTop: 4 }}>
                    Users, roles, payments, reports and the audit log.
                  </p>
                </Link>
              )}

              <div className="card">
                <div className="dash-card-head">
                  <h2>Collaboration</h2>
                  <Badge variant="info">{data?.collaborationRequests} pending</Badge>
                </div>
                <p className="dim" style={{ fontSize: '0.88rem' }}>
                  Someone wants to build with you. Review requests and reply before the idea closes.
                </p>
                <Button to="/ideas" variant="secondary" size="sm" block style={{ marginTop: 10 }} icon={<Lightbulb size={14} />}>
                  Review ideas
                </Button>
              </div>

              <div className="card">
                <div className="dash-card-head">
                  <h2>Notifications</h2>
                  <Link to="/notifications" aria-label="Open notifications">
                    <Bell size={14} />
                  </Link>
                </div>
                <p className="dim" style={{ fontSize: '0.88rem' }}>
                  You have unread notifications. Catch up before the next event.
                </p>
                <Button to="/notifications" variant="ghost" size="sm" block style={{ marginTop: 8 }}>
                  Open inbox
                </Button>
              </div>
            </aside>
          </div>

          <div className="cta-band" style={{ marginTop: 22 }}>
            <div className="cta-band-inner">
              <div>
                <h2 className="h2">Ready for the next coding night?</h2>
                <p>React, Laravel, Git and Python sessions — live on Discord, recorded for later.</p>
              </div>
              <div className="row">
                <Button to="/discord" icon={<Sparkles size={15} />}>Join Discord</Button>
                <Button to="/discord/recordings" variant="outline">Browse recordings</Button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
