import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ApiError } from './api/client';
import { authApi, type Department } from './api/endpoints';
import { useAuth } from './context/AuthContext';
import BrandLogo from './components/BrandLogo';

type AuthMode = 'login' | 'register' | 'forgot' | 'reset' | 'verify' | 'sent' | 'registered';

export default function Auth({
  onAuthenticated,
  initialMode = 'login',
  initialSuccess = '',
  pendingEventRegistration = false,
}: {
  onAuthenticated: (name: string) => void;
  initialMode?: AuthMode;
  initialSuccess?: string;
  pendingEventRegistration?: boolean;
}) {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [departments, setDepartments] = useState<Department[]>([]);
  const [departmentsLoading, setDepartmentsLoading] = useState(false);
  const [departmentsError, setDepartmentsError] = useState('');
  const [departmentReload, setDepartmentReload] = useState(0);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [success, setSuccess] = useState(initialSuccess);
  const [submitting, setSubmitting] = useState(false);
  const [token, setToken] = useState('');

  useEffect(() => {
    if (mode === 'reset' || mode === 'verify') {
      setToken(new URLSearchParams(window.location.search).get('token') || '');
    }
  }, [mode]);

  useEffect(() => {
    if (mode !== 'register') return;
    let active = true;
    setDepartmentsLoading(true);
    setDepartmentsError('');
    void authApi.departments()
      .then((items) => {
        if (active) setDepartments(items);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setDepartments([]);
        setDepartmentsError(caught instanceof ApiError ? caught.message : 'Unable to load departments.');
      })
      .finally(() => {
        if (active) setDepartmentsLoading(false);
      });
    return () => { active = false; };
  }, [mode, departmentReload]);

  function clearFeedback() {
    setError('');
    setSuccess('');
    setFieldErrors({});
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    clearFeedback();
    const normalizedEmail = email.trim().toLowerCase();

    if (mode === 'verify' || mode === 'reset') {
      if (!token) {
        setError(`This ${mode === 'verify' ? 'verification' : 'password reset'} link is missing its token.`);
        return;
      }
      if (mode === 'reset' && password !== confirm) {
        setError('Passwords do not match.');
        return;
      }
      setSubmitting(true);
      try {
        if (mode === 'verify') {
          await authApi.verifyEmail(token);
          setSuccess('Your university email has been verified. You can now sign in.');
        } else {
          await authApi.confirmPasswordReset(token, password, confirm);
          navigate('/login', { replace: true, state: { passwordResetComplete: true } });
        }
      } catch (caught) {
        setError(caught instanceof ApiError ? caught.message : 'The request could not be completed.');
        if (caught instanceof ApiError) setFieldErrors(caught.errors);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'register') {
      if (!registrationNumber.trim() || !firstName.trim() || !lastName.trim() || !normalizedEmail || !departmentId || !password || !confirm) {
        setError('Please fill in all required fields.');
        return;
      }
      if (!/^\d+$/.test(departmentId)) {
        setError('Department ID must be a number.');
        return;
      }
      if (password !== confirm) {
        setError('Passwords do not match.');
        return;
      }
    } else if (mode === 'login' ? !registrationNumber.trim() || !password : !normalizedEmail) {
      setError('Please fill in all required fields.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(registrationNumber.trim().toLowerCase(), password);
        onAuthenticated(registrationNumber.trim());
      } else if (mode === 'register') {
        await register({
          registration_no: registrationNumber.trim(),
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          email: normalizedEmail,
          password,
          password_confirmation: confirm,
          department_id: Number(departmentId),
        });
        setPassword('');
        setConfirm('');
        setMode('registered');
        setSuccess('Registration submitted. Check your university email for the verification link before signing in.');
      } else if (mode === 'forgot') {
        await authApi.requestPasswordReset(normalizedEmail);
        setMode('sent');
        setSuccess('If the address is registered, password reset instructions have been sent to your university email.');
      }
    } catch (caught) {
      if (caught instanceof ApiError) {
        setError(caught.message);
        setFieldErrors(caught.errors);
      } else {
        setError('The request could not be completed.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function resendVerification() {
    const normalizedEmail = email.trim().toLowerCase();
    clearFeedback();
    if (!normalizedEmail) {
      setError('Enter your university email to resend the verification link.');
      return;
    }
    setSubmitting(true);
    try {
      await authApi.resendEmailVerification(normalizedEmail);
      setSuccess('If the account is eligible, a new verification link has been sent.');
    } catch (caught) {
      if (caught instanceof ApiError) {
        setError(caught.message);
        setFieldErrors(caught.errors);
      } else {
        setError('Unable to resend the verification email.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  const fieldError = (field: string) => fieldErrors[field]?.map((message) => <small className="auth-field-error" key={message}>{message}</small>);
  const showEmail = !['login', 'reset', 'sent', 'registered'].includes(mode);
  const showPassword = !['forgot', 'verify', 'sent', 'registered'].includes(mode);
  const heading = mode === 'login' ? 'Welcome back' : mode === 'register' ? 'Create your KUI account' : mode === 'forgot' ? 'Recover access' : mode === 'reset' ? 'Choose a new password' : mode === 'verify' ? 'Verify your email' : mode === 'registered' ? 'Check your university email' : 'Check your university email';

  return (
    <div className="authpage">
      <section className="authvisual">
        <div className="authbrand"><BrandLogo className="auth-brand-logo" /><b>KUI</b></div>
        <div className="authvisualcontent">
          <span className="pill light">KIBABII UNIVERSITY</span>
          <h1>Learn together.<br />Build boldly.</h1>
          <p>A community for computing students to learn, share knowledge, build projects and collaborate.</p>
          <div className="authfeatures">
            <div><CheckCircle2 size={17} /> Learning resources</div>
            <div><CheckCircle2 size={17} /> Collaboration &amp; community</div>
            <div><CheckCircle2 size={17} /> Student innovation</div>
          </div>
        </div>
        <div className="authvisualfoot">Computing &amp; Informatics Club · KUI</div>
      </section>
      <div className="authformwrap">
        <div className="authmobilebrand"><BrandLogo className="auth-brand-logo" /><span><b>KUI</b><small>INFORMATICS CLUB</small></span></div>
        <form className="authform" onSubmit={submit}>
          <div className="eyebrow">STUDENT COMMUNITY PORTAL</div>
          <h2>{heading}</h2>
          <p className="authsub">{pendingEventRegistration && (mode === 'login' || mode === 'register') ? 'Sign in or create an account to finish registering for this event.' : mode === 'login' ? 'Sign in with your university registration number.' : mode === 'register' ? 'Join the approved university community.' : mode === 'forgot' ? 'Enter your university email.' : mode === 'reset' ? 'Create a strong password for your account.' : mode === 'verify' ? 'Confirm the verification link from your university email.' : mode === 'registered' ? 'Verify your account before signing in.' : 'Check your inbox for password reset instructions.'}</p>
          {mode === 'register' && <>
            <label>Registration number<input value={registrationNumber} onChange={(event) => setRegistrationNumber(event.target.value)} autoComplete="username" placeholder="e.g. bit/1234/24" required />{fieldError('registration_no')}</label>
            <div className="auth-name-grid">
              <label>First name<input value={firstName} onChange={(event) => setFirstName(event.target.value)} autoComplete="given-name" required />{fieldError('first_name')}</label>
              <label>Last name<input value={lastName} onChange={(event) => setLastName(event.target.value)} autoComplete="family-name" required />{fieldError('last_name')}</label>
            </div>
            <label>Department
              <select value={departmentId} onChange={(event) => setDepartmentId(event.target.value)} required disabled={departmentsLoading || departments.length === 0}>
                <option value="">{departmentsLoading ? 'Loading departments…' : 'Select your department'}</option>
                {departments.map((department) => <option key={department.department_id} value={department.department_id}>{department.department_name}</option>)}
              </select>
              {fieldError('department_id')}
            </label>
            {departmentsError && <div className="autherror" role="alert">{departmentsError} <button type="button" className="authback" onClick={() => setDepartmentReload((current) => current + 1)}>Try again</button></div>}
            {!departmentsLoading && !departmentsError && departments.length === 0 && <div className="autherror" role="alert">No departments are currently available.</div>}
          </>}
          {showEmail && <label>{mode === 'verify' ? 'University email (for resend)' : 'University email'}<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@student.kibu.ac.ke" autoComplete="email" required={mode !== 'verify'} />{fieldError('email')}</label>}
          {mode === 'login' && <label>Registration number<input value={registrationNumber} onChange={(event) => setRegistrationNumber(event.target.value)} autoComplete="username" placeholder="e.g. bit/1234/24" required />{fieldError('registration_no')}</label>}
          {showPassword && <>
            <label>{mode === 'reset' ? 'New password' : 'Password'}
              <div className="passwordinput"><input type={show ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={mode === 'register' || mode === 'reset' ? 8 : undefined} required /><button type="button" onClick={() => setShow((current) => !current)} aria-label="Toggle password visibility">{show ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>{fieldError('password')}
            </label>
            {(mode === 'register' || mode === 'reset') && <label>Confirm password<div className="passwordinput"><input type={show ? 'text' : 'password'} value={confirm} onChange={(event) => setConfirm(event.target.value)} autoComplete="new-password" minLength={8} required /></div>{fieldError('password_confirmation')}</label>}
          </>}
          {error && <div className="autherror" role="alert">{error}{Object.entries(fieldErrors).map(([field, messages]) => <div key={field}>{messages.join(' ')}</div>)}</div>}
          {success && <div className="authsuccess auth-flow-message" role="status">{success}</div>}
          {mode === 'login' && <button className="authforgot" type="button" onClick={() => { setMode('forgot'); clearFeedback(); }}>Forgot password?</button>}
          {mode === 'login' && <button className="authback" type="button" onClick={() => navigate('/verify-email')}>Resend verification email</button>}
          {!['sent', 'registered'].includes(mode) && <button className="btn primary authsubmit" type="submit" disabled={submitting || (mode === 'register' && (departmentsLoading || departments.length === 0))}>{submitting ? 'Please wait…' : mode === 'login' ? 'Sign in' : mode === 'register' ? 'Create account' : mode === 'forgot' ? 'Send reset instructions' : mode === 'reset' ? 'Reset password' : 'Verify email'} <ArrowRight size={16} /></button>}
          {!['sent', 'registered'].includes(mode) && <div className="authswitch">{mode === 'login' || mode === 'forgot' ? 'New to KUI?' : 'Already have an account?'}<button type="button" onClick={() => { setMode(mode === 'login' || mode === 'forgot' ? 'register' : 'login'); clearFeedback(); }}>{mode === 'login' || mode === 'forgot' ? 'Create account' : 'Sign in'}</button></div>}
          {['sent', 'registered'].includes(mode) && <button className="authback" type="button" onClick={() => { setMode('login'); clearFeedback(); }}>Back to sign in</button>}
          {mode === 'forgot' && <button className="authback" type="button" onClick={() => { setMode('login'); clearFeedback(); }}>Back to sign in</button>}
          {mode === 'verify' && success && <button className="authback" type="button" onClick={() => navigate('/login')}>Return to sign in</button>}
          {mode === 'verify' && <button className="authback" type="button" disabled={submitting} onClick={() => void resendVerification()}>Resend verification email</button>}
          <div className="authsecurity"><ShieldCheck size={15} /> Secure bearer token authentication</div>
        </form>
      </div>
    </div>
  );
}
