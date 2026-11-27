import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  BadgeCheck,
  Check,
  CheckCircle2,
  CreditCard,
  Info,
  Loader2,
  Lock,
  Receipt,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { api } from '@/api'
import { useAuth } from '@/auth/AuthContext'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { Field, Input } from '@/components/ui/Field'
import { Tabs } from '@/components/ui/Tabs'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { useToast } from '@/components/ui/Toast'
import { formatCurrency, formatDate } from '@/lib/format'
import type { PaymentRecord, Plan } from '@/data/types'

const STATE_COPY: Record<string, { title: string; text: string }> = {
  active: {
    title: 'Membership active',
    text: 'Premium access is on. Enjoy the lecture packs, recordings and priority registration.',
  },
  expiring: {
    title: 'Membership expiring soon',
    text: 'Renew before the end date to avoid losing access to premium content.',
  },
  expired: {
    title: 'Membership expired',
    text: 'Your premium access has ended. Renew to unlock everything again.',
  },
  payment_pending: {
    title: 'Payment pending',
    text: 'We are waiting for the payment provider to confirm. Your access unlocks automatically once verified.',
  },
  none: {
    title: 'Free account',
    text: 'You have access to public resources and events. Upgrade to unlock the full library and mentorship.',
  },
}

export default function MembershipPage() {
  const { user, isMember } = useAuth()
  const toast = useToast()
  const { data: plans, isLoading, isError, refetch } = useQuery({
    queryKey: ['plans'],
    queryFn: () => api.plans(),
  })
  const { data: payments } = useQuery({ queryKey: ['payments'], queryFn: () => api.payments() })

  const [selected, setSelected] = useState<Plan | null>(null)
  const [method, setMethod] = useState<'mpesa' | 'card'>('mpesa')
  const [phone, setPhone] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!confirming) return
    // Simulated polling of the server-side membership status.
    const timer = window.setTimeout(() => {
      setConfirming(false)
      setConfirmed(true)
    }, 2600)
    return () => window.clearTimeout(timer)
  }, [confirming])

  const state = user?.membership ?? 'none'
  const copy = STATE_COPY[state] ?? STATE_COPY.none

  const pay = () => {
    if (!selected) return
    if (method === 'mpesa' && !/^(\+?254|0)[17]\d{8}$/.test(phone.replace(/\s/g, ''))) {
      setError('Enter a valid Safaricom number, e.g. 0712 345 678.')
      return
    }
    setError('')
    setConfirming(true)
  }

  const reset = () => {
    setSelected(null)
    setConfirming(false)
    setConfirmed(false)
    setPhone('')
    setError('')
    toast('success', 'Payment confirmed', 'Your membership is now active. Premium content is unlocked.')
  }

  return (
    <div className="container page">
      <div className="page-head">
        <div className="page-head-main">
          <span className="eyebrow">Club operations</span>
          <h1 className="h1">Membership &amp; payments</h1>
          <p className="lead">
            Premium membership funds the club and unlocks lecture packs, recordings, mentorship and priority
            registration. Activation happens only after the payment provider verifies.
          </p>
        </div>
        <div className="page-head-actions">
          <Badge variant={isMember ? 'mint' : 'outline'} dot>
            {state.replace('_', ' ')}
          </Badge>
        </div>
      </div>

      <div className="card card-pad-lg" style={{ borderColor: isMember ? 'color-mix(in srgb, var(--accent-500) 30%, transparent)' : 'var(--line)' }}>
        <div className="inline-flex" style={{ justifyContent: 'space-between', width: '100%', flexWrap: 'wrap', gap: 16 }}>
          <div className="inline-flex" style={{ alignItems: 'flex-start', gap: 14 }}>
            <span className="feature-icon" style={{ width: 48, height: 48, marginBottom: 0, borderRadius: 14 }}>
              <Sparkles size={22} />
            </span>
            <div>
              <h2 className="h3">{copy.title}</h2>
              <p className="muted" style={{ fontSize: '0.83rem', marginTop: 3, maxWidth: 520 }}>{copy.text}</p>
              {user?.membershipStart && user?.membershipEnd && (
                <p className="dim" style={{ fontSize: '0.84rem', marginTop: 6 }}>
                  Current period: {formatDate(user.membershipStart)} → {formatDate(user.membershipEnd)}
                </p>
              )}
            </div>
          </div>
          <div className="row">
            <Badge variant="outline">
              <ShieldCheck size={11} /> {isMember ? 'Premium active' : 'Explorer plan'}
            </Badge>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => document.getElementById('payment-history')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            >
              History
            </Button>
          </div>
        </div>
      </div>

      <div className="section-head" style={{ marginTop: 34 }}>
        <div>
          <span className="eyebrow">Plans</span>
          <h2 className="h2">Choose how far you want to go.</h2>
          <p className="muted">Prices in Kenya Shillings. Semester and annual plans unlock the same premium entitlements.</p>
        </div>
      </div>

      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : isLoading ? (
        <div className="plan-grid">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} style={{ height: 360 }} />
          ))}
        </div>
      ) : (
        <div className="plan-grid">
          {plans?.map((plan) => (
            <article key={plan.id} className="plan-card" data-recommended={plan.recommended}>
              {plan.recommended && <span className="plan-flag">Most popular</span>}
              <h3 className="plan-name">{plan.name}</h3>
              <p className="plan-desc">{plan.description}</p>
              <div className="plan-price">
                <strong>{plan.price === 0 ? 'Free' : formatCurrency(plan.price)}</strong>
                <span>{plan.period}</span>
              </div>
              <ul className="plan-features">
                {plan.features.map((feature) => (
                  <li key={feature} className="plan-feature">
                    <Check size={14} /> <span>{feature}</span>
                  </li>
                ))}
              </ul>
              <Button
                block
                variant={plan.recommended ? 'primary' : plan.price === 0 ? 'secondary' : 'outline'}
                onClick={() => {
                  if (plan.price === 0) {
                    toast('info', 'You are on the free plan', 'Upgrade whenever you are ready.')
                    return
                  }
                  setSelected(plan)
                  setConfirmed(false)
                }}
              >
                {plan.price === 0 ? 'Current free plan' : `Choose ${plan.name}`}
              </Button>
            </article>
          ))}
        </div>
      )}

      <div className="grid-2" style={{ marginTop: 34 }}>
        <div className="card card-pad-lg">
          <h2 className="h3" style={{ marginBottom: 10 }}>What membership unlocks</h2>
          <div className="check-list">
            {[
              'Premium lecture packs and recorded coding nights',
              'Priority registration for summits and the hackathon',
              'Unlimited coding group membership',
              'Mentor matching with alumni and industry volunteers',
              'Member badge and certificate of participation',
            ].map((item) => (
              <div className="check-item" key={item}>
                <span className="check-icon"><Lock size={10} /></span>
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card card-pad-lg">
          <h2 className="h3" style={{ marginBottom: 10 }}>How payment works</h2>
          <div className="stack" style={{ gap: 14 }}>
            {[
              ['You choose a plan', 'The server creates a stable payment reference.'],
              ['You pay with M-Pesa or card', 'The provider calls a signed webhook.'],
              ['We verify the amount and reference', 'The server processes it idempotently.'],
              ['Only then is membership activated', 'The return page polls the status — never trusts the redirect.'],
            ].map(([title, text], index) => (
              <div key={title} className="inline-flex" style={{ alignItems: 'flex-start', gap: 10 }}>
                <span className="step-dot" data-active={index === 3} style={{ width: 24, height: 24, fontSize: '0.8rem' }}>{index + 1}</span>
                <div>
                  <strong style={{ fontSize: '0.82rem' }}>{title}</strong>
                  <p className="dim" style={{ fontSize: '0.86rem' }}>{text}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="notice notice-info" style={{ marginTop: 14 }}>
            <Info size={16} />
            <span>
              Double-click protection and a stable reference mean a retry never charges you twice. Never share your
              M-Pesa PIN with anyone.
            </span>
          </div>
        </div>
      </div>

      <div className="section-head" id="payment-history" style={{ marginTop: 34, scrollMarginTop: 90 }}>
        <div>
          <span className="eyebrow">Payments</span>
          <h2 className="h2">Payment history</h2>
          <p className="muted">Server records reconciled with the provider. Pending means the webhook has not confirmed yet.</p>
        </div>
      </div>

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
            </tr>
          </thead>
          <tbody>
            {(payments ?? []).map((payment: PaymentRecord) => (
              <tr key={payment.id}>
                <td className="mono" style={{ fontSize: '0.86rem' }}>{payment.reference}</td>
                <td>{payment.plan}</td>
                <td>{formatCurrency(payment.amount)}</td>
                <td>{payment.method}</td>
                <td>{formatDate(payment.date)}</td>
                <td>
                  <Badge variant={payment.status === 'completed' ? 'success' : payment.status === 'pending' ? 'info' : payment.status === 'failed' ? 'danger' : 'default'}>
                    {payment.status}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => {
          setSelected(null)
          setConfirming(false)
          setConfirmed(false)
          setError('')
        }}
        title={confirmed ? 'Payment confirmed' : confirming ? 'Confirming your payment' : 'Start checkout'}
        description={
          confirmed
            ? 'The server verified the payment and activated your membership.'
            : confirming
              ? 'Polling the server for the verified status. Do not close this page.'
              : selected
                ? `${selected.name} · ${formatCurrency(selected.price)} ${selected.period}`
                : ''
        }
        footer={
          confirmed ? (
            <Button onClick={reset} icon={<CheckCircle2 size={15} />}>
              Done
            </Button>
          ) : confirming ? null : (
            <>
              <Button variant="ghost" onClick={() => setSelected(null)}>Cancel</Button>
              <Button onClick={pay} icon={<CreditCard size={15} />}>
                Continue to payment · {selected ? formatCurrency(selected.price) : ''}
              </Button>
            </>
          )
        }
      >
        {confirming ? (
          <div className="state" style={{ minHeight: 220 }}>
            <Loader2 size={30} className="spin" />
            <div className="state-title">Awaiting confirmation…</div>
            <p className="state-msg">
              Checking the server every few seconds. Most payments confirm in under a minute. You can leave this
              page — we will email you when it completes.
            </p>
            <Badge variant="info" dot>Payment pending</Badge>
          </div>
        ) : confirmed ? (
          <div className="state" style={{ minHeight: 200 }}>
            <div className="state-icon" style={{ color: 'var(--accent-400)' }}>
              <BadgeCheck size={28} />
            </div>
            <div className="state-title">Membership active</div>
            <p className="state-msg">Premium content is unlocked. Your access is active until the end of the period.</p>
          </div>
        ) : (
          <div className="stack">
            <div className="notice notice-success">
              <ShieldCheck size={16} />
              <span>Checkout is created by the server. Your payment details never touch this app.</span>
            </div>
            <div className="notice notice-warning">
              <Info size={15} />
              <span>
                <strong>Demo mode.</strong> No payment provider is connected yet, so the confirmation below is
                simulated. Real activation requires the signed webhook described under &ldquo;How payment works&rdquo;.
              </span>
            </div>

            <Tabs
              value={method}
              onChange={(value) => setMethod(value as 'mpesa' | 'card')}
              items={[
                { id: 'mpesa', label: 'M-Pesa' },
                { id: 'card', label: 'Card' },
              ]}
            />

            {method === 'mpesa' ? (
              <Field label="M-Pesa phone number" htmlFor="pay-phone" error={error} hint="We send an STK push to this number.">
                <Input
                  id="pay-phone"
                  value={phone}
                  onChange={(e) => { setPhone(e.target.value); setError('') }}
                  placeholder="0712 345 678"
                  inputMode="tel"
                  autoComplete="tel"
                />
              </Field>
            ) : (
              <div className="notice notice-info">
                <ShieldCheck size={16} />
                <span>
                  Card payments open on the provider&rsquo;s hosted checkout page. This app never collects or stores
                  card numbers, expiry dates or CVC.
                </span>
              </div>
            )}

            <div className="inline-flex" style={{ justifyContent: 'space-between', padding: '12px 14px', background: 'var(--panel)', borderRadius: 10 }}>
              <span className="dim" style={{ fontSize: '0.78rem' }}>Total due</span>
              <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>
                {selected ? formatCurrency(selected.price) : ''}
              </strong>
            </div>
          </div>
        )}
      </Modal>

      <p className="hint" style={{ textAlign: 'center', marginTop: 20 }}>
        <Receipt size={11} style={{ display: 'inline', marginRight: 4 }} />
        Payment provider integration is pending backend contract. Activation is always server-verified.
      </p>
    </div>
  )
}
