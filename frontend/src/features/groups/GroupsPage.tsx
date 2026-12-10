import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Clock, MapPin, SearchX, Users } from 'lucide-react'
import { api } from '@/api'
import { PageHeader } from '@/components/ui/PageHeader'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { CapacityBar } from '@/components/ui/CapacityBar'
import { Chip } from '@/components/ui/Badge'
import { Select, SearchBox } from '@/components/ui/Field'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { useAuth } from '@/auth/AuthContext'

export default function GroupsPage() {
  const [params, setParams] = useSearchParams()
  const { isAuthenticated } = useAuth()
  const q = params.get('q') ?? ''
  const tech = params.get('tech') ?? 'All'
  const level = params.get('level') ?? 'All levels'

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['groups', q, tech, level],
    queryFn: () => api.groups.list({ q, tech, level }),
  })

  const technologies = Array.from(new Set((data ?? []).flatMap((g) => g.technologies))).sort()

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (!value || value === 'All' || value === 'All levels') next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true })
  }

  return (
    <div className="container page">
      <PageHeader
        eyebrow="Domain B · Teams"
        title="Coding groups & hackathon teams"
        description="Find your people. Groups are student-led, capacity-limited and reviewed by a leader — so every team actually works."
        actions={
          isAuthenticated ? (
            <Badge variant="mint" dot>
              {(data ?? []).filter((g) => g.status === 'recruiting').length} groups recruiting
            </Badge>
          ) : (
            <Badge variant="outline">Sign in to join</Badge>
          )
        }
      />

      <div className="stack" style={{ gap: 14 }}>
        <div className="browse-toolbar" style={{ marginBottom: 0 }}>
          <SearchBox value={q} onChange={(value) => update('q', value)} placeholder="Search groups…" id="group-search" />
          <div style={{ minWidth: 160 }}>
            <Select value={level} onChange={(e) => update('level', e.target.value)} aria-label="Filter by level">
              <option value="All levels">All levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </Select>
          </div>
        </div>
        <div className="chip-row" aria-label="Filter by technology">
          <Chip active={tech === 'All'} onClick={() => update('tech', 'All')}>
            All technologies
          </Chip>
          {technologies.map((item) => (
            <Chip key={item} active={tech === item} onClick={() => update('tech', item)}>
              {item}
            </Chip>
          ))}
        </div>
      </div>

      {isLoading && (
        <div className="card-grid" style={{ marginTop: 20 }}>
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} style={{ height: 320 }} />
          ))}
        </div>
      )}

      {error && !isLoading && <ErrorState title="Could not load groups" onRetry={() => refetch()} />}

      {data && data.length === 0 && (
        <EmptyState
          icon={<SearchX size={24} />}
          title="No groups match that"
          message="Try another technology or level. New groups open every semester."
        />
      )}

      {data && data.length > 0 && (
        <div className="card-grid" style={{ marginTop: 20 }}>
          {data.map((group) => (
            <article key={group.id} className="group-card">
              <div className="group-cover">
                <img src={group.cover} alt="" loading="lazy" />
              </div>
              <div className="group-body">
                <div className="group-title-row">
                  <h2 className="group-name">
                    <Link to={`/groups/${group.id}`}>{group.name}</Link>
                  </h2>
                  <Badge variant={group.status === 'full' ? 'warning' : 'mint'}>
                    {group.status === 'full' ? 'Full' : group.status === 'closed' ? 'Closed' : 'Recruiting'}
                  </Badge>
                </div>
                <p className="group-desc">{group.description}</p>

                <div className="row" style={{ gap: 4 }}>
                  {group.technologies.map((techItem) => (
                    <span key={techItem} className="tag">
                      {techItem}
                    </span>
                  ))}
                </div>

                <div className="group-meta">
                  <span className="inline-flex" style={{ gap: 4 }}>
                    <Clock size={11} /> {group.meeting}
                  </span>
                  <span className="inline-flex" style={{ gap: 4 }}>
                    <MapPin size={11} /> {group.level}
                  </span>
                </div>

                <div style={{ marginTop: 6 }}>
                  <CapacityBar current={group.members.length} capacity={group.capacity} />
                </div>

                <div className="group-foot">
                  <span className="avatar-stack">
                    {group.members.slice(0, 3).map((member) => (
                      <Avatar key={member.name} name={member.name} size="sm" tone={member.avatarTone} />
                    ))}
                  </span>
                  <Link to={`/groups/${group.id}`} className="btn btn-secondary btn-sm">
                    View group
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="notice notice-info" style={{ marginTop: 28 }}>
        <Users size={17} />
        <span>
          Joining a group sends a request to the leader. They accept or decline, and the capacity updates only
          after a confirmed membership — the backend enforces it.
        </span>
      </div>
    </div>
  )
}
