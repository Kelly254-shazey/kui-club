import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { CheckCircle2, Flag, Gavel, RotateCcw, Shield } from 'lucide-react'
import { api } from '@/api'
import { useAuth } from '@/auth/AuthContext'
import { PageHeader } from '@/components/ui/PageHeader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Field } from '@/components/ui/Field'
import { Tabs } from '@/components/ui/Tabs'
import { ErrorState, ForbiddenState, Skeleton } from '@/components/ui/Feedback'
import { useToast } from '@/components/ui/Toast'
import { formatDate } from '@/lib/format'
import type { ReportItem } from '@/data/types'

export default function ModerationPage() {
  const { can } = useAuth()
  const [params, setParams] = useSearchParams()
  const tabParam = params.get('tab')
  const [tab, setTabState] = useState(tabParam === 'appeals' ? 'appeals' : tabParam === 'decisions' ? 'decisions' : 'queue')
  const setTab = (next: string) => {
    setTabState(next)
    const update = new URLSearchParams(params)
    if (next === 'queue') update.delete('tab')
    else update.set('tab', next)
    setParams(update, { replace: true })
  }
  const toast = useToast()
  const { data: reports, isLoading, error } = useQuery({ queryKey: ['admin-reports'], queryFn: () => api.admin.reports() })
  const [selected, setSelected] = useState<ReportItem | null>(null)
  const [reason, setReason] = useState('')
  const [errorText, setErrorText] = useState('')
  const [decisions, setDecisions] = useState<string[]>([])

  const queue = useMemo(
    () => (reports ?? []).filter((r) => r.status === 'open' || r.status === 'under_review'),
    [reports],
  )
  const appeals = useMemo(() => (reports ?? []).filter((r) => r.status === 'appealed'), [reports])

  if (!can('moderate')) {
    return (
      <div className="container page">
        <ForbiddenState
          title="Moderators only"
          message="You need the moderator or admin role to review reports. Switch the demo view to Admin to explore this workspace."
        />
      </div>
    )
  }

  const decide = (decision: string) => {
    if (!selected) return
    if (reason.trim().length < 6) {
      setErrorText('A reason is required for every moderation decision.')
      return
    }
    setDecisions((prev) => [...prev, `${selected.id}:${decision}`])
    setSelected(null)
    setReason('')
    toast('success', 'Decision recorded', `${selected.title}: ${decision}. Audit entry created.`)
  }

  return (
    <div className="container page">
      <PageHeader
        eyebrow="Trust & safety"
        title="Moderation queue"
        description="Review reported content in context, decide with a reason, and keep conversations readable."
        actions={
          <Badge variant="warning" dot>
            {queue.length} waiting
          </Badge>
        }
      />

      {isLoading && <Skeleton style={{ height: 360 }} />}
      {error && <ErrorState title="Could not load the queue" />}

      {!isLoading && !error && (
        <>
          <Tabs
            value={tab}
            onChange={setTab}
            items={[
              { id: 'queue', label: 'Queue', count: queue.length },
              { id: 'appeals', label: 'Appeals', count: appeals.length },
              { id: 'decided', label: 'My decisions', count: decisions.length },
            ]}
          />

          <div className="stack" style={{ marginTop: 16 }}>
            {tab === 'queue' &&
              queue.map((report) => (
                <div key={report.id} className="admin-card" style={{ padding: 16 }}>
                  <div className="inline-flex" style={{ alignItems: 'flex-start', width: '100%', flexWrap: 'wrap', gap: 12 }}>
                    <span className="notif-icon" data-type="moderation"><Flag size={15} /></span>
                    <div style={{ flex: 1, minWidth: 220 }}>
                      <div className="inline-flex" style={{ gap: 6, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: '0.86rem' }}>{report.title}</strong>
                        <Badge variant="outline">{report.type}</Badge>
                      </div>
                      <div className="dim" style={{ fontSize: '0.84rem', marginTop: 3 }}>
                        {report.reason} · by {report.reporter} · {formatDate(report.createdAt)}
                      </div>
                    </div>
                    <Badge variant={report.severity === 'high' ? 'danger' : report.severity === 'medium' ? 'warning' : 'info'}>
                      {report.severity}
                    </Badge>
                    <Button size="sm" variant="secondary" onClick={() => { setSelected(report); setReason(''); setErrorText('') }}>
                      Review
                    </Button>
                  </div>
                </div>
              ))}

            {tab === 'queue' && queue.length === 0 && (
              <div className="state">
                <div className="state-icon"><CheckCircle2 size={24} /></div>
                <div className="state-title">Queue is clear</div>
                <p className="state-msg">No reports waiting. New ones appear automatically.</p>
              </div>
            )}

            {tab === 'appeals' &&
              appeals.map((report) => (
                <div key={report.id} className="admin-card" style={{ padding: 16 }}>
                  <div className="inline-flex" style={{ alignItems: 'flex-start', width: '100%', flexWrap: 'wrap', gap: 12 }}>
                    <span className="notif-icon" data-type="moderation"><RotateCcw size={15} /></span>
                    <div style={{ flex: 1, minWidth: 220 }}>
                      <strong style={{ fontSize: '0.86rem' }}>{report.title}</strong>
                      <div className="dim" style={{ fontSize: '0.84rem', marginTop: 3 }}>
                        Appeal against a removal · {report.reason}
                      </div>
                    </div>
                    <Badge variant="purple">Appealed</Badge>
                    <Button size="sm" variant="secondary" onClick={() => toast('info', 'Appeal opened', 'Review the original decision and the owner’s statement.')}>
                      Review appeal
                    </Button>
                  </div>
                </div>
              ))}

            {tab === 'appeals' && appeals.length === 0 && (
              <div className="state">
                <div className="state-icon"><Gavel size={24} /></div>
                <div className="state-title">No open appeals</div>
                <p className="state-msg">When an owner appeals a decision, it appears here.</p>
              </div>
            )}

            {tab === 'decided' &&
              (decisions.length > 0 ? (
                decisions.map((entry) => {
                  const [id, decision] = entry.split(':')
                  const report = reports?.find((r) => r.id === id)
                  return (
                    <div key={entry} className="admin-card" style={{ padding: 14 }}>
                      <div className="inline-flex" style={{ width: '100%' }}>
                        <CheckCircle2 size={16} style={{ color: 'var(--success)' }} />
                        <strong style={{ fontSize: '0.82rem', marginLeft: 8 }}>{report?.title}</strong>
                        <Badge variant="success" style={{ marginLeft: 'auto' }}>{decision}</Badge>
                      </div>
                    </div>
                  )
                })
              ) : (
                <div className="state">
                  <div className="state-icon"><Shield size={24} /></div>
                  <div className="state-title">No decisions yet this session</div>
                  <p className="state-msg">Your decisions are recorded with a reason in the audit log.</p>
                </div>
              ))}
          </div>
        </>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Review · ${selected.title}` : 'Review report'}
        description={selected ? `${selected.reason} · reported by ${selected.reporter}` : ''}
        footer={
          <>
            <Button variant="ghost" onClick={() => setSelected(null)}>Cancel</Button>
            <Button variant="danger" onClick={() => decide('Upheld — content removed')} icon={<Gavel size={15} />}>
              Uphold report
            </Button>
            <Button onClick={() => decide('Restored — report dismissed')} icon={<CheckCircle2 size={15} />}>
              Restore content
            </Button>
          </>
        }
      >
        <div className="stack">
          <div className="notice notice-warning">
            <Shield size={16} />
            <span>
              Review the content in context before deciding. Removal leaves a placeholder so the thread still makes
              sense. The owner can appeal.
            </span>
          </div>
          <Field label="Reason" htmlFor="mod-reason" required error={errorText} hint="Shared with the content owner and stored in the audit log.">
            <textarea
              id="mod-reason"
              className="textarea"
              style={{ minHeight: 100 }}
              value={reason}
              onChange={(e) => { setReason(e.target.value); setErrorText('') }}
              placeholder="Reference the club guideline this decision applies."
            />
          </Field>
        </div>
      </Modal>
    </div>
  )
}
