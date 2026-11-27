import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Clock, Mail, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Logo } from '@/components/ui/Logo'

export default function VerifyEmail() {
  const location = useLocation()
  const state = location.state as { email?: string; pendingApproval?: boolean } | null
  const email = state?.email ?? 'you@kibabii.ac.ke'
  const pending = state?.pendingApproval ?? false
  const [seconds, setSeconds] = useState(30)
  const [resent, setResent] = useState(false)

  useEffect(() => {
    if (seconds <= 0) return
    const timer = window.setTimeout(() => setSeconds((s) => s - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [seconds])

  const resend = () => {
    setResent(true)
    setSeconds(30)
  }

  return (
    <div>
      <div className="brand-lockup" style={{ marginBottom: 24 }}>
        <Logo size={38} />
      </div>

      <div className="state" style={{ padding: '10px 0 6px', minHeight: 0 }}>
        <div className="state-icon" style={{ background: 'color-mix(in srgb, var(--accent-500) 10%, transparent)', borderColor: 'color-mix(in srgb, var(--accent-500) 28%, transparent)', color: 'var(--accent-400)' }}>
          <Mail size={26} />
        </div>
        <h1 className="auth-title" style={{ textAlign: 'center' }}>
          {pending ? 'Application received' : 'Check your inbox'}
        </h1>
        <p className="state-msg">
          {pending
            ? `We sent a confirmation to ${email}. Your department needs club approval, so we will review your application and email you the decision.`
            : `We sent a verification link to ${email}. Open it to activate your account. The link expires in 24 hours.`}
        </p>

        {resent && (
          <div className="notice notice-success" style={{ width: '100%', marginTop: 8 }}>
            <CheckCircle2 size={16} />
            <span>A new verification link was sent to {email}.</span>
          </div>
        )}

        <div className="stack" style={{ width: '100%', marginTop: 8 }}>
          <Button block size="lg" onClick={() => (window.location.href = '/signin')}>
            I have verified my email
          </Button>
          <Button
            block
            variant="secondary"
            onClick={resend}
            disabled={seconds > 0}
            icon={seconds > 0 ? <Clock size={15} /> : <RefreshCw size={15} />}
          >
            {seconds > 0 ? `Resend link in ${seconds}s` : 'Resend verification link'}
          </Button>
        </div>

        {pending && (
          <div className="notice notice-warning" style={{ width: '100%' }}>
            <Clock size={15} />
            <span>
              Approval usually takes 1–2 working days. You can still browse public resources while you wait.{' '}
              <Link to="/pending-approval" style={{ color: 'var(--accent-300)' }}>Read what happens next</Link>
            </span>
          </div>
        )}

        <p className="hint" style={{ marginTop: 6 }}>
          Wrong email?{' '}
          <Link to="/signup" className="inline-flex" style={{ color: 'var(--accent-300)' }}>
            <ArrowLeft size={12} /> Start again
          </Link>
        </p>
      </div>
    </div>
  )
}
