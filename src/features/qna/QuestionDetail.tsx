import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowBigUp,
  Bookmark,
  CheckCircle2,
  ChevronRight,
  Clock,
  Eye,
  Flag,
  Lightbulb,
  MessageSquare,
  Send,
} from 'lucide-react'
import { api } from '@/api'
import { useAuth } from '@/auth/AuthContext'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Avatar } from '@/components/ui/Avatar'
import { MarkdownView } from '@/lib/markdown'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { ReportDialog } from '@/components/domain/ReportDialog'
import { Tabs } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/Toast'
import { formatDate, timeAgo } from '@/lib/format'
import type { Answer } from '@/data/types'

export default function QuestionDetail() {
  const { id } = useParams()
  const { isAuthenticated, user } = useAuth()
  const toast = useToast()
  const [reportOpen, setReportOpen] = useState(false)
  const [vote, setVote] = useState(0)
  const [voted, setVoted] = useState(false)
  const [answers, setAnswers] = useState<Answer[]>([])
  const [sort, setSort] = useState('helpful')
  const [body, setBody] = useState('')
  const [preview, setPreview] = useState(false)
  const [sending, setSending] = useState(false)

  const { data: question, isLoading, error } = useQuery({
    queryKey: ['question', id],
    queryFn: () => api.questions.get(id ?? ''),
    enabled: Boolean(id),
  })

  useEffect(() => {
    if (question) {
      setAnswers(question.answers)
      setVote(question.votes)
    }
  }, [question])

  if (isLoading) {
    return (
      <div className="container page">
        <Skeleton style={{ height: 30, marginBottom: 16 }} />
        <Skeleton style={{ height: 44, width: '75%', marginBottom: 10 }} />
        <Skeleton style={{ height: 120 }} />
      </div>
    )
  }

  if (error || !question) {
    return (
      <div className="container page">
        <ErrorState title="Question not found" message="It may have been removed or the link is wrong." />
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Button to="/questions" variant="secondary">
            Back to questions
          </Button>
        </div>
      </div>
    )
  }

  const sorted = [...answers].sort((a, b) =>
    sort === 'helpful' ? b.votes - a.votes : +new Date(b.answeredAt) - +new Date(a.answeredAt),
  )

  const submit = async () => {
    if (!isAuthenticated) {
      toast('info', 'Sign in to answer', 'Create a free account to post an answer.')
      return
    }
    if (body.trim().length < 10) {
      toast('error', 'Write a little more', 'An answer needs at least 10 characters to be useful.')
      return
    }
    setSending(true)
    await api.questions.answer(question.id, body)
    setAnswers((prev) => [
      ...prev,
      {
        id: `a_${Date.now()}`,
        body,
        author: { name: user?.name ?? 'You', trusted: false, role: 'Student' },
        answeredAt: new Date().toISOString().slice(0, 10),
        votes: 0,
        accepted: false,
        comments: [],
      },
    ])
    setBody('')
    setPreview(false)
    setSending(false)
    toast('success', 'Answer posted', 'Thanks for helping another student. The asker can mark it as accepted.')
  }

  return (
    <div className="container page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <ChevronRight size={12} />
        <Link to="/questions">Q&amp;A</Link>
        <ChevronRight size={12} />
        <span aria-current="page">Question</span>
      </nav>

      <div className="detail-hero" style={{ marginTop: 18 }}>
        <div className="detail-main">
          <div className="inline-flex" style={{ flexWrap: 'wrap' }}>
            <Badge variant="neutral">{question.category}</Badge>
            {question.answered && <Badge variant="success">Answered</Badge>}
          </div>

          <h1 className="h1">{question.title}</h1>

          <div className="inline-flex dim" style={{ fontSize: '0.86rem', flexWrap: 'wrap' }}>
            <span className="inline-flex" style={{ gap: 4 }}>
              <Clock size={12} /> Asked {formatDate(question.askedAt)}
            </span>
            <span className="inline-flex" style={{ gap: 4 }}>
              <Eye size={12} /> {question.views} views
            </span>
            <span className="inline-flex" style={{ gap: 4 }}>
              <MessageSquare size={12} /> {answers.length} answers
            </span>
          </div>

          <div className="card card-pad-lg">
            <MarkdownView content={question.body} />
            <div className="row" style={{ marginTop: 16 }}>
              {question.tags.map((tag) => (
                <span key={tag} className="tag">
                  #{tag}
                </span>
              ))}
            </div>
            <div className="inline-flex" style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--line)', width: '100%' }}>
              <Avatar name={question.author.name} tone="blue" />
              <div style={{ marginLeft: 9 }}>
                <strong style={{ fontSize: '0.8rem' }}>{question.author.name}</strong>
                <div className="dim" style={{ fontSize: '0.8rem' }}>
                  {question.author.role} · {timeAgo(question.askedAt)}
                </div>
              </div>
              <span style={{ marginLeft: 'auto' }} className="inline-flex">
                <Button variant="ghost" size="sm" icon={<Bookmark size={13} />} onClick={() => toast('success', 'Question saved')}>
                  Save
                </Button>
                <Button variant="ghost" size="sm" icon={<Flag size={13} />} onClick={() => setReportOpen(true)}>
                  Report
                </Button>
              </span>
            </div>
          </div>

          <div className="card card-pad-lg">
            <div className="dash-card-head">
              <h2 className="h3">Answers ({answers.length})</h2>
              <div style={{ minWidth: 150 }}>
                <Tabs
                  value={sort}
                  onChange={setSort}
                  items={[
                    { id: 'helpful', label: 'Helpful' },
                    { id: 'newest', label: 'Newest' },
                  ]}
                />
              </div>
            </div>

            {answers.length === 0 && (
              <div className="state" style={{ minHeight: 180 }}>
                <div className="state-icon">
                  <Lightbulb size={22} />
                </div>
                <div className="state-title">No answers yet</div>
                <p className="state-msg">Know the answer? Help a fellow student and earn reputation in the club.</p>
              </div>
            )}

            <div className="stack">
              {sorted.map((answer) => (
                <article className="answer-card" key={answer.id} data-accepted={answer.accepted}>
                  <div className="vote-col">
                    <button
                      type="button"
                      className="vote-btn"
                      aria-label="Upvote this answer"
                      onClick={() => toast('success', 'Vote recorded')}
                    >
                      <ArrowBigUp size={17} />
                    </button>
                    <span className="vote-count">{answer.votes}</span>
                  </div>
                  <div className="answer-body">
                    <div className="answer-head">
                      {answer.accepted && (
                        <Badge variant="success">
                          <CheckCircle2 size={11} /> Accepted answer
                        </Badge>
                      )}
                      <span className="answer-author">{answer.author.name}</span>
                      <span>· {answer.author.role}</span>
                      <span>· answered {timeAgo(answer.answeredAt)}</span>
                    </div>
                    <div className="answer-text">
                      <MarkdownView content={answer.body} />
                    </div>
                    {answer.comments.length > 0 && (
                      <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--line)' }}>
                        {answer.comments.map((comment) => (
                          <p key={comment.id} className="dim" style={{ fontSize: '0.86rem', marginBottom: 5 }}>
                            <strong style={{ color: 'var(--text-2)' }}>{comment.author}</strong> · {comment.body}
                          </p>
                        ))}
                      </div>
                    )}
                    <div className="inline-flex" style={{ marginTop: 8 }}>
                      <Button variant="ghost" size="sm" icon={<MessageSquare size={12} />}>
                        Comment
                      </Button>
                      <Button variant="ghost" size="sm" icon={<Flag size={12} />} onClick={() => setReportOpen(true)}>
                        Report
                      </Button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <div style={{ marginTop: 20, paddingTop: 18, borderTop: '1px solid var(--line)' }}>
              <h3 className="h3" style={{ marginBottom: 10 }}>
                Your answer
              </h3>
              {isAuthenticated ? (
                <>
                  <div className="tabs" style={{ marginBottom: 10 }}>
                    <button type="button" className="tab" data-active={!preview} onClick={() => setPreview(false)}>
                      Write
                    </button>
                    <button type="button" className="tab" data-active={preview} onClick={() => setPreview(true)}>
                      Preview
                    </button>
                  </div>
                  {preview ? (
                    <div className="answer-text card card-pad-sm">
                      {body.trim() ? <MarkdownView content={body} /> : <p className="dim">Nothing to preview yet.</p>}
                    </div>
                  ) : (
                    <textarea
                      className="textarea"
                      style={{ minHeight: 140 }}
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                      placeholder="Explain the answer. Markdown and fenced code blocks are supported…"
                      aria-label="Your answer"
                    />
                  )}
                  <div className="row" style={{ justifyContent: 'flex-end', marginTop: 10 }}>
                    <Button onClick={submit} loading={sending} icon={<Send size={14} />}>
                      Post answer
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
                    to post an answer.
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        <aside className="detail-aside">
          <div className="card">
            <h2 className="card-title">Question stats</h2>
            <div className="meta-grid" style={{ marginTop: 12 }}>
              <div className="meta-item">
                <span>Votes</span>
                <strong>{vote + (voted ? 1 : 0)}</strong>
              </div>
              <div className="meta-item">
                <span>Answers</span>
                <strong>{answers.length}</strong>
              </div>
              <div className="meta-item">
                <span>Views</span>
                <strong>{question.views}</strong>
              </div>
              <div className="meta-item">
                <span>Course</span>
                <strong>{question.course}</strong>
              </div>
            </div>
            <Button
              block
              style={{ marginTop: 14 }}
              variant={voted ? 'secondary' : 'primary'}
              icon={<ArrowBigUp size={16} />}
              onClick={() => {
                if (!isAuthenticated) {
                  toast('info', 'Sign in to vote')
                  return
                }
                setVoted((v) => !v)
                toast('success', voted ? 'Vote removed' : 'Upvoted', 'You can change your vote anytime.')
              }}
            >
              {voted ? 'Upvoted' : 'Upvote question'}
            </Button>
          </div>

          <div className="card">
            <h2 className="card-title">How to write a good answer</h2>
            <div className="check-list" style={{ marginTop: 12 }}>
              {[
                'Answer the question first, then explain why.',
                'Include a minimal code example when it helps.',
                'Link to the resource that helped you.',
                'Be kind — everyone started somewhere.',
              ].map((tip) => (
                <div className="check-item" key={tip}>
                  <span className="check-icon">
                    <CheckCircle2 size={11} />
                  </span>
                  <span style={{ fontSize: '0.78rem' }}>{tip}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h2 className="card-title">Related questions</h2>
            <div className="stack" style={{ marginTop: 10, gap: 9 }}>
              {['Laravel or Node.js for my final-year project?', 'Best resources to learn Data Structures and Algorithms?', 'How do I resolve git merge conflicts?'].map((title) => (
                <Link key={title} to="/questions" className="dim" style={{ fontSize: '0.88rem' }}>
                  {title}
                </Link>
              ))}
            </div>
          </div>
        </aside>
      </div>

      <ReportDialog
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        itemType="question"
        itemTitle={question.title}
      />
    </div>
  )
}
