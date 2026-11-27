import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { Logo } from '@/components/ui/Logo'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Enter the email you signed up with.')
      return
    }
    setError('')
    setLoading(true)
    window.setTimeout(() => {
      setLoading(false)
      setSent(true)
    }, 700)
  }

  return (
    <div>
      <div className="brand-lockup" style={{ marginBottom: 24 }}>
        <Logo size={38} />
      </div>

      {sent ? (
        <div className="state" style={{ minHeight: 0, padding: '10px 0' }}>
          <div className="state-icon" style={{ background: 'color-mix(in srgb, var(--accent-500) 10%, transparent)', borderColor: 'color-mix(in srgb, var(--accent-500) 28%, transparent)', color: 'var(--accent-400)' }}>
            <CheckCircle2 size={26} />
          </div>
          <h1 className="auth-title" style={{ textAlign: 'center' }}>Reset link sent</h1>
          <p className="state-msg">
            If an account exists for <strong>{email}</strong>, a password reset link is on its way. Check your spam
            folder if it does not arrive in a few minutes.
          </p>
          <Button block size="lg" to="/signin" style={{ marginTop: 10 }}>
            Back to sign in
          </Button>
        </div>
      ) : (
        <>
          <h1 className="auth-title">Forgot your password?</h1>
          <p className="auth-sub">Enter your university email and we will send you a secure reset link.</p>

          <form onSubmit={submit} noValidate>
            <Field label="University email" htmlFor="fp-email" error={error}>
              <div className="input-group">
                <Mail size={16} className="input-group-icon" />
                <Input
                  id="fp-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError('') }}
                  placeholder="you@kibabii.ac.ke"
                  aria-invalid={Boolean(error)}
                />
              </div>
            </Field>
            <Button type="submit" block size="lg" loading={loading} style={{ marginTop: 16 }}>
              Send reset link
            </Button>
          </form>

          <p className="auth-alt">
            <Link to="/signin" className="inline-flex" style={{ gap: 4 }}>
              <ArrowLeft size={13} /> Back to sign in
            </Link>
          </p>
        </>
      )}
    </div>
  )
}
