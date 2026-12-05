import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ApiError } from './api/client';
import { authApi } from './api/endpoints';
import { useAuth } from './context/AuthContext';
import BrandLogo from './components/BrandLogo';

type AuthMode = 'login' | 'register' | 'forgot' | 'reset' | 'verify' | 'sent' | 'registered';

function errorMessage(error: unknown, fallback: string) {
  if (!(error instanceof ApiError)) return error instanceof Error ? error.message : fallback;
  const fieldMessages = Object.values(error.errors).flat();
  return fieldMessages.length ? fieldMessages.join(' ') : error.message;
}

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
  const [registrationNo, setRegistrationNo] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [department, setDepartment] = useState('');
  const [departments, setDepartments] = useState<Array<{ id: number | string; name: string }>>([]);
  const [departmentError, setDepartmentError] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(initialSuccess);
  const [submitting, setSubmitting] = useState(false);
  const [resetToken, setResetToken] = useState('');
  const verificationAttempted = useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (mode === 'reset') setResetToken(params.get('token') || '');
  }, [mode]);

  useEffect(() => {
    if (mode !== 'verify' || verificationAttempted.current) return;

    const token = new URLSearchParams(window.location.search).get('token')?.trim() || '';
    if (!token) {
      setError('This verification link is missing its token. Request a new verification email below.');
      return;
    }

    verificationAttempted.current = true;
    setSubmitting(true);
    void authApi.verifyEmail(token)
      .then(() => {
        setSuccess('Your email address has been verified. You can now sign in.');
      })
      .catch((caught: unknown) => {
        const message = errorMessage(caught, 'Unable to verify this email link.');
        const normalized = message.toLowerCase();
        if (normalized.includes('expired')) {
          setError('This verification link has expired. Request a new verification email below.');
        } else if (normalized.includes('already') || normalized.includes('used')) {
          setError('This verification link has already been used. Try signing in, or request a new link below.');
        } else if (normalized.includes('invalid') || normalized.includes('token')) {
          setError('This verification link is invalid. Request a new verification email below.');
        } else {
          setError(message);
        }
      })
      .finally(() => setSubmitting(false));
  }, [mode]);

  useEffect(() => {
    if (mode === 'register') {
      setDepartmentError('');
      void authApi.approvedDepartments()
        .then((approved) => {
          const options = approved.data.map((item) => ({ id: item.department_id, name: item.department_name }));
          setDepartments(options);
          if (!options.length) setDepartmentError('No active departments are currently available.');
        })
        .catch((caught: unknown) => {
          setDepartments([]);
          setDepartmentError(caught instanceof ApiError ? caught.message : 'Unable to load approved departments.');
        });
    }
  }, [mode]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setSuccess('');
    const normalizedEmail = email.trim().toLowerCase();

    if (mode === 'reset') {
      if (!resetToken) return setError('This password reset link is missing or invalid.');
      if (password.length < 8) return setError('Password must be at least 8 characters.');
      if (password !== confirm) return setError('Passwords do not match.');
      setSubmitting(true);
      try {
        await authApi.confirmPasswordReset(resetToken, password, confirm);
        setPassword('');
        setConfirm('');
        setResetToken('');
        navigate('/login', { replace: true, state: { passwordResetComplete: true } });
      } catch (caught) {
        setError(errorMessage(caught, 'Unable to reset this password.'));
      } finally {
        setSubmitting(false);
      }
      return;
    }
    const emailRequired = mode === 'register' || mode === 'forgot';
    const registrationNumberRequired = mode === 'login';
    if ((emailRequired && !normalizedEmail) || (registrationNumberRequired && !registrationNo.trim()) || (mode !== 'forgot' && !password)) {
      setError('Please fill in all required fields.');
      return;
    }
    if (mode === 'register') {
      if (!firstName.trim()) return setError('Enter your first name.');
      if (!lastName.trim()) return setError('Enter your last name.');
      if (!registrationNo.trim()) return setError('Enter your registration number.');
      if (!department) return setError('Select an approved department.');
      if (password.length < 8) return setError('Password must be at least 8 characters.');
      if (password !== confirm) return setError('Passwords do not match.');
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(registrationNo.trim().toLowerCase(), password);
        onAuthenticated(registrationNo.trim());
      } else if (mode === 'register') {
        await register({
          registration_no: registrationNo.trim(),
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          email: normalizedEmail,
          password,
          password_confirmation: confirm,
          department_id: department,
        });
        setSuccess('Registration complete. Check your email for the verification link before signing in.');
        setMode('registered');
      } else {
        if (mode === 'forgot') {
          await authApi.requestPasswordReset(normalizedEmail);
          setSuccess('If the address is registered, password reset instructions have been sent to your university email. Open the link in that email to choose a new password.');
          setMode('sent');
        }
      }
    } catch (caught) {
      setError(errorMessage(caught, 'The request could not be completed.'));
    } finally {
      setSubmitting(false);
    }
  }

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
            <div><CheckCircle2 size={17} /> Collaboration & community</div>
            <div><CheckCircle2 size={17} /> Student innovation</div>
          </div>
        </div>
        <div className="authvisualfoot">Computing & Informatics Club · KUI</div>
      </section>
      <div className="authformwrap">
        <div className="authmobilebrand"><BrandLogo className="auth-brand-logo" /><span><b>KUI</b><small>INFORMATICS CLUB</small></span></div>
        <form className="authform" onSubmit={submit}>
          <div className="eyebrow">STUDENT COMMUNITY PORTAL</div>
          <h2>{mode === 'login' ? 'Welcome back' : mode === 'register' ? 'Create your KUI account' : mode === 'forgot' ? 'Recover access' : mode === 'reset' ? 'Choose a new password' : mode === 'verify' ? 'Verify Your Email Address' : mode === 'registered' ? 'Check your university email' : 'Check your email'}</h2>
          <p className="authsub">
            {pendingEventRegistration && (mode === 'login' || mode === 'register')
              ? mode === 'register' ? 'Create your account first. You will be registered for this event after sign-up.' : 'Sign in or create an account to finish registering for this event.'
              : mode === 'login' ? 'Sign in to continue to your workspace.' : mode === 'register' ? 'Join the approved university community.' : mode === 'forgot' ? 'Enter your university email.' : mode === 'reset' ? 'Create a strong password for your account.' : mode === 'verify' ? 'We’re verifying the email address linked to your KUI account.' : mode === 'registered' ? 'Follow the verification link sent to your email before signing in.' : 'Check your inbox and follow the password reset link. You can then choose a new password.'}
          </p>
          {mode === 'register' && (
            <>
              <label>Registration number<input value={registrationNo} onChange={(event) => setRegistrationNo(event.target.value)} placeholder="BIT/1234/25" autoComplete="username" required /></label>
              <div className="auth-name-grid">
                <label>First name<input value={firstName} onChange={(event) => setFirstName(event.target.value)} autoComplete="given-name" /></label>
                <label>Last name<input value={lastName} onChange={(event) => setLastName(event.target.value)} autoComplete="family-name" /></label>
              </div>
              <label>Department
                <select value={department} onChange={(event) => setDepartment(event.target.value)}>
                  <option value="">Select approved department</option>
                  {departments.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </label>
              {departmentError && <div className="autherror" role="alert">{departmentError}</div>}
            </>
          )}
          {mode === 'login' && <label>Registration number<input value={registrationNo} onChange={(event) => setRegistrationNo(event.target.value)} autoComplete="username" required /></label>}
          {(mode === 'register' || mode === 'forgot' || mode === 'verify') && <label>{mode === 'verify' ? 'Email for resend (optional)' : 'University email'}<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@student.kibu.ac.ke" autoComplete="email" required={mode !== 'verify'} /></label>}
          {mode !== 'forgot' && mode !== 'verify' && mode !== 'sent' && mode !== 'registered' && (
            <>
              <label>{mode === 'reset' ? 'New password' : 'Password'}
                <div className="passwordinput">
                  <input type={show ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={mode === 'register' || mode === 'reset' ? 8 : undefined} required={mode === 'reset'} />
                  <button type="button" onClick={() => setShow((current) => !current)} aria-label="Toggle password visibility">{show ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                </div>
              </label>
              {(mode === 'register' || mode === 'reset') && (
                <label>Confirm password
                  <div className="passwordinput">
                    <input type={show ? 'text' : 'password'} value={confirm} onChange={(event) => setConfirm(event.target.value)} autoComplete="new-password" minLength={8} required />
                  </div>
                </label>
              )}
            </>
          )}
          {error && <div className="autherror" role="alert">{error}</div>}
          {success && <div className="authsuccess auth-flow-message" role="status">{success}</div>}
          {mode === 'login' && <button className="authforgot" type="button" onClick={() => { setMode('forgot'); setError(''); setSuccess(''); }}>Forgot password?</button>}
          {mode !== 'sent' && mode !== 'registered' && mode !== 'verify' && (
            <button className="btn primary authsubmit" type="submit" disabled={submitting}>
              {submitting ? 'Please wait…' : mode === 'login' ? 'Sign in' : mode === 'register' ? 'Create account' : mode === 'forgot' ? 'Send reset instructions' : mode === 'reset' ? 'Reset password' : 'Verify email'} <ArrowRight size={16} />
            </button>
          )}
          {mode === 'verify' && submitting && <p className="auth-flow-message" role="status" aria-live="polite">Verifying your email address…</p>}
          {mode !== 'sent' && mode !== 'registered' && (
            <div className="authswitch">
              {mode === 'login' || mode === 'forgot' ? 'New to KUI?' : 'Already have an account?'}
              <button type="button" onClick={() => { setMode(mode === 'login' || mode === 'forgot' ? 'register' : 'login'); setError(''); setSuccess(''); }}>
                {mode === 'login' || mode === 'forgot' ? 'Create account' : 'Sign in'}
              </button>
            </div>
          )}
          {mode === 'sent' && <button className="authback" type="button" onClick={() => { setMode('forgot'); setSuccess(''); }}>Use another email or resend instructions</button>}
          {mode === 'registered' && <button className="authback" type="button" onClick={() => { setMode('login'); setSuccess(''); }}>Return to sign in</button>}
          {mode === 'verify' && success && <button className="authback" type="button" onClick={() => navigate('/login')}>Return to sign in</button>}
          {mode === 'forgot' && <button className="authback" type="button" onClick={() => { setMode('login'); setError(''); setSuccess(''); }}>Back to sign in</button>}
          {(mode === 'verify' || mode === 'registered') && <button className="authback" type="button" disabled={submitting} onClick={async () => {
            const normalizedEmail = email.trim().toLowerCase();
            if (!normalizedEmail) return setError('Enter your university email to resend verification.');
            setError('');
            setSuccess('');
            setSubmitting(true);
            try {
              await authApi.resendEmailVerification(normalizedEmail);
              setSuccess('If the address is registered, a new verification link has been sent.');
            } catch (caught) {
              setError(errorMessage(caught, 'Unable to resend verification.'));
            } finally {
              setSubmitting(false);
            }
          }}>Resend verification email</button>}
          <div className="authsecurity"><ShieldCheck size={15} /> Sanctum Bearer authentication with server-side authorization</div>
        </form>
      </div>
    </div>
  );
}
