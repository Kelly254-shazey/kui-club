import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { http } from '@/api/http'
import { parsePage, text, time, unwrap, type RecordData } from '@/api/laravel'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { PageHeader } from '@/components/ui/PageHeader'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { ActionFeedback } from './shared'
import { useAction } from './useAction'

const ACTIONS = ['approve', 'restrict', 'remove', 'restore', 'reject', 'hide', 'unhide']

/**
 * GET /api/v1/moderation/reports, GET /reports/{id}, POST /actions,
 * POST /appeals/{id}/decision. All backed by real Laravel endpoints.
 */
export default function Moderation({ variant = 'queue' }: { variant?: 'queue' | 'admin' }) {
  const client = useQueryClient()
  const { busy, error, message, run } = useAction()
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [selected, setSelected] = useState('')
  const [detail, setDetail] = useState<RecordData | null>(null)
  const [action, setAction] = useState('approve')
  const [notes, setNotes] = useState('')
  const [appealId, setAppealId] = useState('')
  const [decision, setDecision] = useState('upheld')
  const [decisionNote, setDecisionNote] = useState('')

  const query = useQuery({
    queryKey: ['laravel', 'moderation-reports', page, status],
    queryFn: () => http.get<unknown>(`/moderation/reports?per_page=15&page=${page}${status ? `&status=${status}` : ''}`),
  })
  const data = query.data ? parsePage<RecordData>(query.data) : null

  async function openReport(id: unknown) {
    const reportId = text(id)
    setSelected(reportId)
    setDetail(null)
    await run(async () => {
      const result = await http.get<unknown>(`/moderation/reports/${encodeURIComponent(reportId)}`)
      setDetail(unwrap<RecordData>(result) ?? null)
    }, 'Report loaded.')
  }

  async function submitAction() {
    if (!selected || !detail) return
    const contentId = text(detail.content_id)
    if (!contentId) {
      await run(() => Promise.reject(new Error('The report does not include a content id.')))
      return
    }
    await run(async () => {
      await http.post('/moderation/actions', {
        content_id: Number(contentId),
        report_id: Number(selected),
        action,
        notes: notes || null,
      })
      setNotes('')
      await client.invalidateQueries({ queryKey: ['laravel', 'moderation-reports'] })
    }, 'Moderation action recorded.')
  }

  async function decideAppeal() {
    if (!appealId) return
    await run(async () => {
      await http.post(`/moderation/appeals/${encodeURIComponent(appealId)}/decision`, {
        decision,
        decision_note: decisionNote || null,
      })
      setDecisionNote('')
    }, 'Appeal decision recorded.')
  }

  return (
    <div className="container page">
      <PageHeader
        title={variant === 'admin' ? 'Reports & appeals' : 'Moderation queue'}
        description="Open reports from v_open_moderation_reports. Laravel enforces moderation.review permission."
      />
      <div className="card card-pad-lg row" style={{ gap: 12, flexWrap: 'wrap' }}>
        <Field label="Status" htmlFor="moderation-status">
          <Select id="moderation-status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}>
            <option value="">All open</option>
            <option value="submitted">Submitted</option>
            <option value="under_review">Under review</option>
          </Select>
        </Field>
        <Button variant="secondary" size="sm" onClick={() => void query.refetch()}>Refresh</Button>
      </div>

      {query.isLoading && <Skeleton style={{ height: 100, marginTop: 16 }} />}
      {query.error && (
        <ErrorState title="Could not load the moderation queue" message={query.error instanceof Error ? query.error.message : undefined} onRetry={() => void query.refetch()} />
      )}
      {data && data.items.length === 0 && <p className="muted">No open reports match this filter.</p>}
      <div className="stack" style={{ marginTop: 16 }}>
        {data?.items.map((report, index) => {
          const id = text(report.content_report_id ?? report.report_id ?? index)
          return (
            <article className="card card-pad-lg" key={id}>
              <h2 className="h3">Report #{id}</h2>
              <p>{text(report.reason_code)} · {text(report.status)} · {time(report.created_at)}</p>
              {report.details != null && <p className="muted">{text(report.details)}</p>}
              <Button size="sm" variant="secondary" disabled={busy} onClick={() => void openReport(id)}>Review report</Button>
            </article>
          )
        })}
      </div>
      {data && data.lastPage > 1 && (
        <div className="row" style={{ marginTop: 16 }}>
          <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
          <span>Page {data.page} of {data.lastPage}</span>
          <Button variant="secondary" size="sm" disabled={page >= data.lastPage} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      )}

      {selected && (
        <section className="card card-pad-lg stack" style={{ marginTop: 24 }}>
          <h2 className="h2">Report #{selected}</h2>
          {detail ? (
            <pre className="hint" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{JSON.stringify(detail, null, 2)}</pre>
          ) : <p className="muted">Report details could not be loaded.</p>}
          <Field label="Action" htmlFor="moderation-action">
            <Select id="moderation-action" value={action} onChange={(e) => setAction(e.target.value)}>
              {ACTIONS.map((item) => <option key={item} value={item}>{item}</option>)}
            </Select>
          </Field>
          <Field label="Notes" htmlFor="moderation-notes" hint="Stored in the moderation audit trail.">
            <Textarea id="moderation-notes" maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
          <div><Button disabled={busy || !detail} loading={busy} onClick={() => void submitAction()}>Record action</Button></div>
        </section>
      )}

      <section className="card card-pad-lg stack" style={{ marginTop: 24 }}>
        <h2 className="h2">Decide an appeal</h2>
        <p className="hint">
          POST /moderation/appeals/{'{id}'}/decision exists, but this backend does not expose a
          listing endpoint for pending appeals. Enter an appeal id you received from the platform;
          no appeal list is simulated here.
        </p>
        <Field label="Appeal id" htmlFor="moderation-appeal-id" required>
          <Input id="moderation-appeal-id" type="number" min={1} value={appealId} onChange={(e) => setAppealId(e.target.value)} />
        </Field>
        <Field label="Decision" htmlFor="moderation-decision">
          <Select id="moderation-decision" value={decision} onChange={(e) => setDecision(e.target.value)}>
            <option value="upheld">Uphold</option>
            <option value="overturned">Overturn</option>
          </Select>
        </Field>
        <Field label="Decision note" htmlFor="moderation-decision-note">
          <Textarea id="moderation-decision-note" maxLength={2000} value={decisionNote} onChange={(e) => setDecisionNote(e.target.value)} />
        </Field>
        <div><Button disabled={busy || !appealId} loading={busy} onClick={() => void decideAppeal()}>Record decision</Button></div>
      </section>
      <ActionFeedback error={error} message={message} />
    </div>
  )
}
