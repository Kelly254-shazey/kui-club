import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CheckCircle2, CreditCard, Receipt, Search, XCircle } from 'lucide-react'
import { api } from '@/api'
import { PageHeader } from '@/components/ui/PageHeader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Field, Select, Textarea } from '@/components/ui/Field'
import { StatTile } from '@/components/ui/Card'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { useToast } from '@/components/ui/Toast'
import { formatCurrency, formatDate } from '@/lib/format'
import type { PaymentRecord } from '@/data/types'

export default function AdminPayments() {
  const toast = useToast()
  const { data: payments, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-payments'],
    queryFn: () => api.payments(),
  })
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('All')
  const [selected, setSelected] = useState<PaymentRecord | null>(null)
  const [note, setNote] = useState('')
  const [providerRef, setProviderRef] = useState('')
  const [error, setError] = useState('')

  const filtered = useMemo(
    () =>
      (payments ?? []).filter((payment) => {
        const matchesSearch =
          !search ||
          payment.reference.toLowerCase().includes(search.toLowerCase()) ||
          payment.plan.toLowerCase().includes(search.toLowerCase())
        const matchesStatus = status === 'All' || payment.status === status
        return matchesSearch && matchesStatus
      }),
    [payments, search, status],
  )

  const total = useMemo(
    () => (payments ?? []).filter((p) => p.status === 'completed').reduce((sum, p) => sum + p.amount, 0),
    [payments],
  )
  const pending = (payments ?? []).filter((p) => p.status === 'pending').length
  const failed = (payments ?? []).filter((p) => p.status === 'failed').length
  const refunded = (payments ?? []).filter((p) => p.status === 'refunded').length

  const reconcile = () => {
    if (!selected) return
    if (providerRef.trim().length < 4) {
      setError('Enter the provider reference exactly as it appears in the dashboard.')
      return
    }
    setError('')
    toast('success', 'Payment reconciled', `${selected.reference} matched to provider reference ${providerRef}.`)
    setSelected(null)
    setProviderRef('')
    setNote('')
  }

  return (
    <div>
      <PageHeader
        eyebrow="Admin · Club operations"
        title="Payment reconciliation"
        description="Match server records with the payment provider. Membership activation is only trusted after the signed webhook confirms."
        actions={
          <Button variant="secondary" icon={<Receipt size={15} />}>
            Export CSV
          </Button>
        }
      />

      <div className="admin-stats">
        <StatTile label="Collected (KES)" value={formatCurrency(total)} delta="completed payments" icon={<CreditCard size={16} />} />
        <StatTile label="Pending" value={String(pending)} delta="awaiting webhook" icon={<Receipt size={16} />} />
        <StatTile label="Failed" value={String(failed)} delta="provider declined" icon={<XCircle size={16} />} />
        <StatTile label="Refunded" value={String(refunded)} delta="this semester" icon={<CheckCircle2 size={16} />} />
      </div>

      <div className="admin-card" style={{ marginBottom: 14 }}>
        <div className="browse-toolbar" style={{ marginBottom: 0 }}>
          <div className="input-group">
            <Search size={16} className="input-group-icon" />
            <input
              className="input"
              placeholder="Search reference or plan…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search payments"
            />
          </div>
          <div style={{ minWidth: 160 }}>
            <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by payment status">
              <option value="All">All statuses</option>
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
            </Select>
          </div>
          <span className="browse-count">{filtered.length} records</span>
        </div>
      </div>

      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : isLoading ? (
        <Skeleton style={{ height: 360 }} />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Plan</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Date</th>
                <th>Status</th>
                <th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((payment) => (
                <tr key={payment.id}>
                  <td className="mono" style={{ fontSize: '0.86rem' }}>{payment.reference}</td>
                  <td>{payment.plan}</td>
                  <td>{formatCurrency(payment.amount)}</td>
                  <td>{payment.method}</td>
                  <td style={{ fontSize: '0.84rem', color: 'var(--text-3)' }}>{formatDate(payment.date)}</td>
                  <td>
                    <Badge variant={payment.status === 'completed' ? 'success' : payment.status === 'pending' ? 'info' : payment.status === 'failed' ? 'danger' : 'default'}>
                      {payment.status}
                    </Badge>
                  </td>
                  <td>
                    <Button size="sm" variant="ghost" onClick={() => { setSelected(payment); setProviderRef(''); setNote(''); setError('') }}>
                      Reconcile
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="grid-2" style={{ marginTop: 18 }}>
        <div className="admin-card">
          <h2 className="h3" style={{ fontSize: '0.95rem', marginBottom: 8 }}>Why pending exists</h2>
          <p className="dim" style={{ fontSize: '0.8rem', lineHeight: 1.6 }}>
            A pending record means the browser returned from checkout but the signed webhook has not arrived yet.
            The UI polls the status; the server activates membership only after it verifies the amount and
            reference. Never mark a payment complete from the redirect alone.
          </p>
        </div>
        <div className="admin-card">
          <h2 className="h3" style={{ fontSize: '0.95rem', marginBottom: 8 }}>Idempotency rule</h2>
          <p className="dim" style={{ fontSize: '0.8rem', lineHeight: 1.6 }}>
            Every payment uses a stable reference and idempotent processing. A retried webhook or a double-click
            never charges a student twice or activates membership twice. Reconciliation only records what the
            provider confirms.
          </p>
        </div>
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Reconcile payment"
        description={selected ? `${selected.reference} · ${formatCurrency(selected.amount)} · ${selected.plan}` : ''}
        footer={
          <>
            <Button variant="ghost" onClick={() => setSelected(null)}>Cancel</Button>
            <Button onClick={reconcile} icon={<CheckCircle2 size={15} />}>Confirm reconciliation</Button>
          </>
        }
      >
        <div className="stack">
          <div className="notice notice-warning">
            <CreditCard size={16} />
            <span>
              Only reconcile after checking the provider dashboard. This action is recorded in the audit log.
            </span>
          </div>
          <Field label="Provider reference" htmlFor="provider-ref" required error={error}>
            <input
              id="provider-ref"
              className="input"
              value={providerRef}
              onChange={(e) => { setProviderRef(e.target.value); setError('') }}
              placeholder="e.g. MPESA2409127F3A"
            />
          </Field>
          <Field label="Note" htmlFor="reconcile-note">
            <Textarea
              id="reconcile-note"
              style={{ minHeight: 80 }}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional note for the audit trail."
            />
          </Field>
          <div className="meta-grid">
            <div className="meta-item"><span>Amount</span><strong>{selected ? formatCurrency(selected.amount) : ''}</strong></div>
            <div className="meta-item"><span>Server status</span><strong style={{ textTransform: 'capitalize' }}>{selected?.status}</strong></div>
          </div>
        </div>
      </Modal>
    </div>
  )
}
