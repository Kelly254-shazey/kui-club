import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ChevronRight, Flag, Lock, MessageSquare, Pin, Send } from 'lucide-react'
import { api } from '@/api'
import { useAuth } from '@/auth/AuthContext'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Avatar } from '@/components/ui/Avatar'
import { MarkdownView } from '@/lib/markdown'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { ReportDialog } from '@/components/domain/ReportDialog'
import { useToast } from '@/components/ui/Toast'
import { timeAgo } from '@/lib/format'
import type { ThreadReply } from '@/data/types'

export default function ThreadPage() {
  const { id } = useParams()
  const { isAuthenticated, user } = useAuth()
  const toast = useToast()
  const [reportOpen, setReportOpen] = useState(false)
  const [replies, setReplies] = useState<ThreadReply[]>([])
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)

  const { data: thread, isLoading, error } = useQuery({
    queryKey: ['thread', id],
    queryFn: () => api.threads.get(id ?? ''),
    enabled: Boolean(id),
  })

  const submit = async () => {
    if (!isAuthenticated) {
      toast('info', 'Sign in to reply', 'Create a free account to join the conversation.')
      return
    }
    if (body.trim().length < 3) {
      toast('error', 'Write a reply first', 'Your reply needs at least a few characters.')
      return
    }
    setSending(true)
    await api.threads.reply(id ?? '', body)
    setReplies((prev) => [
      ...prev,
      {
        id: `tr_${Date.now()}`,
        author: user?.name ?? 'You',
        avatarTone: 'mint',
        body,
        createdAt: new Date().toISOString(),
      },
    ])
    setBody('')
    setSending(false)
    toast('success', 'Reply posted', 'Your reply is now part of the thread.')
  }

  if (isLoading) {
    return (
      <div className="container page">
        <Skeleton style={{ height: 30, marginBottom: 14 }} />
        <Skeleton style={{ height: 46, marginBottom: 10 }} />
        <Skeleton style={{ height: 160 }} />
      </div>
    )
  }

  if (error || !thread) {
    return (
      <div className="container page">
        <ErrorState title="Thread not found" message="It may have been removed by moderators." />
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Button to="/forums" variant="secondary">Back to forums</Button>
        </div>
      </div>
    )
  }

  const allReplies = [...thread.posts, ...replies]

  return (
    <div className="container page" style={{ maxWidth: 980 }}>
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <ChevronRight size={12} />
        <Link to="/forums">Forums</Link>
        <ChevronRight size={12} />
        <span aria-current="page">{thread.title}</span>
      </nav>

      <div style={{ marginTop: 20 }} className="stack">
        <div className="card card-pad-lg">
          <div className="inline-flex" style={{ gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
            <span className="tag">{thread.category}</span>
            {thread.pinned && (
              <Badge variant="gold">
                <Pin size={10} /> Pinned
              </Badge>
            )}
            {thread.locked && (
              <Badge variant="outline">
                <Lock size={10} /> Locked
              </Badge>
            )}
          </div>

          <h1 className="h1" style={{ fontSize: 'clamp(1.5rem, 3vw, 2.2rem)' }}>
            {thread.title}
          </h1>

          <div className="inline-flex dim" style={{ marginTop: 10, fontSize: '0.86rem' }}>
            <Avatar name={thread.author} size="sm" tone={thread.avatarTone} />
            <span style={{ marginLeft: 7 }}>{thread.author}</span>
            <span>· {timeAgo(thread.createdAt)}</span>
            <span>· {thread.views} views</span>
            <span>· {thread.replies} replies</span>
          </div>

          <div className="answer-text" style={{ marginTop: 16 }}>
            <MarkdownView content={thread.body} />
          </div>

          <div className="inline-flex" style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--line)', width: '100%' }}>
            {thread.tags.map((tag) => (
              <span key={tag} className="tag">
                #{tag}
              </span>
            ))}
            <Button
              variant="ghost"
              size="sm"
              icon={<Flag size={13} />}
              style={{ marginLeft: 'auto' }}
              onClick={() => setReportOpen(true)}
            >
              Report
            </Button>
          </div>
        </div>

        <div className="card card-pad-lg">
          <h2 className="h3" style={{ marginBottom: 14 }}>
            Replies ({allReplies.length})
          </h2>

          {allReplies.length === 0 && (
            <p className="dim" style={{ fontSize: '0.82rem' }}>
              No replies yet. Start the conversation below.
            </p>
          )}

          <div className="stack">
            {allReplies.map((reply) => (
              <div key={reply.id} className="inline-flex" style={{ alignItems: 'flex-start', gap: 12, paddingBottom: 14, borderBottom: '1px solid var(--line)' }}>
                <Avatar name={reply.author} tone={reply.avatarTone} />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="inline-flex" style={{ gap: 8 }}>
                    <strong style={{ fontSize: '0.8rem' }}>{reply.author}</strong>
                    <span className="dim" style={{ fontSize: '0.8rem' }}>
                      {timeAgo(reply.createdAt)}
                    </span>
                  </div>
                  {reply.quote && (
                    <blockquote
                      style={{
                        margin: '8px 0',
                        padding: '7px 10px',
                        borderLeft: '2px solid var(--accent-500)',
                        background: 'var(--panel)',
                        borderRadius: '0 6px 6px 0',
                        fontSize: '0.86rem',
                        color: 'var(--text-3)',
                      }}
                    >
                      {reply.quote}
                    </blockquote>
                  )}
                  <div className="answer-text" style={{ marginTop: 4 }}>
                    <MarkdownView content={reply.body} />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 16 }}>
            {thread.locked ? (
              <div className="notice notice-warning">
                <Lock size={16} />
                <span>This thread is locked. You can still read it, but new replies are closed.</span>
              </div>
            ) : isAuthenticated ? (
              <>
                <label htmlFor="thread-reply" className="sr-only">
                  Write a reply
                </label>
                <textarea
                  id="thread-reply"
                  className="textarea"
                  style={{ minHeight: 100 }}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Add to the conversation…"
                />
                <div className="row" style={{ justifyContent: 'space-between', marginTop: 10 }}>
                  <span className="hint">Be kind and constructive. Report anything that breaks the guidelines.</span>
                  <Button onClick={submit} loading={sending} icon={<Send size={14} />}>
                    Post reply
                  </Button>
                </div>
              </>
            ) : (
              <div className="notice notice-info">
                <MessageSquare size={16} />
                <span>
                  <Link to="/signin" style={{ color: 'var(--accent-300)', fontWeight: 600 }}>
                    Sign in
                  </Link>{' '}
                  to reply.
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      <ReportDialog
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        itemType="forum thread"
        itemTitle={thread.title}
      />
    </div>
  )
}
