import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, CheckCircle2, Flag, RotateCcw, Shield } from 'lucide-react'
import { api } from '@/api'
import { PageHeader } from '@/components/ui/PageHeader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Field, Select } from '@/components/ui/Field'
import { StatTile } from '@/components/ui/Card'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { useToast } from '@/components/ui/Toast'
import { formatDate } from '@/lib/format'
import type { ReportItem } from '@/data/types'

const SEVERITY_VARIANT: Record<string, 'danger' | 'warning' | 'info'> = {
  high: 'danger',
  medium: 'warning',
  low: 'info',
}

const STATUS_VARIANT: Record<string, 'info' | 'warning' | 'success' | 'mint' | 'purple'> = {
  open: 'info',
  under_review: 'warning',
  upheld: 'success',
  restored: 'success',
  appealed: 'purple',
}

export default function AdminReports() {
  const toast = useToast()
  const { data: reports, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-reports'],
    queryFn: () => api.admin.reports(),
  })
  const [status, setStatus] = useState('All')
  const [severity, setSeverity] = useState('All')
  const [type, setType] = useState('All')
  const [selected, setSelected] = useState<ReportItem | null>(null)
  const [decision, setDecision] = useState<'uphold' | 'restore' | 'restrict' | 'dismiss'>('uphold')
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [appeal, setAppeal] = useState<ReportItem | null>(null)

  const filtered = useMemo(
    () =>
      (reports ?? []).filter((report) => {
        const matchesStatus = status === 'All' || report.status === status
        const matchesSeverity = severity === 'All' || report.severity === severity
        const matchesType = type === 'All' || report.type === type
        return matchesStatus && matchesSeverity && matchesType
      }),
    [reports, status, severity, type],
  )

  const open = (reports ?? []).filter((r) => r.status === 'open' || r.status === 'under_review').length
  const upheld = (reports ?? []).filter((r) => r.status === 'upheld').length
  const appealed = (reports ?? []).filter((r) => r.status === 'appealed').length

  const submitDecision = () => {
    if (!selected) return
    if (reason.trim().length < 6) {
      setError('A reason is required. It is stored with the audit entry and shared in the appeal record.')
      return
    }
    setError('')
    toast(
      'success',
      'Decision recorded',
      `${selected.title}: ${decision}. The reporter and content owner will be notified.`,
    )
    setSelected(null)
    setReason('')
  }

  return (
    <div>
      <PageHeader
        eyebrow="Admin · Trust & safety"
        title="Reports & appeals"
        description="Review reported content in context, decide with a reason, and keep the conversation readable. Sensitive decisions are audit-logged."
        actions={
          <Button variant="secondary" icon={<Shield size={15} />}>
            Moderation policy
          </Button>
        }
      />

      <div className="admin-stats">
        <StatTile label="Open queue" value={String(open)} delta="needs a decision" icon={<Flag size={16} />} />
        <StatTile label="Upheld" value={String(upheld)} delta="content actioned" icon={<CheckCircle2 size={16} />} />
        <StatTile label="Appealed" value={String(appealed)} delta="awaiting review" icon={<RotateCcw size={16} />} />
        <StatTile label="Avg. response" value="4h" delta="last 30 days" icon={<AlertTriangle size={16} />} />
      </div>

      <div className="admin-card" style={{ marginBottom: 14 }}>
        <div className="browse-toolbar" style={{ marginBottom: 0 }}>
          <div style={{ minWidth: 150 }}>
            <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
              <option value="All">All statuses</option>
              <option value="open">Open</option>
              <option value="under_review">Under review</option>
              <option value="upheld">Upheld</option>
              <option value="restored">Restored</option>
              <option value="appealed">Appealed</option>
            </Select>
          </div>
          <div style={{ minWidth: 140 }}>
            <Select value={severity} onChange={(e) => setSeverity(e.target.value)} aria-label="Filter by severity">
              <option value="All">All severities</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </Select>
          </div>
          <div style={{ minWidth: 140 }}>
            <Select value={type} onChange={(e) => setType(e.target.value)} aria-label="Filter by content type">
              <option value="All">All types</option>
              <option value="resource">Resource</option>
              <option value="project">Project</option>
              <option value="question">Question</option>
              <option value="comment">Comment</option>
              <option value="thread">Thread</option>
              <option value="user">User</option>
            </Select>
          </div>
          <span className="browse-count">{filtered.length} reports</span>
        </div>
      </div>

      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : isLoading ? (
        <Skeleton style={{ height: 400 }} />
      ) : (
        <div className="stack" style={{ gap: 10 }}>
          {filtered.map((report) => (
            <div key={report.id} className="admin-card" style={{ padding: 16 }}>
              <div className="inline-flex" style={{ alignItems: 'flex-start', width: '100%', flexWrap: 'wrap', gap: 12 }}>
                <span className="notif-icon" data-type="moderation">
                  <Flag size={15} />
                </span>
                <div style={{ flex: 1, minWidth: 220 }}>
                  <div className="inline-flex" style={{ gap: 6, flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '0.86rem' }}>{report.title}</strong>
                    <Badge variant="outline">{report.type}</Badge>
                  </div>
                  <div className="dim" style={{ fontSize: '0.84rem', marginTop: 3 }}>
                    Reason: {report.reason} · reported by {report.reporter} · {formatDate(report.createdAt)}
                  </div>
                </div>
                <Badge variant={SEVERITY_VARIANT[report.severity] ?? 'info'}>{report.severity}</Badge>
                <Badge variant={STATUS_VARIANT[report.status] ?? 'default'}>{report.status.replace('_', ' ')}</Badge>
                <div className="row" style={{ gap: 6 }}>
                  <Button size="sm" variant="secondary" onClick={() => { setSelected(report); setReason(''); setError('') }}>
                    Review
                  </Button>
                  {report.status === 'appealed' && (
                    <Button size="sm" variant="ghost" onClick={() => setAppeal(report)}>
                      Appeal
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="state">
              <div className="state-icon"><CheckCircle2 size={24} /></div>
              <div className="state-title">No reports in this view</div>
              <p className="state-msg">Adjust the filters or enjoy the quiet.</p>
            </div>
          )}
        </div>
      )}

      <div className="notice notice-warning" style={{ marginTop: 18 }}>
        <AlertTriangle size={17} />
        <span>
          Moderation decisions affect real students. Review the content in context, apply the club policy
          consistently, and always record a reason. Owners can appeal a removal.
        </span>
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Review report · ${selected.title}` : 'Review report'}
        description={selected ? `${selected.type} · ${selected.reason} · severity ${selected.severity}` : ''}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setSelected(null)}>Cancel</Button>
            <Button variant="danger" onClick={submitDecision} icon={<Shield size={15} />}>
              Record decision
            </Button>
          </>
        }
      >
        {selected && (
          <div className="stack">
            <div className="card card-pad-sm">
              <div className="dim" style={{ fontSize: '0.84rem', marginBottom: 6 }}>Reported content preview</div>
              <p className="muted" style={{ fontSize: '0.84rem' }}>
                The item is shown in context here so you can judge it fairly. A removed item leaves a placeholder
                in the thread so the conversation still makes sense.
              </p>
            </div>

            <div className="filter-group">
              <span className="filter-label">Decision</span>
              {[
                ['uphold', 'Uphold report — remove or restrict content'],
                ['restore', 'Restore content — report was mistaken'],
                ['restrict', 'Restrict — visible with a warning'],
                ['dismiss', 'Dismiss — no action needed'],
              ].map(([value, label]) => (
                <label key={value} className="filter-option">
                  <input
                    type="radio"
                    name="decision"
                    checked={decision === value}
                    onChange={() => setDecision(value as typeof decision)}
                  />
                  {label}
                </label>
              ))}
            </div>

            <Field label="Reason" htmlFor="decision-reason" required error={error} hint="Visible to the content owner and stored in the audit log.">
              <textarea
                id="decision-reason"
                className="textarea"
                style={{ minHeight: 100 }}
                value={reason}
                onChange={(e) => { setReason(e.target.value); setError('') }}
                placeholder="Explain the decision with reference to the club guidelines."
              />
            </Field>

            <div className="meta-grid">
              <div className="meta-item"><span>Reporter</span><strong>{selected.reporter}</strong></div>
              <div className="meta-item"><span>Severity</span><strong style={{ textTransform: 'capitalize' }}>{selected.severity}</strong></div>
              <div className="meta-item"><span>Type</span><strong>{selected.type}</strong></div>
              <div className="meta-item"><span>Current status</span><strong style={{ textTransform: 'capitalize' }}>{selected.status.replace('_', ' ')}</strong></div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(appeal)}
        onClose={() => setAppeal(null)}
        title="Appeal details"
        description={appeal ? appeal.title : ''}
        footer={
          <>
            <Button variant="ghost" onClick={() => setAppeal(null)}>Close</Button>
            <Button onClick={() => { setAppeal(null); toast('success', 'Appeal resolved', 'The decision and outcome were recorded.') }}>
              Resolve appeal
            </Button>
          </>
        }
      >
        <div className="stack">
          <div className="notice notice-info">
            <RotateCcw size={16} />
            <span>
              Appeals are reviewed by a different moderator where possible. The original decision, reason and
              audit entry remain attached.
            </span>
          </div>
          <p className="muted" style={{ fontSize: '0.84rem' }}>
            <strong>Appeal statement:</strong> “I believe this was a mistake. The link is now fixed and the content
            follows the guidelines. Please restore it so the group can use it.”
          </p>
          <div className="meta-grid">
            <div className="meta-item"><span>Submitted</span><strong>2 days ago</strong></div>
            <div className="meta-item"><span>Original decision</span><strong>Removed</strong></div>
            <div className="meta-item"><span>Owner</span><strong>Mercy Achieng</strong></div>
            <div className="meta-item"><span>Status</span><strong>Appealed</strong></div>
          </div>
        </div>
      </Modal>
    </div>
  )
}
