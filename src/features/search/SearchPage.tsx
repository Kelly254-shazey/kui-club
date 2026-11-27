import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, FileText, FolderKanban, MessageCircleQuestion, Search, Users, Video, Calendar } from 'lucide-react'
import { api } from '@/api'
import { PageHeader } from '@/components/ui/PageHeader'
import { SearchBox } from '@/components/ui/Field'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { Badge } from '@/components/ui/Badge'

const SUGGESTIONS = ['React', 'CSC 301', 'Laravel', 'hackathon', 'past paper', 'cybersecurity']

export default function SearchPage() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['global-search', q],
    queryFn: () => api.search(q),
    enabled: q.trim().length > 1,
  })

  type Hit = { id: string; title?: string; tagline?: string; course?: string; topic?: string; venue?: string; description?: string }

  const groups: { key: string; label: string; icon: typeof FileText; items: Hit[]; href: (id: string) => string }[] = [
    { key: 'resources', label: 'Resources', icon: FileText, items: data?.resources ?? [], href: (id: string) => `/resources/${id}` },
    { key: 'projects', label: 'Projects', icon: FolderKanban, items: data?.projects ?? [], href: (id: string) => `/projects/${id}` },
    { key: 'questions', label: 'Questions', icon: MessageCircleQuestion, items: data?.questions ?? [], href: (id: string) => `/questions/${id}` },
    { key: 'groups', label: 'Groups', icon: Users, items: data?.groups ?? [], href: (id: string) => `/groups/${id}` },
    { key: 'events', label: 'Events', icon: Calendar, items: data?.events ?? [], href: (id: string) => `/events/${id}` },
    { key: 'recordings', label: 'Recordings', icon: Video, items: data?.recordings ?? [], href: () => '/discord/recordings' },
  ]

  const total = groups.reduce((sum, group) => sum + group.items.length, 0)

  return (
    <div className="container page">
      <PageHeader
        eyebrow="Search"
        title="Search KUI"
        description="Search across resources, projects, questions, groups, events and recordings. Results respect what you are allowed to see."
      />

      <div className="browse-toolbar" style={{ marginBottom: 16 }}>
        <SearchBox
          value={q}
          onChange={(value) => {
            const next = new URLSearchParams(params)
            if (value) next.set('q', value)
            else next.delete('q')
            setParams(next, { replace: true })
          }}
          placeholder="Search everything…"
          id="global-search-page"
          autoFocus
        />
      </div>

      {!q && (
        <div className="card card-pad-lg">
          <h2 className="h3" style={{ marginBottom: 10 }}>Try searching for</h2>
          <div className="chip-row">
            {SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                className="chip"
                onClick={() => setParams(new URLSearchParams({ q: suggestion }), { replace: true })}
              >
                <Search size={12} /> {suggestion}
              </button>
            ))}
          </div>
          <p className="hint" style={{ marginTop: 14 }}>
            Tip: press <span className="kbd">⌘K</span> or <span className="kbd">Ctrl K</span> anywhere to open the command palette.
          </p>
        </div>
      )}

      {q && isLoading && (
        <div className="stack">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} style={{ height: 80 }} />
          ))}
        </div>
      )}

      {q && error && !isLoading && <ErrorState title="Search failed" onRetry={() => refetch()} />}

      {q && !isLoading && !error && total === 0 && (
        <EmptyState
          icon={<Search size={24} />}
          title={`No results for “${q}”`}
          message="Try a course code, a technology or a broader topic. Results only include content you are authorised to see."
          action={<Link to="/resources" className="btn btn-secondary btn-sm">Browse resources</Link>}
        />
      )}

      {q && !isLoading && total > 0 && (
        <>
          <p className="browse-count" style={{ marginBottom: 14 }}>{total} results for “{q}”</p>
          <div className="stack" style={{ gap: 22 }}>
            {groups.map((group) => {
              if (group.items.length === 0) return null
              const Icon = group.icon
              return (
                <section key={group.key}>
                  <div className="inline-flex" style={{ gap: 7, marginBottom: 8, color: 'var(--accent-300)' }}>
                    <Icon size={16} />
                    <h2 className="h3" style={{ fontSize: '0.95rem', color: 'var(--text)' }}>{group.label}</h2>
                    <Badge variant="outline">{group.items.length}</Badge>
                  </div>
                  <div className="stack" style={{ gap: 6 }}>
                    {group.items.map((item) => (
                      <Link
                        key={item.id}
                        to={group.href(item.id)}
                        className="card card-hover card-pad-sm"
                        style={{ display: 'flex', alignItems: 'center', gap: 12 }}
                      >
                        <span className="palette-item-icon" style={{ width: 32, height: 32, display: 'grid', placeItems: 'center', borderRadius: 8, background: 'var(--panel-2)', color: 'var(--text-3)' }}>
                          <Icon size={15} />
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <strong style={{ fontSize: '0.84rem' }}>{item.title}</strong>
                          <div className="dim" style={{ fontSize: '0.84rem' }}>
                            {item.course ?? item.topic ?? item.venue ?? item.description ?? ''}
                          </div>
                        </div>
                        <ArrowRight size={14} style={{ marginLeft: 'auto', color: 'var(--text-3)' }} />
                      </Link>
                    ))}
                  </div>
                </section>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
