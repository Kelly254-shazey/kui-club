import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowUpRight,
  BadgeCheck,
  ChevronRight,
  Code2,
  Eye,
  ExternalLink,
  Flag,
  GitBranch,
  Globe,
  MessageSquare,
  Pencil,
  Send,
  Star,
  Users,
} from 'lucide-react'
import { api } from '@/api'
import { useAuth } from '@/auth/AuthContext'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Avatar } from '@/components/ui/Avatar'
import { RatingStars } from '@/components/ui/RatingStars'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { ReportDialog } from '@/components/domain/ReportDialog'
import { MarkdownView } from '@/lib/markdown'
import { useToast } from '@/components/ui/Toast'
import { formatDate, timeAgo, safeUrl } from '@/lib/format'
import type { Comment } from '@/data/types'

export default function ProjectDetail() {
  const { id } = useParams()
  const { isAuthenticated, user } = useAuth()
  const toast = useToast()
  const [reportOpen, setReportOpen] = useState(false)
  const [activeImage, setActiveImage] = useState(0)
  const [rating, setRating] = useState(0)
  const [comments, setComments] = useState<Comment[]>([])
  const [commentBody, setCommentBody] = useState('')
  const [sending, setSending] = useState(false)

  const { data: project, isLoading, error } = useQuery({
    queryKey: ['project', id],
    queryFn: () => api.projects.get(id ?? ''),
    enabled: Boolean(id),
  })

  useEffect(() => {
    if (project) {
      setRating(project.userRating ?? 0)
      setComments(project.comments)
      setActiveImage(0)
    }
  }, [project])

  if (isLoading) {
    return (
      <div className="container page">
        <Skeleton style={{ height: 300, marginBottom: 18 }} />
        <div className="grid-2">
          <Skeleton style={{ height: 220 }} />
          <Skeleton style={{ height: 220 }} />
        </div>
      </div>
    )
  }

  if (error || !project) {
    return (
      <div className="container page">
        <ErrorState title="Project not found" message="It may have been unpublished. Head back to the showcase." />
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Button to="/projects" variant="secondary">
            Back to projects
          </Button>
        </div>
      </div>
    )
  }

  const isOwner = user?.name === project.owner.name
  const gallery = project.gallery.length > 0 ? project.gallery : [project.cover]
  const rate = async (value: number) => {
    if (!isAuthenticated) {
      toast('info', 'Sign in to rate', 'Create a free account to rate projects and save your favourites.')
      return
    }
    setRating(value)
    await api.projects.rate(project.id, value)
    toast('success', 'Rating saved', `You rated ${project.title} ${value} out of 5. You can change it anytime.`)
  }

  const submitComment = async () => {
    if (commentBody.trim().length < 3) {
      toast('error', 'Add a little more', 'Your comment needs at least a few characters.')
      return
    }
    setSending(true)
    const created = await api.projects.addComment(project.id, commentBody.trim())
    setComments((prev) => [...prev, { ...created, avatarTone: 'mint' }])
    setCommentBody('')
    setSending(false)
    toast('success', 'Comment posted', 'Thanks for contributing to the discussion.')
  }

  return (
    <div className="container page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <ChevronRight size={12} />
        <Link to="/projects">Projects</Link>
        <ChevronRight size={12} />
        <span aria-current="page">{project.title}</span>
      </nav>

      <div className="detail-hero" style={{ marginTop: 18 }}>
        <div className="detail-main">
          <div className="detail-cover" style={{ aspectRatio: '16 / 8' }}>
            <img src={gallery[activeImage]} alt={`${project.title} screenshot ${activeImage + 1}`} />
          </div>

          {gallery.length > 1 && (
            <div className="row" style={{ gap: 8 }}>
              {gallery.map((image, index) => (
                <button
                  key={image + index}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  aria-label={`Show screenshot ${index + 1}`}
                  aria-pressed={activeImage === index}
                  style={{
                    width: 68,
                    height: 46,
                    borderRadius: 8,
                    overflow: 'hidden',
                    border: activeImage === index ? '2px solid var(--accent-500)' : '1px solid var(--line)',
                    padding: 0,
                    opacity: activeImage === index ? 1 : 0.6,
                    flex: 'none',
                  }}
                >
                  <img src={image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </button>
              ))}
            </div>
          )}

          <div>
            <div className="inline-flex" style={{ marginBottom: 10, flexWrap: 'wrap' }}>
              <Badge variant="neutral">{project.category}</Badge>
              <Badge variant="outline">{project.academicYear}</Badge>
              {isOwner && (
                <Link to={`/projects/${project.id}/edit`} className="badge badge-outline" style={{ gap: 4 }}>
                  <Pencil size={11} /> Edit project
                </Link>
              )}
            </div>
            <h1 className="h1">{project.title}</h1>
            <p className="lead" style={{ marginTop: 8 }}>
              {project.tagline}
            </p>
          </div>

          <div className="row" style={{ gap: 16 }}>
            <span className="inline-flex" style={{ gap: 6 }}>
              <Star size={15} fill="currentColor" style={{ color: 'var(--gold-400)' }} />
              <strong>{project.rating.toFixed(1)}</strong>
              <span className="dim" style={{ fontSize: '0.88rem' }}>
                ({project.ratingCount})
              </span>
            </span>
            <span className="inline-flex dim" style={{ gap: 5, fontSize: '0.88rem' }}>
              <Eye size={13} /> {project.views.toLocaleString()} views
            </span>
            <span className="inline-flex dim" style={{ gap: 5, fontSize: '0.88rem' }}>
              <MessageSquare size={13} /> {comments.length} comments
            </span>
            <span className="dim" style={{ fontSize: '0.86rem', marginLeft: 'auto' }}>
              Published {formatDate(project.publishedAt)}
            </span>
          </div>

          <div className="row">
            {project.repoUrl && (
              <a href={safeUrl(project.repoUrl)} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
                <Code2 size={15} /> View source <ArrowUpRight size={13} />
              </a>
            )}
            {project.demoUrl && (
              <a href={safeUrl(project.demoUrl)} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                <Globe size={15} /> Live demo <ArrowUpRight size={13} />
              </a>
            )}
            <Button variant="ghost" icon={<Flag size={15} />} onClick={() => setReportOpen(true)}>
              Report
            </Button>
          </div>

          <div className="card card-pad-lg">
            <h2 className="h3" style={{ marginBottom: 12 }}>
              About this project
            </h2>
            <MarkdownView content={project.description} />
          </div>

          <div className="card card-pad-lg">
            <div className="dash-card-head">
              <h2 className="h3">Discussion ({comments.length})</h2>
            </div>

            {comments.length === 0 && (
              <p className="dim" style={{ fontSize: '0.82rem' }}>
                No comments yet. Be the first to leave feedback or ask a question.
              </p>
            )}

            <div className="stack">
              {comments.map((comment) => (
                <div className="inline-flex" key={comment.id} style={{ alignItems: 'flex-start', gap: 11 }}>
                  <Avatar name={comment.author} tone={comment.avatarTone} size="sm" />
                  <div style={{ minWidth: 0 }}>
                    <div className="inline-flex" style={{ gap: 8 }}>
                      <strong style={{ fontSize: '0.8rem' }}>{comment.author}</strong>
                      <span className="dim" style={{ fontSize: '0.8rem' }}>
                        {timeAgo(comment.createdAt)}
                      </span>
                    </div>
                    <p className="muted" style={{ fontSize: '0.82rem', marginTop: 2 }}>
                      {comment.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {isAuthenticated ? (
              <div className="stack" style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--line)' }}>
                <div className="inline-flex" style={{ alignItems: 'flex-start', gap: 10, width: '100%' }}>
                  <Avatar name={user?.name ?? 'You'} tone="mint" size="sm" />
                  <div style={{ flex: 1 }}>
                    <label htmlFor="project-comment" className="sr-only">
                      Add a comment
                    </label>
                    <textarea
                      id="project-comment"
                      className="textarea"
                      style={{ minHeight: 76 }}
                      placeholder="Ask a question or leave constructive feedback…"
                      value={commentBody}
                      onChange={(e) => setCommentBody(e.target.value)}
                    />
                    <div className="row" style={{ justifyContent: 'flex-end', marginTop: 8 }}>
                      <Button size="sm" onClick={submitComment} loading={sending} icon={<Send size={14} />}>
                        Post comment
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="notice notice-info" style={{ marginTop: 14 }}>
                <MessageSquare size={16} />
                <span>
                  <Link to="/signin" style={{ color: 'var(--accent-300)', fontWeight: 600 }}>
                    Sign in
                  </Link>{' '}
                  to join the discussion.
                </span>
              </div>
            )}
          </div>
        </div>

        <aside className="detail-aside">
          <div className="card">
            <h2 className="card-title">Rate this project</h2>
            <p className="hint" style={{ marginBottom: 12 }}>
              One active rating per student. You can change it anytime.
            </p>
            <RatingStars value={rating} onChange={rate} size={26} />
            <p className="dim" style={{ fontSize: '0.84rem', marginTop: 8 }}>
              {rating > 0 ? `Your rating: ${rating}/5` : 'Tap a star to rate'}
            </p>
          </div>

          <div className="card">
            <h2 className="card-title">Project details</h2>
            <div className="meta-grid" style={{ marginTop: 12 }}>
              <div className="meta-item">
                <span>Category</span>
                <strong>{project.category}</strong>
              </div>
              <div className="meta-item">
                <span>Year</span>
                <strong>{project.academicYear}</strong>
              </div>
              <div className="meta-item">
                <span>Team size</span>
                <strong>{project.teamSize}</strong>
              </div>
              <div className="meta-item">
                <span>Status</span>
                <strong style={{ textTransform: 'capitalize' }}>{project.status}</strong>
              </div>
            </div>
            <div style={{ marginTop: 16 }}>
              <span className="filter-label">Technologies</span>
              <div className="row" style={{ marginTop: 8, gap: 5 }}>
                {project.technologies.map((tech) => (
                  <span key={tech} className="tag">
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="card">
            <h2 className="card-title">Owner &amp; team</h2>
            <div className="inline-flex" style={{ marginTop: 12, alignItems: 'flex-start' }}>
              <Avatar name={project.owner.name} tone="mint" />
              <div>
                <div className="inline-flex" style={{ gap: 5 }}>
                  <strong style={{ fontSize: '0.85rem' }}>{project.owner.name}</strong>
                  {project.owner.trusted && <BadgeCheck size={14} style={{ color: 'var(--accent-400)' }} />}
                </div>
                <div className="dim" style={{ fontSize: '0.84rem' }}>
                  {project.owner.role} · project owner
                </div>
              </div>
            </div>
            {project.collaborators.length > 0 && (
              <div style={{ marginTop: 14 }}>
                <span className="filter-label">Collaborators</span>
                <div className="stack" style={{ marginTop: 8, gap: 8 }}>
                  {project.collaborators.map((person) => (
                    <div key={person.name} className="inline-flex">
                      <Avatar name={person.name} size="sm" tone="blue" />
                      <div>
                        <strong style={{ fontSize: '0.78rem' }}>{person.name}</strong>
                        <div className="dim" style={{ fontSize: '0.8rem' }}>
                          {person.role}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="row" style={{ marginTop: 14 }}>
              <a href={safeUrl(project.repoUrl)} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
                <GitBranch size={13} /> Repository
              </a>
              {project.demoUrl && (
                <a href={safeUrl(project.demoUrl)} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
                  <ExternalLink size={13} /> Demo
                </a>
              )}
            </div>
          </div>

          <div className="card" style={{ borderColor: 'color-mix(in srgb, var(--accent-500) 22%, transparent)' }}>
            <div className="inline-flex" style={{ gap: 8, color: 'var(--accent-300)', marginBottom: 6 }}>
              <Users size={15} />
              <strong style={{ fontSize: '0.8rem' }}>Want to collaborate?</strong>
            </div>
            <p className="dim" style={{ fontSize: '0.86rem', lineHeight: 1.5 }}>
              Browse open ideas and send a collaboration request with a short message.
            </p>
            <Button to="/ideas" variant="outline" size="sm" block style={{ marginTop: 10 }}>
              Explore ideas
            </Button>
          </div>
        </aside>
      </div>

      <ReportDialog
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        itemType="project"
        itemTitle={project.title}
      />
    </div>
  )
}
