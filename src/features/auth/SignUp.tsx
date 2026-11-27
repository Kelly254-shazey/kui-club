import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Eye, EyeOff, Info, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Field'
import { Stepper } from '@/components/ui/Stepper'
import { useToast } from '@/components/ui/Toast'
import { Logo } from '@/components/ui/Logo'

const DEPARTMENTS = [
  'Computer Science',
  'Information Technology',
  'Software Engineering',
  'Data Science',
  'Cyber Security',
  'Mathematics & Computing',
  'Business Management',
  'Education',
  'Other',
]

const ELIGIBLE = ['Computer Science', 'Information Technology', 'Software Engineering', 'Data Science', 'Cyber Security', 'Mathematics & Computing']
const YEARS = ['Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5']

export default function SignUp() {
  const navigate = useNavigate()
  const toast = useToast()
  const [step, setStep] = useState(0)
  const [show, setShow] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirm: '',
    regNo: '',
    department: '',
    year: '',
    consent: false,
  })

  const set = (key: keyof typeof form, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }

  const passwordChecks = [
    { label: 'At least 8 characters', ok: form.password.length >= 8 },
    { label: 'One uppercase letter', ok: /[A-Z]/.test(form.password) },
    { label: 'One number', ok: /\d/.test(form.password) },
    { label: 'One special character', ok: /[^A-Za-z0-9]/.test(form.password) },
  ]
  const strength = passwordChecks.filter((c) => c.ok).length
  const strengthLabel = ['Weak', 'Weak', 'Fair', 'Good', 'Strong'][strength]

  const next = () => {
    const nextErrors: Record<string, string> = {}
    if (form.name.trim().length < 3) nextErrors.name = 'Enter your full name.'
    if (!/^[^\s@]+@kibabii\.ac\.ke$/i.test(form.email)) {
      nextErrors.email = 'Use your Kibabii University email (name@kibabii.ac.ke).'
    }
    if (form.password.length < 8) nextErrors.password = 'Password must be at least 8 characters.'
    if (form.confirm !== form.password) nextErrors.confirm = 'Passwords do not match.'
    if (!form.consent) nextErrors.consent = 'You must accept the club guidelines to continue.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      toast('error', 'Check the highlighted fields', 'A few details need attention.')
      return
    }
    setStep(1)
  }

  const submit = async () => {
    const nextErrors: Record<string, string> = {}
    if (!/^[A-Z]{3}\/[A-Z]{2}\/\d{4}\/\d{3,4}$/i.test(form.regNo.trim())) {
      nextErrors.regNo = 'Use the format KIB/CS/2023/0142.'
    }
    if (!form.department) nextErrors.department = 'Choose your department.'
    if (!form.year) nextErrors.year = 'Choose your year of study.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const eligible = ELIGIBLE.includes(form.department)
    toast(
      eligible ? 'success' : 'info',
      eligible ? 'Account created' : 'Application received',
      eligible
        ? 'We sent a verification link to your university email.'
        : 'Your department needs club approval. We will review and email you.',
    )
    await new Promise((r) => setTimeout(r, 500))
    navigate('/verify-email', {
      state: { email: form.email, pendingApproval: !eligible, department: form.department },
    })
  }

  return (
    <div>
      <div className="brand-lockup" style={{ marginBottom: 24 }}>
        <Logo size={38} />
      </div>
      <h1 className="auth-title">Create your account</h1>
      <p className="auth-sub">
        Join Kibabii University’s computing community. It takes less than two minutes.
      </p>

      <Stepper
        current={step}
        steps={[
          { id: 'identity', label: 'Identity' },
          { id: 'eligibility', label: 'Eligibility' },
          { id: 'verify', label: 'Verify' },
        ]}
      />

      <div style={{ marginTop: 26 }}>
        {step === 0 && (
          <div className="stack">
            <Field label="Full name" htmlFor="su-name" required error={errors.name}>
              <Input
                id="su-name"
                autoComplete="name"
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                placeholder="e.g. Brian Kiprop"
                aria-invalid={Boolean(errors.name)}
              />
            </Field>
            <Field
              label="University email"
              htmlFor="su-email"
              required
              error={errors.email}
              hint="We verify that this is a Kibabii University address."
            >
              <Input
                id="su-email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
                placeholder="you@kibabii.ac.ke"
                aria-invalid={Boolean(errors.email)}
              />
            </Field>

            <Field label="Password" htmlFor="su-password" required error={errors.password}>
              <div className="input-group">
                <Input
                  id="su-password"
                  type={show ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(e) => set('password', e.target.value)}
                  placeholder="At least 8 characters"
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
              {form.password && (
                <div style={{ marginTop: 6 }}>
                  <div className="progress" style={{ height: 5 }}>
                    <span
                      style={{
                        width: `${(strength / 4) * 100}%`,
                        background: strength <= 2 ? 'var(--danger)' : strength === 3 ? 'var(--warning)' : 'var(--success)',
                      }}
                    />
                  </div>
                  <div className="row" style={{ gap: 8, marginTop: 6 }}>
                    {passwordChecks.map((check) => (
                      <span key={check.label} className="inline-flex dim" style={{ fontSize: '0.78rem', gap: 3 }}>
                        {check.ok ? <Check size={10} style={{ color: 'var(--success)' }} /> : <XCircle size={10} />}
                        {check.label}
                      </span>
                    ))}
                  </div>
                  <span className="hint">{strengthLabel} password</span>
                </div>
              )}
            </Field>

            <Field label="Confirm password" htmlFor="su-confirm" required error={errors.confirm}>
              <Input
                id="su-confirm"
                type={show ? 'text' : 'password'}
                autoComplete="new-password"
                value={form.confirm}
                onChange={(e) => set('confirm', e.target.value)}
                aria-invalid={Boolean(errors.confirm)}
              />
            </Field>

            <div>
              <label className="checkbox-row">
                <input type="checkbox" checked={form.consent} onChange={(e) => set('consent', e.target.checked)} />
                <span>
                  I agree to the <a href="#guidelines" style={{ color: 'var(--accent-300)' }}>club guidelines</a> and the{' '}
                  <a href="#privacy" style={{ color: 'var(--accent-300)' }}>privacy notice</a>. I understand that my
                  department may need club approval.
                </span>
              </label>
              {errors.consent && <span className="error-text" style={{ marginTop: 6 }}>{errors.consent}</span>}
            </div>

            <Button block size="lg" onClick={next} iconRight={<ArrowRight size={16} />}>
              Continue
            </Button>
            <p className="auth-alt">
              Already have an account? <Link to="/signin">Sign in</Link>
            </p>
          </div>
        )}

        {step === 1 && (
          <div className="stack">
            <div className="notice notice-info">
              <Info size={16} />
              <span>
                The club is for Computing and Informatics students. Students from other departments can join with
                club approval.
              </span>
            </div>

            <Field
              label="Registration number"
              htmlFor="su-reg"
              required
              error={errors.regNo}
              hint="As it appears on your student portal."
            >
              <Input
                id="su-reg"
                value={form.regNo}
                onChange={(e) => set('regNo', e.target.value)}
                placeholder="KIB/CS/2023/0142"
                aria-invalid={Boolean(errors.regNo)}
              />
            </Field>

            <Field label="Department" htmlFor="su-dept" required error={errors.department}>
              <Select
                id="su-dept"
                value={form.department}
                onChange={(e) => set('department', e.target.value)}
                aria-invalid={Boolean(errors.department)}
              >
                <option value="">Choose department…</option>
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </Select>
            </Field>

            {form.department && (
              <div className={`notice ${ELIGIBLE.includes(form.department) ? 'notice-success' : 'notice-warning'}`}>
                {ELIGIBLE.includes(form.department) ? <CheckCircle2 size={17} /> : <Info size={17} />}
                <span>
                  {ELIGIBLE.includes(form.department)
                    ? 'Eligible for automatic membership after email verification.'
                    : 'This department requires club approval. Your application will be reviewed and you will get a decision by email.'}
                </span>
              </div>
            )}

            <Field label="Year of study" htmlFor="su-year" required error={errors.year}>
              <Select id="su-year" value={form.year} onChange={(e) => set('year', e.target.value)}>
                <option value="">Choose year…</option>
                {YEARS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </Select>
            </Field>

            <div className="row" style={{ justifyContent: 'space-between' }}>
              <Button variant="ghost" icon={<ArrowLeft size={15} />} onClick={() => setStep(0)}>
                Back
              </Button>
              <Button onClick={submit} iconRight={<ArrowRight size={16} />}>
                Create account
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
