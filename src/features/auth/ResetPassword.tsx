import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Check, CheckCircle2, Eye, EyeOff, KeyRound, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { Logo } from '@/components/ui/Logo'

export default function ResetPassword() {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)

  const checks = [
    { label: 'At least 8 characters', ok: password.length >= 8 },
    { label: 'One uppercase letter', ok: /[A-Z]/.test(password) },
    { label: 'One number', ok: /\d/.test(password) },
    { label: 'One special character', ok: /[^A-Za-z0-9]/.test(password) },
  ]

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const next: Record<string, string> = {}
    if (!checks.every((c) => c.ok)) next.password = 'Choose a stronger password.'
    if (confirm !== password) next.confirm = 'Passwords do not match.'
    setErrors(next)
    if (Object.keys(next).length > 0) return
    setLoading(true)
    window.setTimeout(() => {
      setLoading(false)
      setDone(true)
    }, 700)
  }

  return (
    <div>
      <div className="brand-lockup" style={{ marginBottom: 24 }}>
        <Logo size={38} />
      </div>

      {done ? (
        <div className="state" style={{ minHeight: 0, padding: '10px 0' }}>
          <div className="state-icon" style={{ background: 'color-mix(in srgb, var(--accent-500) 10%, transparent)', borderColor: 'color-mix(in srgb, var(--accent-500) 28%, transparent)', color: 'var(--accent-400)' }}>
            <CheckCircle2 size={26} />
          </div>
          <h1 className="auth-title" style={{ textAlign: 'center' }}>Password updated</h1>
          <p className="state-msg">Your password has been changed. You can now sign in with your new password.</p>
          <Button block size="lg" to="/signin" style={{ marginTop: 10 }}>
            Sign in
          </Button>
        </div>
      ) : (
        <>
          <h1 className="auth-title">Set a new password</h1>
          <p className="auth-sub">Choose something strong and unique. Do not reuse your student portal password.</p>

          <form onSubmit={submit} noValidate>
            <Field label="New password" htmlFor="rp-password" required error={errors.password}>
              <div className="input-group">
                <KeyRound size={16} className="input-group-icon" />
                <Input
                  id="rp-password"
                  type={show ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setErrors((p) => ({ ...p, password: '' })) }}
                  aria-invalid={Boolean(errors.password)}
                  style={{ paddingRight: 46 }}
                />
                <button
                  type="button"
                  onClick={() => setShow((v) => !v)}
                  aria-label={show ? 'Hide password' : 'Show password'}
                  style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)', padding: 4 }}
                >
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <div className="stack" style={{ gap: 3, marginTop: 6 }}>
                {checks.map((check) => (
                  <span key={check.label} className="inline-flex dim" style={{ fontSize: '0.8rem', gap: 4 }}>
                    {check.ok ? <Check size={10} style={{ color: 'var(--success)' }} /> : <XCircle size={10} />}
                    {check.label}
                  </span>
                ))}
              </div>
            </Field>

            <Field label="Confirm new password" htmlFor="rp-confirm" required error={errors.confirm} className="mt-14">
              <Input
                id="rp-confirm"
                type={show ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => { setConfirm(e.target.value); setErrors((p) => ({ ...p, confirm: '' })) }}
                aria-invalid={Boolean(errors.confirm)}
              />
            </Field>

            <Button type="submit" block size="lg" loading={loading} style={{ marginTop: 18 }}>
              Update password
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
