import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  BadgeCheck,
  Bookmark,
  ChevronRight,
  Download,
  Eye,
  Flag,
  Lock,
  Share2,
  Sparkles,
} from 'lucide-react'
import { api } from '@/api'
import { useAuth } from '@/auth/AuthContext'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { RatingStars } from '@/components/ui/RatingStars'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { ReportDialog } from '@/components/domain/ReportDialog'
import { ResourceCard } from '@/components/domain/ResourceCard'
import { useToast } from '@/components/ui/Toast'
import { formatDate } from '@/lib/format'

export default function ResourceDetail() {
  const { id } = useParams()
  const { isMember, isAuthenticated } = useAuth()
  const toast = useToast()
  const [reportOpen, setReportOpen] = useState(false)
  const [saved, setSaved] = useState(false)

  const { data: resource, isLoading, error } = useQuery({
    queryKey: ['resource', id],
    queryFn: () => api.resources.get(id ?? ''),
    enabled: Boolean(id),
  })

  const { data: related } = useQuery({
    queryKey: ['resource-related', id],
    queryFn: () => api.resources.related(id ?? ''),
    enabled: Boolean(id),
  })

  if (isLoading) {
    return (
      <div className="container page">
        <Skeleton style={{ width: 240, height: 14, marginBottom: 18 }} />
        <div className="detail-hero">
          <div className="detail-main">
            <Skeleton style={{ height: 260 }} />
            <Skeleton style={{ height: 34, width: '70%' }} />
            <Skeleton style={{ height: 16 }} />
            <Skeleton style={{ height: 16, width: '85%' }} />
          </div>
          <Skeleton style={{ height: 300 }} />
        </div>
      </div>
    )
  }

  if (error || !resource) {
    return (
      <div className="container page">
        <ErrorState
          title="Resource not found"
          message="It may have been removed, or the link is wrong. Browse the library to find something else."
        />
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Button to="/resources" variant="secondary">
            Back to resources
          </Button>
        </div>
      </div>
    )
  }

  const locked = resource.premium && !isMember

  const download = () => {
    if (!isAuthenticated) {
      toast('info', 'Sign in to download', 'Create a free account to download resources and track your history.')
      return
    }
    toast('success', 'Download started', `${resource.title} · ${resource.size}`)
  }

  return (
    <div className="container page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <ChevronRight size={12} />
        <Link to="/resources">Resources</Link>
        <ChevronRight size={12} />
        <span aria-current="page">{resource.title}</span>
      </nav>

      <div className="detail-hero" style={{ marginTop: 18 }}>
        <div className="detail-main">
          <div className="detail-cover">
            <img src={resource.cover ?? '/images/library.webp'} alt="" />
          </div>

          <div>
            <div className="inline-flex" style={{ marginBottom: 10, flexWrap: 'wrap' }}>
              <Badge variant="neutral">{resource.type}</Badge>
              <Badge variant="outline">{resource.courseCode}</Badge>
              <Badge variant="outline">{resource.year}</Badge>
              {resource.premium && <Badge variant="gold">Premium</Badge>}
            </div>
            <h1 className="h1">{resource.title}</h1>
            <p className="lead" style={{ marginTop: 10 }}>
              {resource.description}
            </p>
          </div>

          <div className="row" style={{ gap: 8 }}>
            {resource.tags.map((tag) => (
              <span key={tag} className="tag">
                #{tag}
              </span>
            ))}
          </div>

          <div className="row">
            <RatingStars value={resource.rating} readOnly showValue size={16} />
            <span className="dim" style={{ fontSize: '0.88rem' }}>
              {resource.ratingCount} ratings
            </span>
            <span className="dim" style={{ fontSize: '0.88rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Eye size={13} /> {resource.downloads} downloads
            </span>
          </div>

          <div className="row" style={{ marginTop: 6 }}>
            <Button onClick={download} icon={<Download size={16} />} disabled={locked}>
              {locked ? 'Locked' : 'Download resource'}
            </Button>
            <Button variant="secondary" icon={<Bookmark size={16} />} onClick={() => { setSaved((s) => !s); toast(saved ? 'info' : 'success', saved ? 'Removed from bookmarks' : 'Saved to bookmarks') }}>
              {saved ? 'Saved' : 'Bookmark'}
            </Button>
            <Button variant="ghost" icon={<Share2 size={15} />} onClick={() => { navigator.clipboard?.writeText(window.location.href); toast('success', 'Link copied') }}>
              Share
            </Button>
            <Button variant="ghost" icon={<Flag size={15} />} onClick={() => setReportOpen(true)}>
              Report
            </Button>
          </div>

          <div className="doc-preview">
            {locked && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  zIndex: 2,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  background: 'rgba(4,38,44,0.86)',
                  backdropFilter: 'blur(3px)',
                  borderRadius: 'var(--radius)',
                }}
              >
                <Lock size={26} style={{ color: 'var(--gold-300)' }} />
                <strong>Premium resource</strong>
                <span className="dim" style={{ fontSize: '0.78rem' }}>
                  Unlock with an active KUI membership.
                </span>
                <Button to="/membership" size="sm" variant="gold" icon={<Sparkles size={14} />}>
                  See plans
                </Button>
              </div>
            )}
            <div className="doc-page" aria-hidden="true">
              <div className="doc-page-title" />
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className={`doc-page-line ${i % 4 === 3 ? 'short' : ''}`} />
              ))}
              <span className="doc-page-num">1 / {resource.pages ?? 24}</span>
            </div>
            <span className="dim" style={{ fontSize: '0.84rem' }}>
              Preview · page 1 of {resource.pages ?? 24}
            </span>
          </div>
        </div>

        <aside className="detail-aside">
          <div className="card">
            <h2 className="card-title">Resource details</h2>
            <div className="meta-grid" style={{ marginTop: 12 }}>
              <div className="meta-item">
                <span>Course</span>
                <strong>{resource.course}</strong>
              </div>
              <div className="meta-item">
                <span>Unit</span>
                <strong>{resource.unit}</strong>
              </div>
              <div className="meta-item">
                <span>Format</span>
                <strong>{resource.format.toUpperCase()} · {resource.size}</strong>
              </div>
              <div className="meta-item">
                <span>Uploaded</span>
                <strong>{formatDate(resource.uploadedAt)}</strong>
              </div>
              <div className="meta-item">
                <span>Pages</span>
                <strong>{resource.pages ?? '—'}</strong>
              </div>
              <div className="meta-item">
                <span>Status</span>
                <strong style={{ textTransform: 'capitalize' }}>{resource.status.replace('_', ' ')}</strong>
              </div>
            </div>
          </div>

          <div className="card">
            <h2 className="card-title">Contributor</h2>
            <div className="inline-flex" style={{ marginTop: 10, alignItems: 'flex-start' }}>
              <span className="avatar" style={{ background: 'linear-gradient(135deg,#2F63C8,#172D5E)' }}>
                {resource.contributor.name
                  .split(' ')
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join('')}
              </span>
              <div>
                <div className="inline-flex" style={{ gap: 5 }}>
                  <strong style={{ fontSize: '0.85rem' }}>{resource.contributor.name}</strong>
                  {resource.contributor.trusted && <BadgeCheck size={14} style={{ color: 'var(--accent-400)' }} />}
                </div>
                <div className="dim" style={{ fontSize: '0.84rem' }}>
                  {resource.contributor.role}
                  {resource.contributor.trusted ? ' · verified contributor' : ''}
                </div>
              </div>
            </div>
            <p className="hint" style={{ marginTop: 10 }}>
              {resource.contributor.trusted
                ? 'Trusted contributors publish without prior review.'
                : 'Uploaded by a student and reviewed by the club before publication.'}
            </p>
          </div>

          {related && related.length > 0 && (
            <div>
              <div className="dash-card-head">
                <h2 className="h3">Related resources</h2>
              </div>
              <div className="stack">
                {related.map((item) => (
                  <ResourceCard key={item.id} resource={item} />
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      <ReportDialog
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        itemType="resource"
        itemTitle={resource.title}
      />
    </div>
  )
}
