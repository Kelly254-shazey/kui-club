import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { MessageSquare, Pin, SearchX } from 'lucide-react'
import { api } from '@/api'
import { PageHeader } from '@/components/ui/PageHeader'
import { Avatar } from '@/components/ui/Avatar'
import { Chip } from '@/components/ui/Badge'
import { SearchBox } from '@/components/ui/Field'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { timeAgo } from '@/lib/format'

const CATEGORIES = ['All', 'Web Development', 'Projects', 'Careers', 'Academic', 'General']

export default function ForumsPage() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const category = params.get('category') ?? 'All'

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['threads', q, category],
    queryFn: () => api.threads.list({ q, category }),
  })

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (!value || value === 'All') next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true })
  }

  return (
    <div className="container page">
      <PageHeader
        eyebrow="Domain B · Forums"
        title="Student forums"
        description="Longer conversations, study groups and honest advice. Threads stay readable — removed replies leave a placeholder."
      />

      <div className="stack" style={{ gap: 14 }}>
        <div className="browse-toolbar" style={{ marginBottom: 0 }}>
          <SearchBox value={q} onChange={(value) => update('q', value)} placeholder="Search threads…" id="forum-search" />
          <span className="browse-count">{data?.length ?? 0} threads</span>
        </div>
        <div className="chip-row" aria-label="Filter by category">
          {CATEGORIES.map((item) => (
            <Chip key={item} active={category === item} onClick={() => update('category', item)}>
              {item}
            </Chip>
          ))}
        </div>
      </div>

      {isLoading && (
        <div className="stack" style={{ marginTop: 20 }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} style={{ height: 92 }} />
          ))}
        </div>
      )}

      {error && !isLoading && <ErrorState title="Could not load the forum" onRetry={() => refetch()} />}

      {data && data.length === 0 && (
        <EmptyState
          icon={<SearchX size={24} />}
          title="No threads match that"
          message="Try a different category or start a new conversation."
        />
      )}

      {data && data.length > 0 && (
        <div className="stack" style={{ marginTop: 20 }}>
          {data.map((thread) => (
            <article key={thread.id} className="forum-list-item" style={{ alignItems: 'center' }}>
              <div style={{ flex: 'none' }}>
                <Avatar name={thread.author} tone={thread.avatarTone} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div className="inline-flex" style={{ gap: 6, flexWrap: 'wrap', marginBottom: 3 }}>
                  {thread.pinned && (
                    <span className="badge badge-gold" style={{ gap: 3 }}>
                      <Pin size={9} /> Pinned
                    </span>
                  )}
                  <span className="tag">{thread.category}</span>
                  {thread.locked && <span className="badge badge-outline">Locked</span>}
                </div>
                <h2 className="forum-list-title">
                  <a href={`/forums/${thread.id}`}>{thread.title}</a>
                </h2>
                <p className="forum-list-excerpt">{thread.body}</p>
                <div className="forum-list-foot">
                  <span>{thread.author}</span>
                  <span>· {timeAgo(thread.createdAt)}</span>
                  <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <MessageSquare size={11} /> {thread.replies} replies · {thread.views} views
                  </span>
                  <span>· active {timeAgo(thread.lastActivity)}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <p className="hint" style={{ marginTop: 18 }}>
        {(data ?? []).length} threads · forum access for private groups is enforced by the backend.
      </p>
    </div>
  )
}
