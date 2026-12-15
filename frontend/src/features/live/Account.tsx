import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { formatHttpError, http } from '@/api/http'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { Logo } from '@/components/ui/Logo'

type Mode = 'register' | 'verify' | 'resend' | 'forgot' | 'reset'
type Department = { department_id: number; department_code: string; department_name: string }

export default function Account({ mode }: { mode: Mode }) {
  const [params] = useSearchParams()
  const departments = useQuery({
    queryKey: ['departments', 'register'],
    queryFn: () => http.get<{ data: Department[] }>('/departments'),
    enabled: mode === 'register',
  })
  const [fields, setFields] = useState<Record<string, string>>({ token: params.get('token') ?? '' })
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState('')
  const [error, setError] = useState('')
  const change = (name: string, value: string) => setFields(old => ({ ...old, [name]: value }))
  const registrationMatch = (fields.registration_no ?? '').trim().toLowerCase().match(/^([a-z][a-z0-9]{0,29})\/[0-9]{4}\/[0-9]{2}$/)
  const category = registrationMatch ? (registrationMatch[1] === 'com' ? 'COM' : registrationMatch[1] === 'bit' ? 'BIT' : 'OTHERS') : null
  const departmentOptions = departments.data?.data ?? []
  const department = departmentOptions.find(item => item.department_code.toUpperCase() === category)
  // The department is worked out from the registration number. There is no
  // department field on this form — students should never have to guess it.
  const derivedDepartmentId = department ? String(department.department_id) : ''

  const titles: Record<Mode, string> = { register: 'Create account', verify: 'Verify email', resend: 'Resend verification', forgot: 'Forgot password', reset: 'Reset password' }
  const lists: Record<Mode, { name: string; label: string; type?: string }[]> = {
    register: [ { name: 'first_name', label: 'First name' }, { name: 'last_name', label: 'Last name' }, { name: 'registration_no', label: 'Registration number' }, { name: 'email', label: 'University email', type: 'email' }, { name: 'password', label: 'Password', type: 'password' }, { name: 'password_confirmation', label: 'Confirm password', type: 'password' } ],
    verify: [{ name: 'token', label: 'Verification token' }], resend: [{ name: 'email', label: 'Email', type: 'email' }], forgot: [{ name: 'email', label: 'Email', type: 'email' }],
    reset: [{ name: 'token', label: 'Reset token' }, { name: 'password', label: 'New password', type: 'password' }, { name: 'password_confirmation', label: 'Confirm password', type: 'password' }],
  }
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setError('')
    const paths: Record<Mode, string> = { register: '/auth/register', verify: '/auth/verify-email', resend: '/auth/resend-verification', forgot: '/auth/forgot-password', reset: '/auth/reset-password' }
    if ((mode === 'register' || mode === 'reset') && fields.password !== fields.password_confirmation) {
      setError('Passwords do not match.'); setBusy(false); return
    }
    if (mode === 'register' && !derivedDepartmentId) {
      setError('We could not match that registration number to a department. Check it and try again, or contact the club.')
      setBusy(false); return
    }
    const payload: Record<string, string | number> = {}
    for (const field of lists[mode]) payload[field.name] = fields[field.name] ?? ''
    if (mode === 'register') payload.department_id = Number(derivedDepartmentId)
    try {
      await http.post(paths[mode], payload)
      setResult(mode === 'resend' ? 'If your account needs verification, check your email for instructions.' : mode === 'forgot' ? 'If the account exists, check your email for a reset token.' : mode === 'register' ? 'You are almost there. Check your email to verify your account.' : mode === 'verify' ? 'Your email is verified. Your account may still need approval.' : 'Password updated. You can sign in now.')
    } catch (err) { setError(formatHttpError(err, 'Request failed.')) }
    finally { setBusy(false) }
  }
  return <div><div className="brand-lockup" style={{ marginBottom: 24 }}><Logo size={38} /></div><h1 className="auth-title">{titles[mode]}</h1>
    {mode === 'register' && departments.isLoading && <p>Loading…</p>}
    {mode === 'register' && departments.isError && <p role="alert">We could not load the department list. Please try again in a moment. <button type="button" onClick={() => void departments.refetch()}>Retry</button></p>}
    {mode === 'register' && departments.data && departmentOptions.length === 0 && <p role="alert">We are not taking new registrations right now. Please try again later or contact the club.</p>}
    {result ? <><p role="status">{result}</p><Button to={mode === 'register' || mode === 'resend' ? '/verify-email' : mode === 'forgot' ? '/reset-password' : '/signin'}>{mode === 'forgot' ? 'Enter reset token' : 'Continue'}</Button></> : <form onSubmit={submit}>
      {lists[mode].map(field => <div key={field.name}><Field label={field.label} htmlFor={field.name} required hint={mode === 'register' && field.name === 'registration_no' ? 'Use your registration number, for example COM/1234/25. We will work out your department from it.' : mode === 'register' && field.name === 'email' ? 'Use the university email that matches your registration number.' : field.name === 'token' ? 'Enter the 64-character token from your email.' : field.name === 'password' ? 'Use at least 8 characters.' : undefined}>
        <Input id={field.name} type={field.type ?? 'text'} value={fields[field.name] ?? ''} onChange={e => change(field.name, e.target.value)} required minLength={field.name === 'password' || field.name === 'password_confirmation' ? 8 : field.name === 'token' ? 64 : undefined} maxLength={field.name === 'first_name' || field.name === 'last_name' ? 100 : field.name === 'token' ? 64 : field.name === 'email' ? 254 : field.name === 'registration_no' ? 40 : undefined} pattern={field.name === 'token' ? '[a-fA-F0-9]{64}' : undefined} autoComplete={field.name === 'password' || field.name === 'password_confirmation' ? 'new-password' : field.name === 'email' ? 'email' : undefined} />
      </Field>{mode === 'register' && field.name === 'registration_no' && category && departments.data && !department && <p role="alert">We do not have a department for that registration number. Please contact the club.</p>}</div>)}
      {error && <p role="alert" style={{ color: 'var(--danger)' }}>{error}</p>}
      <Button type="submit" block loading={busy} disabled={mode === 'register' && (departments.isError || (!!departments.data && (departmentOptions.length === 0 || (category !== null && !department))))} style={{ marginTop: 16 }}>{titles[mode]}</Button>
    </form>}
    {(mode === 'verify' || mode === 'register') && <p className="auth-alt"><Link to="/resend-verification">Need a new verification token?</Link></p>}
    <p className="auth-alt"><Link to="/signin">Back to sign in</Link></p>
  </div>
}
