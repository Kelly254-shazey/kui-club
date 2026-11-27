import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { CheckCircle2, MessageCircleQuestion, Plus, SearchX } from 'lucide-react'
import { api } from '@/api'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { Avatar } from '@/components/ui/Avatar'
import { SearchBox, Select } from '@/components/ui/Field'
import { Tabs } from '@/components/ui/Tabs'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { useAuth } from '@/auth/AuthContext'
import { timeAgo } from '@/lib/format'

const TOPICS = ['All topics', 'Web Development', 'Programming', 'Career & Skills', 'Data Science', 'Networking', 'Final Year']

export default function QuestionsPage() {
  const [params, setParams] = useSearchParams()
  const { isAuthenticated } = useAuth()
  const q = params.get('q') ?? ''
  const topic = params.get('topic') ?? 'All topics'
  const filter = params.get('filter') ?? 'all'
  const sort = params.get('sort') ?? 'latest'

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['questions', q, topic, filter, sort],
    queryFn: () => api.questions.list({ q, tag: topic, filter, sort }),
  })

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (!value || value === 'All topics' || value === 'all' || value === 'latest') next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true })
  }

  const unanswered = (data ?? []).filter((question) => question.answers.length === 0).length

  return (
    <div className="container page">
      <PageHeader
        eyebrow="Domain B · Community"
        title="Questions & answers"
        description="Ask, answer and learn together. Search by course or technology, and mark the answer that actually helped."
        actions={
          isAuthenticated ? (
            <Button to="/questions/ask" icon={<Plus size={16} />}>
              Ask a question
            </Button>
          ) : (
            <Button to="/signup" icon={<Plus size={16} />}>
              Sign in to ask
            </Button>
          )
        }
      />

      <div className="browse-layout">
        <aside className="filters" aria-label="Question filters">
          <div className="filter-group">
            <span className="filter-label">Topics</span>
            {TOPICS.map((item) => (
              <label key={item} className="filter-option" data-active={topic === item}>
                <input type="radio" name="topic" checked={topic === item} onChange={() => update('topic', item)} />
                {item}
                {item === 'All topics' && <span className="filter-count">{(data ?? []).length}</span>}
              </label>
            ))}
          </div>
          <div className="filter-group">
            <span className="filter-label">Sort by</span>
            <Select value={sort} onChange={(e) => update('sort', e.target.value)} aria-label="Sort questions">
              <option value="latest">Latest</option>
              <option value="votes">Most votes</option>
              <option value="views">Most viewed</option>
            </Select>
          </div>
          {(q || filter !== 'all' || topic !== 'All topics') && (
            <Button variant="outline" size="sm" block onClick={() => setParams(new URLSearchParams(), { replace: true })}>
              Clear filters
            </Button>
          )}
        </aside>

        <div>
          <div className="browse-toolbar" style={{ marginBottom: 10 }}>
            <SearchBox value={q} onChange={(value) => update('q', value)} placeholder="Search questions…" id="question-search" />
          </div>

          <Tabs
            ariaLabel="Question filters"
            value={filter}
            onChange={(value) => update('filter', value)}
            items={[
              { id: 'all', label: 'All questions', count: (data ?? []).length },
              { id: 'unanswered', label: 'Unanswered', count: unanswered },
              { id: 'answered', label: 'Answered', count: (data ?? []).length - unanswered },
            ]}
          />

          <div style={{ marginTop: 16 }} className="stack">
            {isLoading &&
              Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} style={{ height: 104 }} />
              ))}

            {error && !isLoading && (
              <ErrorState title="Could not load questions" onRetry={() => refetch()} />
            )}

            {data && data.length === 0 && (
              <EmptyState
                icon={<SearchX size={24} />}
                title="No questions here yet"
                message="No questions match those filters. Ask the community — someone has probably hit the same wall."
                action={<Button to="/questions/ask" size="sm">Ask a question</Button>}
              />
            )}

            {data &&
              data.map((question) => (
                <article className="qa-item" key={question.id}>
                  <div className="qa-stats">
                    <span className="qa-stat">
                      <strong>{question.votes}</strong>
                      votes
                    </span>
                    <span className="qa-stat" data-accepted={question.answered}>
                      <strong>{question.answers.length}</strong>
                      {question.answered ? 'accepted' : 'answers'}
                    </span>
                  </div>
                  <div>
                    <h2 className="qa-title">
                      <a href={`/questions/${question.id}`}>{question.title}</a>
                    </h2>
                    <p className="qa-excerpt">{question.body}</p>
                    <div className="qa-foot">
                      {question.tags.map((tag) => (
                        <span key={tag} className="tag">
                          {tag}
                        </span>
                      ))}
                      <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <Avatar name={question.author.name} size="sm" tone="blue" />
                        {question.author.name} · {timeAgo(question.askedAt)}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
          </div>

          {data && data.length > 0 && (
            <div className="notice notice-info" style={{ marginTop: 20 }}>
              <MessageCircleQuestion size={17} />
              <span>
                Good answers get accepted. Accepted answers carry a <CheckCircle2 size={12} style={{ display: 'inline' }} /> mark and
                help the next student skip straight to what worked.
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
