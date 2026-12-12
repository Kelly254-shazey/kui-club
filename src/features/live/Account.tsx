import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { formatHttpError, http } from '@/api/http'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Field'
import { Logo } from '@/components/ui/Logo'

type Mode = 'register' | 'verify' | 'resend' | 'forgot' | 'reset'
export default function Account({ mode }: { mode: Mode }) {
  const [params] = useSearchParams()
  const departments = useQuery({
    queryKey: ['departments', 'register'],
    queryFn: () => http.get<{ data: { department_id: number; department_code: string; department_name: string }[] }>('/departments'),
    enabled: mode === 'register',
  })
  const [fields, setFields] = useState<Record<string, string>>({ token: params.get('token') ?? '' })
  const [departmentOverride, setDepartmentOverride] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState('')
  const [error, setError] = useState('')
  const change = (name: string, value: string) => setFields(old => ({ ...old, [name]: value }))
  const registrationMatch = (fields.registration_no ?? '').trim().toLowerCase().match(/^([a-z][a-z0-9]{0,29})\/[0-9]{4}\/[0-9]{2}$/)
  const category = registrationMatch ? (registrationMatch[1] === 'com' ? 'COM' : registrationMatch[1] === 'bit' ? 'BIT' : 'OTHERS') : null
  const department = departments.data?.data.find(item => item.department_code.toUpperCase() === category)
  const departmentOptions = departments.data?.data ?? []
  const selectedDepartmentId = departmentOverride || (department ? String(department.department_id) : '')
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
    const payload: Record<string, string | number> = {}
    for (const field of lists[mode]) payload[field.name] = fields[field.name] ?? ''
    // The development backend's RegisterRequest requires an explicit department_id
    // and checks that both the email and registration number start with its code.
    if (mode === 'register') payload.department_id = Number(selectedDepartmentId)
    try {
      await http.post(paths[mode], payload)
      setResult(mode === 'resend' ? 'If your account needs verification, check your email for instructions.' : mode === 'forgot' ? 'If the account exists, check your email for a reset token.' : mode === 'register' ? 'Registration submitted. Check your email for verification instructions.' : mode === 'verify' ? 'Email verified. Your account may still require approval.' : 'Password updated. You can sign in now.')
    } catch (err) { setError(formatHttpError(err, 'Request failed.')) }
    finally { setBusy(false) }
  }
  return <div><div className="brand-lockup" style={{ marginBottom: 24 }}><Logo size={38} /></div><h1 className="auth-title">{titles[mode]}</h1>
    {mode === 'register' && departments.isLoading && <p>Loading departments…</p>}
    {mode === 'register' && departments.isError && <p role="alert">Could not load departments. Registration requires a department id, so you cannot submit until the categories load. <button type="button" onClick={() => void departments.refetch()}>Retry</button></p>}
    {mode === 'register' && departments.data && departments.data.data.length === 0 && <p role="alert">Registration is unavailable until the club configures eligible departments.</p>}
    {result ? <><p role="status">{result}</p><Button to={mode === 'register' || mode === 'resend' ? '/verify-email' : mode === 'forgot' ? '/reset-password' : '/signin'}>{mode === 'forgot' ? 'Enter reset token' : 'Continue'}</Button></> : <form onSubmit={submit}>
      {lists[mode].map(field => <div key={field.name}><Field label={field.label} htmlFor={field.name} required hint={mode === 'register' && field.name === 'registration_no' ? 'Use a prefix followed by four digits and two digits, separated by slashes.' : mode === 'register' && field.name === 'email' ? 'Use your registration number without slashes, followed by @student.kibu.ac.ke.' : field.name === 'token' ? 'Enter the 64-character token from your email.' : field.name === 'password' ? 'Use at least 8 characters.' : undefined}>
        <Input id={field.name} type={field.type ?? 'text'} value={fields[field.name] ?? ''} onChange={e => change(field.name, e.target.value)} required minLength={field.name === 'password' || field.name === 'password_confirmation' ? 8 : field.name === 'token' ? 64 : undefined} maxLength={field.name === 'first_name' || field.name === 'last_name' ? 100 : field.name === 'token' ? 64 : field.name === 'email' ? 254 : field.name === 'registration_no' ? 40 : undefined} pattern={field.name === 'token' ? '[a-fA-F0-9]{64}' : undefined} autoComplete={field.name === 'password' || field.name === 'password_confirmation' ? 'new-password' : field.name === 'email' ? 'email' : undefined} />
      </Field>{mode === 'register' && field.name === 'registration_no' && category && department && <p className="hint" role="status">Category: {department.department_name}</p>}{mode === 'register' && field.name === 'registration_no' && category && departments.data && !department && <p role="alert">Your registration category is not configured. Please contact the club.</p>}</div>)}
      {mode === 'register' && <Field label="Department" htmlFor="register-department" required hint="Auto-selected from your registration number; you can change it. Your email must start with the department code followed by @student.kibu.ac.ke.">
        <Select id="register-department" required value={selectedDepartmentId} onChange={e => setDepartmentOverride(e.target.value)}>
          <option value="">Choose a department…</option>
          {departmentOptions.map(item => <option key={item.department_id} value={item.department_id}>{item.department_name} ({item.department_code})</option>)}
        </Select>
      </Field>}
      {error && <p role="alert" style={{ color: 'var(--danger)' }}>{error}</p>}
      <Button type="submit" block loading={busy} disabled={mode === 'register' && (!selectedDepartmentId || (!!departments.data && category !== null && !department))} style={{ marginTop: 16 }}>{titles[mode]}</Button>
    </form>}
    {(mode === 'verify' || mode === 'register') && <p className="auth-alt"><Link to="/resend-verification">Need a new verification token?</Link></p>}
    <p className="auth-alt"><Link to="/signin">Back to sign in</Link></p>
  </div>
}
