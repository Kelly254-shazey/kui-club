import { useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Field, Select, Textarea } from '@/components/ui/Field'
import { useToast } from '@/components/ui/Toast'

const REASONS = [
  'Outdated or incorrect content',
  'Broken link or missing file',
  'Spam or promotion',
  'Harassment or abuse',
  'Copyright or plagiarism',
  'Academic dishonesty',
  'Something else',
]

export function ReportDialog({
  open,
  onClose,
  itemType,
  itemTitle,
}: {
  open: boolean
  onClose: () => void
  itemType: string
  itemTitle: string
}) {
  const [reason, setReason] = useState('')
  const [details, setDetails] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const toast = useToast()

  const submit = async () => {
    if (!reason) {
      setError('Please choose a reason so the moderators can route this correctly.')
      return
    }
    setLoading(true)
    await new Promise((r) => setTimeout(r, 650))
    setLoading(false)
    setReason('')
    setDetails('')
    setError('')
    onClose()
    toast('success', 'Report submitted', 'A moderator will review it. You can track it under My reports.')
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Report this content"
      description={`Reporting ${itemType}: ${itemTitle}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} loading={loading}>
            Submit report
          </Button>
        </>
      }
    >
      <Field label="Reason" htmlFor="report-reason" required error={error}>
        <Select id="report-reason" value={reason} onChange={(e) => { setReason(e.target.value); setError('') }}>
          <option value="">Choose a reason…</option>
          {REASONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Details (optional)" htmlFor="report-details" hint="Add links, screenshots context or anything that helps us understand quickly.">
        <Textarea
          id="report-details"
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="What is wrong with this content?"
          style={{ minHeight: 90 }}
        />
      </Field>
    </Modal>
  )
}
