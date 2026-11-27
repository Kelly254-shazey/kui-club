import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowLeft,
  Calendar,
  Clock,
  ExternalLink,
  FileText,
  Play,
  SearchX,
  ShieldCheck,
  Video,
} from 'lucide-react'
import { api } from '@/api'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Badge'
import { SearchBox, Select } from '@/components/ui/Field'
import { Pagination } from '@/components/ui/Pagination'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { Modal } from '@/components/ui/Modal'
import { formatDate, safeUrl } from '@/lib/format'
import type { Recording } from '@/data/types'

const MONTHS = ['All dates', 'September 2026', 'October 2026', 'November 2026']

export default function RecordingsPage() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const topic = params.get('topic') ?? 'All topics'
  const sort = params.get('sort') ?? 'newest'
  const month = params.get('month') ?? 'All dates'
  const page = Number(params.get('page') ?? '1')
  const [selected, setSelected] = useState<Recording | null>(null)

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['recordings', q, topic, sort, page],
    queryFn: () => api.recordings.list({ q, topic, sort, page, pageSize: 6 }),
  })

  // Topic chips are derived from the archive itself rather than a hardcoded
  // list, so a new recording adds its topic automatically.
  const { data: facetData } = useQuery({
    queryKey: ['recordings', 'facets'],
    queryFn: () => api.recordings.facets(),
  })
  const topics = facetData?.topics ?? []

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (!value || value === 'All topics' || value === 'newest' || value === 'All dates') next.delete(key)
    else next.set(key, value)
    if (key !== 'page') next.delete('page')
    setParams(next, { replace: true })
  }

  const filtered = data?.items.filter((recording) => month === 'All dates' || month === formatDate(recording.date, { month: 'long', year: 'numeric' }))

  return (
    <div className="container page">
      <PageHeader
        eyebrow="Discord · Recording archive"
        title="Coding night recordings"
        description="Watch previous sessions at your own pace. Search by topic or presenter, filter by month, and open the related resources."
        actions={
          <Button to="/discord" variant="outline" icon={<ArrowLeft size={15} />}>
            Back to Discord
          </Button>
        }
      />

      <div className="stack" style={{ gap: 14 }}>
        <div className="browse-toolbar" style={{ marginBottom: 0 }}>
          <SearchBox value={q} onChange={(value) => update('q', value)} placeholder="Search recordings…" id="recording-search" />
          <div style={{ minWidth: 150 }}>
            <Select value={month} onChange={(e) => update('month', e.target.value)} aria-label="Filter by month">
              {MONTHS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Select>
          </div>
          <div style={{ minWidth: 150 }}>
            <Select value={sort} onChange={(e) => update('sort', e.target.value)} aria-label="Sort recordings">
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="views">Most viewed</option>
            </Select>
          </div>
        </div>

        <div className="chip-row" aria-label="Filter by topic">
          <Chip active={topic === 'All topics'} onClick={() => update('topic', 'All topics')}>
            All topics
          </Chip>
          {topics.map((item) => (
            <Chip key={item} active={topic === item} onClick={() => update('topic', item)}>
              {item}
            </Chip>
          ))}
        </div>
      </div>

      <div className="inline-flex" style={{ marginTop: 16, marginBottom: 14 }}>
        <span className="browse-count">
          {isLoading ? 'Loading recordings…' : `${filtered?.length ?? 0} recording${(filtered?.length ?? 0) === 1 ? '' : 's'} in the archive`}
        </span>
      </div>

      {isLoading && (
        <div className="card-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} style={{ height: 290 }} />
          ))}
        </div>
      )}

      {error && !isLoading && <ErrorState title="Could not load recordings" onRetry={() => refetch()} />}

      {filtered && filtered.length === 0 && (
        <EmptyState
          icon={<SearchX size={24} />}
          title="No recordings match that"
          message="Try another topic or month. New recordings are added after each coding night."
          action={<Button size="sm" variant="secondary" onClick={() => setParams(new URLSearchParams(), { replace: true })}>Clear filters</Button>}
        />
      )}

      {filtered && filtered.length > 0 && (
        <>
          <div className="card-grid">
            {filtered.map((recording) => (
              <article key={recording.id} className="recording-card">
                <button
                  type="button"
                  className="recording-thumb"
                  onClick={() => setSelected(recording)}
                  style={{ padding: 0, border: 'none', display: 'block', width: '100%', cursor: 'pointer', textAlign: 'left' }}
                >
                  <span className="sr-only">Watch {recording.title} </span>
                  <img src={recording.thumbnail} alt="" loading="lazy" />
                  <div className="recording-play">
                    <span><Play size={18} fill="currentColor" /></span>
                  </div>
                  <span className="recording-duration">{recording.duration}</span>
                </button>
                <div className="recording-body">
                  <span className="recording-topic">{recording.topic}</span>
                  <h2 className="recording-title">{recording.title}</h2>
                  <p className="dim" style={{ fontSize: '0.88rem', lineHeight: 1.5 }}>
                    {recording.description}
                  </p>
                  <div className="recording-meta">
                    <span>{recording.presenter}</span>
                    <span>{formatDate(recording.date)}</span>
                    <span>{recording.platform}</span>
                  </div>
                  <div className="row" style={{ gap: 4 }}>
                    {recording.tags.slice(0, 3).map((tag) => (
                      <span key={tag} className="tag">{tag}</span>
                    ))}
                  </div>
                  <div className="recording-foot">
                    <span className="dim" style={{ fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Video size={11} /> {recording.views} views
                    </span>
                    <Button size="sm" variant="ghost" onClick={() => setSelected(recording)} icon={<Play size={12} />}>
                      Watch
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <div className="browse-footer">
            <Pagination
              page={data?.page ?? 1}
              totalPages={data?.totalPages ?? 1}
              onChange={(p) => update('page', String(p))}
            />
          </div>
        </>
      )}

      <div className="grid-2" style={{ marginTop: 30 }}>
        <div className="card card-pad-lg">
          <div className="inline-flex" style={{ gap: 8, color: 'var(--accent-300)', marginBottom: 8 }}>
            <ShieldCheck size={16} />
            <h2 className="h3">Only approved recordings</h2>
          </div>
          <p className="muted" style={{ fontSize: '0.83rem' }}>
            Every recording is reviewed before it is published. Discord attachment URLs can expire, so approved
            copies are mirrored to persistent storage and linked here. If a link breaks, report it and we will
            restore it from the archive.
          </p>
          <div className="notice notice-info" style={{ marginTop: 14 }}>
            <FileText size={16} />
            <span>
              Recording links are configurable by administrators. The frontend never stores Discord bot tokens and
              never asks for your Discord credentials.
            </span>
          </div>
        </div>

        <div className="card card-pad-lg">
          <div className="inline-flex" style={{ gap: 8, color: 'var(--accent-300)', marginBottom: 8 }}>
            <Calendar size={16} />
            <h2 className="h3">How the archive works</h2>
          </div>
          <div className="check-list" style={{ marginTop: 10 }}>
            {[
              'Presenters consent to recording before the session starts.',
              'Moderators review and publish approved recordings.',
              'Each recording links to slides, repos and related resources.',
              'Administrators can edit, unpublish or replace broken links.',
            ].map((item) => (
              <div className="check-item" key={item}>
                <span className="check-icon"><Play size={9} /></span>
                <span style={{ fontSize: '0.78rem' }}>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title ?? ''}
        description={selected ? `${selected.topic} · ${selected.presenter} · ${formatDate(selected.date)}` : ''}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setSelected(null)}>Close</Button>
            <a
              href={safeUrl(selected?.videoUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
            >
              <ExternalLink size={15} /> Open recording
            </a>
          </>
        }
      >
        {selected && (
          <div className="stack">
            <div className="recording-thumb" style={{ aspectRatio: '16 / 9', borderRadius: 12 }}>
              <img src={selected.thumbnail} alt="" />
              <div className="recording-play">
                <span><Play size={20} fill="currentColor" /></span>
              </div>
              <span className="recording-duration">{selected.duration}</span>
            </div>
            <p className="muted" style={{ fontSize: '0.86rem', lineHeight: 1.65 }}>{selected.description}</p>
            <div className="meta-grid">
              <div className="meta-item"><span>Duration</span><strong><Clock size={11} style={{ display: 'inline' }} /> {selected.duration}</strong></div>
              <div className="meta-item"><span>Platform</span><strong>{selected.platform}</strong></div>
              <div className="meta-item"><span>Recorded</span><strong>{formatDate(selected.date)}</strong></div>
              <div className="meta-item"><span>Views</span><strong>{selected.views}</strong></div>
            </div>
            <div>
              <span className="filter-label">Related resources</span>
              <div className="row" style={{ marginTop: 8, gap: 6 }}>
                {selected.resources.map((resource) => (
                  <span key={resource} className="tag"><FileText size={10} /> {resource}</span>
                ))}
              </div>
            </div>
            <div className="notice notice-warning">
              <ShieldCheck size={16} />
              <span>
                This is a demo link. In production the URL is configured by an administrator and points to an
                approved, persistent video host.
              </span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
