import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { useAuth } from '@/auth/AuthContext'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { useToast } from '@/components/ui/Toast'
import { Logo } from '@/components/ui/Logo'

export default function SignIn() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const toast = useToast()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)

  const from = (location.state as { from?: string } | null)?.from

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    const next: Record<string, string> = {}
    const identity = email.trim()
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identity)
    const isRegistrationNo = /^[a-z][a-z0-9]{0,29}\/[0-9]{4}\/[0-9]{2}$/i.test(identity)
    if (!identity) next.email = 'Enter your university email or registration number.'
    else if (!isEmail && !isRegistrationNo) next.email = 'Enter a valid email address or registration number.'
    if (!password) next.password = 'Enter your password.'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setLoading(true)
    const result = await signIn(email.trim(), password)
    setLoading(false)
    if (result.ok) {
      toast('success', 'Signed in', 'Your account is ready.')
      navigate(from ?? result.home, { replace: true })
    } else {
      setErrors((prev) => ({ ...prev, password: result.message ?? 'Sign in failed.' }))
    }
  }

  return (
    <div>
      <div className="brand-lockup" style={{ marginBottom: 26 }}>
        <Logo size={38} />
      </div>
      <h1 className="auth-title">Sign in</h1>
      <p className="auth-sub">Sign in to continue to your dashboard, resources and groups.</p>

      <form onSubmit={submit} noValidate>
        <Field label="Email or registration number" htmlFor="signin-email" error={errors.email} hint="Use your university email or your registration number — whichever you remember.">
          <div className="input-group">
            <Mail size={16} className="input-group-icon" />
            <Input
              id="signin-email"
              type="text"
              autoComplete="username"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setErrors((p) => ({ ...p, email: '' })) }}
              placeholder="University email or registration number"
              aria-invalid={Boolean(errors.email)}
            />
          </div>
        </Field>

        <Field
          label="Password"
          htmlFor="signin-password"
          error={errors.password}
          className="mt-14"
        >
          <div className="input-group">
            <Lock size={16} className="input-group-icon" />
            <Input
              id="signin-password"
              type={show ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setErrors((p) => ({ ...p, password: '' })) }}
              placeholder="Your password"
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
        </Field>

        <div className="inline-flex" style={{ justifyContent: 'space-between', width: '100%', marginTop: 12 }}>
          <Link to="/forgot-password" style={{ fontSize: '0.88rem', color: 'var(--accent-300)' }}>
            Forgot password?
          </Link>
        </div>

        <Button type="submit" block size="lg" loading={loading} iconRight={<ArrowRight size={16} />} style={{ marginTop: 18 }}>
          Sign in
        </Button>
      </form>

      <p className="auth-alt">
        New to KUI? <Link to="/signup">Create an account</Link>
      </p>


    </div>
  )
}
