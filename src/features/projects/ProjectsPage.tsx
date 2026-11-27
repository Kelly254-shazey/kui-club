import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { FolderKanban, Plus, SearchX } from 'lucide-react'
import { api } from '@/api'
import { PageHeader } from '@/components/ui/PageHeader'
import { ProjectCard } from '@/components/domain/ProjectCard'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Badge'
import { Select, SearchBox } from '@/components/ui/Field'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { useAuth } from '@/auth/AuthContext'

export default function ProjectsPage() {
  const [params, setParams] = useSearchParams()
  const { isAuthenticated } = useAuth()
  const q = params.get('q') ?? ''
  const tech = params.get('tech') ?? 'All'
  const sort = params.get('sort') ?? 'new'

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['projects', q, tech, sort],
    queryFn: () => api.projects.list({ q, tech, sort }),
  })

  // Facets come from the same query as the list, so they can never disagree
  // with what the backend actually returned.
  const technologies = Array.from(new Set((data ?? []).flatMap((p) => p.technologies))).sort()

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (!value || value === 'All' || value === 'new') next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true })
  }

  return (
    <div className="container page">
      <PageHeader
        eyebrow="Domain A · Project work"
        title="Student project showcase"
        description="Discover what Kibabii students are building. Filter by technology, sort by what is new or top rated, and open a project to see the team, repo and demo."
        actions={
          isAuthenticated ? (
            <Button to="/projects/new" icon={<Plus size={16} />}>
              Share a project
            </Button>
          ) : (
            <Button to="/signup" icon={<Plus size={16} />}>
              Sign in to publish
            </Button>
          )
        }
      />

      <div className="stack" style={{ gap: 14 }}>
        <div className="browse-toolbar" style={{ marginBottom: 0 }}>
          <SearchBox
            value={q}
            onChange={(value) => update('q', value)}
            placeholder="Search projects…"
            id="project-search"
          />
          <div style={{ minWidth: 180 }}>
            <Select value={sort} onChange={(e) => update('sort', e.target.value)} aria-label="Sort projects">
              <option value="new">Newest first</option>
              <option value="top">Top rated</option>
              <option value="discussed">Most discussed</option>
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

      <div className="inline-flex" style={{ marginTop: 18, marginBottom: 14 }}>
        <span className="browse-count">
          {isLoading ? 'Loading projects…' : `${data?.length ?? 0} project${(data?.length ?? 0) === 1 ? '' : 's'}`}
          {tech !== 'All' && ` using ${tech}`}
        </span>
      </div>

      <h2 className="sr-only">Projects</h2>

      {isLoading && (
        <div className="card-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} style={{ height: 300 }} />
          ))}
        </div>
      )}

      {error && !isLoading && (
        <ErrorState
          title="Could not load projects"
          message="The showcase did not respond. Try again in a moment."
          onRetry={() => refetch()}
        />
      )}

      {data && data.length === 0 && (
        <EmptyState
          icon={<SearchX size={24} />}
          title="No projects match that"
          message="Try another technology or clear the search. If you have built something, share it with the club."
          action={
            <Button variant="secondary" size="sm" onClick={() => setParams(new URLSearchParams(), { replace: true })}>
              Clear filters
            </Button>
          }
        />
      )}

      {data && data.length > 0 && (
        <div className="card-grid">
          {data.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}

      <div className="notice notice-info" style={{ marginTop: 28 }}>
        <FolderKanban size={17} />
        <span>
          Projects are published by their owners. Ratings are one per student per project and can be changed at
          any time. Owners can edit or unpublish their work from the project page.
        </span>
      </div>
    </div>
  )
}
