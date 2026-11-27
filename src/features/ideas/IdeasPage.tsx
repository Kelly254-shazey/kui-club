import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Lightbulb, MessageSquarePlus, SearchX, Send, Sparkles, Users } from 'lucide-react'
import { api } from '@/api'
import type { Idea } from '@/data/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Badge'
import { Avatar } from '@/components/ui/Avatar'
import { Modal } from '@/components/ui/Modal'
import { Field, Textarea } from '@/components/ui/Field'
import { SearchBox } from '@/components/ui/Field'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { StatusBadge } from '@/components/domain/StatusBadge'
import { useToast } from '@/components/ui/Toast'
import { useAuth } from '@/auth/AuthContext'
import { timeAgo } from '@/lib/format'

export default function IdeasPage() {
  const [params, setParams] = useSearchParams()
  const { isAuthenticated } = useAuth()
  const toast = useToast()
  const q = params.get('q') ?? ''
  const skill = params.get('skill') ?? 'All skills'
  const [selected, setSelected] = useState<Idea | null>(null)
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['ideas', q, skill],
    queryFn: () => api.ideas.list({ q, skill }),
  })

  const skills = Array.from(new Set((data ?? []).flatMap((i) => i.skills))).sort()

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (!value || value === 'All skills') next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true })
  }

  const sendRequest = async () => {
    if (!selected) return
    if (message.trim().length < 10) {
      toast('error', 'Add a short message', 'Tell the owner what you would like to work on.')
      return
    }
    setSending(true)
    await api.ideas.request(selected.id, message)
    setSending(false)
    setSelected(null)
    setMessage('')
    toast('success', 'Request sent', 'The idea owner will review it and notify you.')
  }

  return (
    <div className="container page">
      <PageHeader
        eyebrow="Domain A · Collaboration"
        title="Project ideas & collaboration"
        description="Have an idea but need a team? Or looking for something meaningful to build? Match by skill, send a request, and ship together."
        actions={
          <Button to="/projects/new" icon={<Sparkles size={15} />}>
            Start from an idea
          </Button>
        }
      />

      <div className="stack" style={{ gap: 14 }}>
        <div className="browse-toolbar" style={{ marginBottom: 0 }}>
          <SearchBox value={q} onChange={(value) => update('q', value)} placeholder="Search ideas…" id="idea-search" />
          <span className="browse-count">{data?.length ?? 0} open ideas</span>
        </div>
        <div className="chip-row" aria-label="Filter by skill">
          <Chip active={skill === 'All skills'} onClick={() => update('skill', 'All skills')}>
            All skills
          </Chip>
          {skills.map((item) => (
            <Chip key={item} active={skill === item} onClick={() => update('skill', item)}>
              {item}
            </Chip>
          ))}
        </div>
      </div>

      {isLoading && (
        <div className="card-grid" style={{ marginTop: 20 }}>
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} style={{ height: 260 }} />
          ))}
        </div>
      )}

      {error && !isLoading && (
        <ErrorState title="Could not load ideas" onRetry={() => refetch()} />
      )}

      {data && data.length === 0 && (
        <EmptyState
          icon={<SearchX size={24} />}
          title="No ideas match that"
          message="Try another skill, or start a new idea and let the club find you."
          action={<Button to="/projects/new" size="sm">Start an idea</Button>}
        />
      )}

      {data && data.length > 0 && (
        <div className="card-grid" style={{ marginTop: 20 }}>
          {data.map((idea) => (
            <article key={idea.id} className="card card-hover" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="inline-flex" style={{ justifyContent: 'space-between', width: '100%', alignItems: 'flex-start' }}>
                <StatusBadge status={idea.status === 'open' ? 'open' : idea.status} />
                <span className="dim" style={{ fontSize: '0.8rem' }}>
                  {timeAgo(idea.createdAt)}
                </span>
              </div>

              <h2 className="h3" style={{ fontSize: '1.05rem' }}>
                {idea.title}
              </h2>

              <div>
                <span className="filter-label">Problem</span>
                <p className="muted" style={{ fontSize: '0.8rem', marginTop: 3, lineHeight: 1.55 }}>
                  {idea.problem}
                </p>
              </div>
              <div>
                <span className="filter-label">Proposed solution</span>
                <p className="muted" style={{ fontSize: '0.8rem', marginTop: 3, lineHeight: 1.55 }}>
                  {idea.solution}
                </p>
              </div>

              <div className="row" style={{ gap: 4 }}>
                {idea.skills.map((s) => (
                  <span key={s} className="tag">
                    {s}
                  </span>
                ))}
              </div>

              <div className="inline-flex" style={{ marginTop: 'auto', paddingTop: 12, borderTop: '1px solid var(--line)', width: '100%' }}>
                <Avatar name={idea.author.name} size="sm" tone="gold" />
                <div style={{ marginLeft: 8 }}>
                  <strong style={{ fontSize: '0.88rem' }}>{idea.author.name}</strong>
                  <div className="dim" style={{ fontSize: '0.78rem' }}>
                    {idea.author.role}
                  </div>
                </div>
                <span className="dim" style={{ marginLeft: 'auto', fontSize: '0.84rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Users size={12} /> needs {idea.collaboratorsNeeded}
                </span>
              </div>

              <div className="row" style={{ width: '100%' }}>
                <Button
                  size="sm"
                  block
                  onClick={() => {
                    if (!isAuthenticated) {
                      toast('info', 'Sign in to collaborate', 'Create a free account to send collaboration requests.')
                      return
                    }
                    setSelected(idea)
                  }}
                  icon={<MessageSquarePlus size={14} />}
                >
                  Request to collaborate
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="notice notice-info" style={{ marginTop: 28 }}>
        <Lightbulb size={17} />
        <span>
          Requests go to the idea owner for a decision. You will be notified when they accept or decline. Never
          share passwords or personal documents in a request.
        </span>
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Request to collaborate"
        description={selected ? selected.title : ''}
        footer={
          <>
            <Button variant="ghost" onClick={() => setSelected(null)}>
              Cancel
            </Button>
            <Button onClick={sendRequest} loading={sending} icon={<Send size={14} />}>
              Send request
            </Button>
          </>
        }
      >
        <div className="stack">
          <div className="inline-flex">
            <Avatar name={selected?.author.name ?? ''} tone="gold" />
            <div style={{ marginLeft: 10 }}>
              <strong style={{ fontSize: '0.84rem' }}>{selected?.author.name}</strong>
              <div className="dim" style={{ fontSize: '0.84rem' }}>
                {selected?.author.role} · idea owner
              </div>
            </div>
          </div>
          <Field label="Message to the owner" htmlFor="collab-message" hint="Say what you can contribute and how much time you have.">
            <Textarea
              id="collab-message"
              style={{ minHeight: 110 }}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Hi — I would love to help with the frontend. I have built two React apps and can commit 8 hours a week."
            />
          </Field>
          <div className="row" style={{ gap: 4 }}>
            {selected?.skills.map((s) => (
              <span key={s} className="tag">
                {s}
              </span>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  )
}
