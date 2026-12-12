import { useState, type FormEvent } from 'react'
import { http } from '@/api/http'
import { text, unwrap, type RecordData } from '@/api/laravel'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { PageHeader } from '@/components/ui/PageHeader'
import { ActionFeedback } from './shared'
import { useAction } from './useAction'

const REASONS = [
  'copyright', 'spam', 'misinformation', 'harassment', 'personal_data',
  'unsafe_file', 'incorrect_material', 'duplicate', 'other',
]

/**
 * POST /api/v1/moderation/content-reports and POST /api/v1/moderation/appeals.
 * The backend has no "list reports by reporter" endpoint, so this page only
 * displays confirmations for submissions made in this session — no invented list.
 */
export default function MyReports() {
  const { busy, error, message, run } = useAction()
  const [contentId, setContentId] = useState('')
  const [reasonCode, setReasonCode] = useState('copyright')
  const [details, setDetails] = useState('')
  const [submitted, setSubmitted] = useState<{ kind: string; id: string }[]>([])
  const [appealReportId, setAppealReportId] = useState('')
  const [appealReason, setAppealReason] = useState('')

  async function submitReport(event: FormEvent) {
    event.preventDefault()
    await run(async () => {
      const result = await http.post<unknown>('/moderation/content-reports', {
        content_id: Number(contentId),
        reason_code: reasonCode,
        details: details || null,
      })
      const created = unwrap<RecordData>(result)
      const id = text(created?.content_report_id ?? created?.report_id ?? created?.id)
      setSubmitted((old) => [...old, { kind: 'Report', id: id || 'submitted' }])
      setDetails('')
    }, 'Report submitted to the moderation queue.')
  }

  async function submitAppeal(event: FormEvent) {
    event.preventDefault()
    await run(async () => {
      const result = await http.post<unknown>('/moderation/appeals', {
        report_id: Number(appealReportId),
        reason: appealReason,
      })
      const created = unwrap<RecordData>(result)
      const id = text(created?.moderation_appeal_id ?? created?.appeal_id ?? created?.id)
      setSubmitted((old) => [...old, { kind: 'Appeal', id: id || 'submitted' }])
      setAppealReason('')
    }, 'Appeal submitted.')
  }

  return (
    <div className="container page">
      <PageHeader title="My reports" description="Report content or appeal a moderation decision." />
      <p className="hint">
        The Laravel backend does not expose an endpoint that lists reports by reporter. This page
        shows only the server confirmations for submissions made during this session; it does not
        invent a report history. Reloading clears this local list.
      </p>

      <form className="card card-pad-lg stack" onSubmit={(event) => void submitReport(event)}>
        <h2 className="h3">Report content</h2>
        <Field label="Content id" htmlFor="my-reports-content-id" required hint="The numeric id of the resource, project, idea or post.">
          <Input id="my-reports-content-id" type="number" min={1} required value={contentId} onChange={(e) => setContentId(e.target.value)} />
        </Field>
        <Field label="Reason" htmlFor="my-reports-reason" required>
          <Select id="my-reports-reason" value={reasonCode} onChange={(e) => setReasonCode(e.target.value)}>
            {REASONS.map((reason) => <option key={reason} value={reason}>{reason.replace('_', ' ')}</option>)}
          </Select>
        </Field>
        <Field label="Details" htmlFor="my-reports-details">
          <Textarea id="my-reports-details" maxLength={2000} value={details} onChange={(e) => setDetails(e.target.value)} />
        </Field>
        <div><Button type="submit" loading={busy} disabled={busy || !contentId}>Submit report</Button></div>
      </form>

      <form className="card card-pad-lg stack" style={{ marginTop: 20 }} onSubmit={(event) => void submitAppeal(event)}>
        <h2 className="h3">Appeal a moderation decision</h2>
        <Field label="Report id" htmlFor="my-reports-appeal-report" required>
          <Input id="my-reports-appeal-report" type="number" min={1} required value={appealReportId} onChange={(e) => setAppealReportId(e.target.value)} />
        </Field>
        <Field label="Reason" htmlFor="my-reports-appeal-reason" required hint="At least 10 characters.">
          <Textarea id="my-reports-appeal-reason" required minLength={10} maxLength={10000} value={appealReason} onChange={(e) => setAppealReason(e.target.value)} />
        </Field>
        <div><Button type="submit" loading={busy} disabled={busy || !appealReportId || appealReason.trim().length < 10}>Submit appeal</Button></div>
      </form>

      <ActionFeedback error={error} message={message} />
      {submitted.length > 0 && (
        <section className="card card-pad-lg" style={{ marginTop: 20 }}>
          <h2 className="h3">Confirmations from this session</h2>
          <ul>{submitted.map((item, index) => <li key={index}>{item.kind} #{item.id}</li>)}</ul>
        </section>
      )}
    </div>
  )
}
