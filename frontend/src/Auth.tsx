import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ApiError } from './api/client';
import { authApi } from './api/endpoints';
import { useAuth } from './context/AuthContext';
import BrandLogo from './components/BrandLogo';

type AuthMode = 'login' | 'register' | 'forgot' | 'reset' | 'verify' | 'sent';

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
  const [name, setName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [secondName, setSecondName] = useState('');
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

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (mode === 'reset' || mode === 'verify') setResetToken(params.get('token') || '');
  }, [mode]);

  useEffect(() => {
    if (mode === 'register') {
      setDepartmentError('');
      void authApi.approvedDepartments()
        .then((approved) => {
          setDepartments(approved);
          if (!approved.length) setDepartmentError('No approved departments are currently available.');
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
        await authApi.confirmPasswordReset(resetToken, password);
        setPassword('');
        setConfirm('');
        setResetToken('');
        navigate('/login', { replace: true, state: { passwordResetComplete: true } });
      } catch (caught) {
        setError(caught instanceof ApiError ? caught.message : 'Unable to reset this password.');
      } finally {
        setSubmitting(false);
      }
      return;
    }
    if (mode === 'verify') {
      setSubmitting(true);
      try {
        await authApi.verifyEmail(resetToken);
        setSuccess('Your university email has been verified. You can now sign in.');
      } catch (caught) {
        setError(caught instanceof ApiError ? caught.message : 'Unable to verify this email link.');
      } finally {
        setSubmitting(false);
      }
      return;
    }
    if (!normalizedEmail || (mode !== 'forgot' && !password)) {
      setError('Please fill in all required fields.');
      return;
    }
    {
      const universityDomains = ['@kibu.ac.ke', '@students.kibu.ac.ke', '@kibabii.ac.ke', '@students.kibabii.ac.ke'];
      if (!universityDomains.some((domain) => normalizedEmail.endsWith(domain))) {
        setError('Use an approved Kibabii University email address.');
        return;
      }
    }
    if (mode === 'register') {
      if (!firstName.trim()) return setError('Enter your first name.');
      if (!secondName.trim()) return setError('Enter your second name.');
      if (!department) return setError('Select an approved department.');
      if (password.length < 8) return setError('Password must be at least 8 characters.');
      if (password !== confirm) return setError('Passwords do not match.');
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(normalizedEmail, password);
        onAuthenticated(name.trim() || normalizedEmail.split('@')[0]);
      } else if (mode === 'register') {
        const fullName = `${firstName.trim()} ${secondName.trim()}`;
        await register({
          name: fullName,
          first_name: firstName.trim(),
          second_name: secondName.trim(),
          email: normalizedEmail,
          password,
          department,
        });
        onAuthenticated(fullName);
      } else {
        if (mode === 'forgot') {
          await authApi.requestPasswordReset(normalizedEmail);
          setSuccess('If the address is registered, password reset instructions have been sent to your university email. Open the link in that email to choose a new password.');
          setMode('sent');
        }
      }
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'The request could not be completed.');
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
          <h2>{mode === 'login' ? 'Welcome back' : mode === 'register' ? 'Create your KUI account' : mode === 'forgot' ? 'Recover access' : mode === 'reset' ? 'Choose a new password' : mode === 'verify' ? 'Verify your email' : 'Check your university email'}</h2>
          <p className="authsub">
            {pendingEventRegistration && (mode === 'login' || mode === 'register')
              ? mode === 'register' ? 'Create your account first. You will be registered for this event after sign-up.' : 'Sign in or create an account to finish registering for this event.'
              : mode === 'login' ? 'Sign in to continue to your workspace.' : mode === 'register' ? 'Join the approved university community.' : mode === 'forgot' ? 'Enter your university email.' : mode === 'reset' ? 'Create a strong password for your account.' : mode === 'verify' ? 'Confirm the verification link from your university email.' : 'Check your inbox and follow the password reset link. You can then choose a new password.'}
          </p>
          {mode === 'register' && (
            <>
              <div className="auth-name-grid">
                <label>First name<input value={firstName} onChange={(event) => setFirstName(event.target.value)} autoComplete="given-name" /></label>
                <label>Second name<input value={secondName} onChange={(event) => setSecondName(event.target.value)} autoComplete="family-name" /></label>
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
          {mode === 'login' && (
            <label>Display name (optional)<input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" /></label>
          )}
          {(mode !== 'reset' && mode !== 'sent') && <label>University email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@students.kibu.ac.ke" autoComplete="email" required /></label>}
          {mode !== 'forgot' && mode !== 'verify' && mode !== 'sent' && (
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
          {mode !== 'sent' && (
            <button className="btn primary authsubmit" type="submit" disabled={submitting}>
              {submitting ? 'Please wait…' : mode === 'login' ? 'Sign in' : mode === 'register' ? 'Create account' : mode === 'forgot' ? 'Send reset instructions' : mode === 'reset' ? 'Reset password' : 'Verify email'} <ArrowRight size={16} />
            </button>
          )}
          {mode !== 'sent' && (
            <div className="authswitch">
              {mode === 'login' || mode === 'forgot' ? 'New to KUI?' : 'Already have an account?'}
              <button type="button" onClick={() => { setMode(mode === 'login' || mode === 'forgot' ? 'register' : 'login'); setError(''); setSuccess(''); }}>
                {mode === 'login' || mode === 'forgot' ? 'Create account' : 'Sign in'}
              </button>
            </div>
          )}
          {mode === 'sent' && <button className="authback" type="button" onClick={() => { setMode('forgot'); setSuccess(''); }}>Use another email or resend instructions</button>}
          {mode === 'forgot' && <button className="authback" type="button" onClick={() => { setMode('login'); setError(''); setSuccess(''); }}>Back to sign in</button>}
          {mode === 'verify' && <button className="authback" type="button" disabled={submitting} onClick={async () => {
            const normalizedEmail = email.trim().toLowerCase();
            if (!normalizedEmail) return setError('Enter your university email to resend verification.');
            setError('');
            setSuccess('');
            setSubmitting(true);
            try {
              await authApi.resendEmailVerification(normalizedEmail);
              setSuccess('If the address is registered, a new verification link has been sent.');
            } catch (caught) {
              setError(caught instanceof ApiError ? caught.message : 'Unable to resend verification.');
            } finally {
              setSubmitting(false);
            }
          }}>Resend verification email</button>}
          <div className="authsecurity"><ShieldCheck size={15} /> JWT authentication with server-side authorization</div>
        </form>
      </div>
    </div>
  );
}
