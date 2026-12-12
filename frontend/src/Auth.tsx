import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ApiError } from './api/client';
import { authApi } from './api/endpoints';
import { useAuth } from './context/AuthContext';
import BrandLogo from './components/BrandLogo';

type AuthMode = 'login' | 'register' | 'forgot' | 'reset' | 'verify' | 'sent';
const registrationNumberPattern = /^([A-Z]{3})\/[A-Z0-9]+\/\d{2}$/;

function getRegistrationNumberTypingError(value: string, departmentPrefix?: string) {
  const registrationNumber = value.toUpperCase();
  let sequenceLength = 0;
  let readingYear = false;
  let yearLength = 0;

  for (let index = 0; index < registrationNumber.length; index += 1) {
    const character = registrationNumber[index];
    if (index < 3) {
      if (!/[A-Z]/.test(character)) return 'The department prefix must contain letters only.';
      if (departmentPrefix && character !== departmentPrefix[index]) {
        return `Character ${index + 1} must be "${departmentPrefix[index]}" for the selected department.`;
      }
    } else if (index === 3) {
      if (character !== '/') return 'Enter "/" after the three-letter department prefix.';
    } else if (readingYear) {
      if (!/[0-9]/.test(character)) return 'The year can contain digits only.';
      yearLength += 1;
      if (yearLength > 2) return 'The year must contain exactly two digits.';
    } else if (character === '/') {
      if (sequenceLength === 0) return 'Enter the sequence before the second "/".';
      readingYear = true;
    } else if (/[A-Z0-9]/.test(character)) {
      sequenceLength += 1;
    } else {
      return 'The sequence can contain letters and digits only.';
    }
  }

  return '';
}

function getExpectedRegistrationEmail(registrationNumber: string) {
  const normalizedRegistrationNumber = registrationNumber.trim().toUpperCase();
  if (!registrationNumberPattern.test(normalizedRegistrationNumber)) return '';

  return `${normalizedRegistrationNumber.replace(/\//g, '').toLowerCase()}@student.kibu.ac.ke`;
}

function getRegistrationEmailError(email: string, expectedEmail: string) {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !expectedEmail) return '';
  if (expectedEmail.startsWith(normalizedEmail)) return '';

  return `Email must match ${expectedEmail}.`;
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
  const [registrationType, setRegistrationType] = useState<'student' | 'other'>('student');
  const [firstName, setFirstName] = useState('');
  const [secondName, setSecondName] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [department, setDepartment] = useState('');
  const [departments, setDepartments] = useState<Array<{ id: number | string; name: string; code?: string }>>([]);
  const [departmentError, setDepartmentError] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(initialSuccess);
  const [submitting, setSubmitting] = useState(false);
  const [resetToken, setResetToken] = useState('');
  const selectedRegistrationDepartment = departments.find((item) => String(item.id) === department);
  const registrationDepartmentPrefix = mode === 'register' && selectedRegistrationDepartment
    ? (selectedRegistrationDepartment.code || selectedRegistrationDepartment.name).replace(/[^A-Z]/gi, '').slice(0, 3).toUpperCase()
    : undefined;
  const registrationNumberTypingError = mode === 'register' && registrationType === 'student' && registrationNumber
    ? getRegistrationNumberTypingError(registrationNumber, registrationDepartmentPrefix)
    : '';
  const expectedRegistrationEmail = mode === 'register' && registrationType === 'student'
    ? getExpectedRegistrationEmail(registrationNumber)
    : '';
  const registrationEmailError = mode === 'register' && registrationType === 'student'
    ? getRegistrationEmailError(email, expectedRegistrationEmail)
    : '';

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (mode === 'reset' || mode === 'verify') setResetToken(params.get('token') || '');
  }, [mode]);

  useEffect(() => {
    if (mode === 'register' && registrationType === 'student') {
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
    } else {
      setDepartmentError('');
    }
  }, [mode, registrationType]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setSuccess('');
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedRegistrationNumber = registrationNumber.trim().toUpperCase();
    const registrationNumberMatch = registrationNumberPattern.exec(normalizedRegistrationNumber);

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
    if (mode === 'login') {
      if (!normalizedRegistrationNumber || !password) {
        setError('Please fill in all required fields.');
        return;
      }
      if (!registrationNumberMatch) {
        setError('Use the format XXX/123AB/YY for your registration number.');
        return;
      }
    } else {
      if (!normalizedEmail || (mode !== 'forgot' && !password)) {
        setError('Please fill in all required fields.');
        return;
      }
      if (mode !== 'register' || registrationType === 'student') {
        const universityDomains = ['@kibu.ac.ke', '@student.kibu.ac.ke', '@students.kibu.ac.ke', '@kibabii.ac.ke', '@students.kibabii.ac.ke'];
        if (!universityDomains.some((domain) => normalizedEmail.endsWith(domain))) {
          setError('Use an approved Kibabii University email address.');
          return;
        }
      }
    }
    if (mode === 'register') {
      if (!firstName.trim()) return setError('Enter your first name.');
      if (!secondName.trim()) return setError('Enter your second name.');
      if (registrationType === 'student') {
        if (!normalizedRegistrationNumber) return setError('Enter your registration number.');
        if (!registrationNumberMatch) return setError('Use the format XXX/123AB/YY for your registration number.');
        const selectedDepartment = departments.find((item) => String(item.id) === department);
        if (!selectedDepartment) return setError('Select an approved department.');
        const departmentPrefix = (selectedDepartment.code || selectedDepartment.name).replace(/[^A-Z]/gi, '').slice(0, 3).toUpperCase();
        if (!departmentPrefix || registrationNumberMatch[1] !== departmentPrefix) {
          return setError(`Registration number must start with ${departmentPrefix || 'the department code'}/ to match the selected department.`);
        }
        if (registrationEmailError) return setError(registrationEmailError);
      }
      if (password.length < 8) return setError('Password must be at least 8 characters.');
      if (password !== confirm) return setError('Passwords do not match.');
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(normalizedRegistrationNumber, password);
        onAuthenticated(normalizedRegistrationNumber);
      } else if (mode === 'register') {
        const fullName = `${firstName.trim()} ${secondName.trim()}`;
        if (registrationType === 'student') {
          await register({
            name: fullName,
            first_name: firstName.trim(),
            second_name: secondName.trim(),
            registration_number: normalizedRegistrationNumber,
            email: normalizedEmail,
            password,
            department,
          });
          setSuccess(import.meta.env.DEV
            ? 'Your account was created. Check your email; if local SMTP is unavailable, open the verification link in backend/storage/logs/laravel.log.'
            : 'Your account was created. Check your university email and verify it before signing in.');
        } else {
          await authApi.registerContributor({
            first_name: firstName.trim(),
            last_name: secondName.trim(),
            display_name: fullName,
            email: normalizedEmail,
            password,
          });
          setSuccess(import.meta.env.DEV
            ? 'Your account request was submitted. Check your email or the local verification link in backend/storage/logs/laravel.log. Access requires administrator approval.'
            : 'Your account request was submitted. Verify your email; access will be available after administrator approval.');
        }
        setMode('sent');
      } else {
        if (mode === 'forgot') {
          await authApi.requestPasswordReset(normalizedEmail);
          setSuccess(import.meta.env.DEV
            ? 'If the address is registered, reset instructions were emailed or recorded in backend/storage/logs/laravel.log. Open the link to choose a new password.'
            : 'If the address is registered, password reset instructions have been sent to your university email. Open the link in that email to choose a new password.');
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
              : mode === 'login' ? 'Sign in to continue to your workspace.' : mode === 'register' ? registrationType === 'student' ? 'Join the approved university community.' : 'Register as a non-student contributor to the KUI community.' : mode === 'forgot' ? 'Enter your university email.' : mode === 'reset' ? 'Create a strong password for your account.' : mode === 'verify' ? 'Confirm the verification link from your university email.' : success.startsWith('If the address is registered') ? 'Check your inbox and follow the password reset link. You can then choose a new password.' : 'Follow the instructions in your email to verify your account. Non-student accounts need administrator approval before access.'}
          </p>

          {mode === 'register' && (
            <>
              <label>Registration type
                <select value={registrationType} onChange={(event) => { setRegistrationType(event.target.value as 'student' | 'other'); setError(''); setDepartment(''); setRegistrationNumber(''); }}>
                  <option value="student">Student</option>
                  <option value="other">Other people (non-student)</option>
                </select>
              </label>
              <div className="auth-name-grid">
                <label>First name<input value={firstName} onChange={(event) => setFirstName(event.target.value)} autoComplete="given-name" /></label>
                <label>Second name<input value={secondName} onChange={(event) => setSecondName(event.target.value)} autoComplete="family-name" /></label>
              </div>
              {registrationType === 'student' && <>
                <label>Registration number
                  <input id="registration-number" value={registrationNumber} onChange={(event) => setRegistrationNumber(event.target.value)} placeholder="COM/0657G/25" autoComplete="off" aria-invalid={Boolean(registrationNumberTypingError)} aria-describedby={registrationNumberTypingError ? 'registration-number-error' : undefined} required />
                  {registrationNumberTypingError && <div id="registration-number-error" className="autherror" role="alert">{registrationNumberTypingError}</div>}
                </label>
                <label>Department
                  <select value={department} onChange={(event) => setDepartment(event.target.value)}>
                    <option value="">Select approved department</option>
                    {departments.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                  </select>
                </label>
                {departmentError && <div className="autherror" role="alert">{departmentError}</div>}
              </>}
            </>
          )}
          {mode === 'login' && (
            <label>Registration number
              <input id="registration-number" value={registrationNumber} onChange={(event) => setRegistrationNumber(event.target.value)} placeholder="COM/0657G/25" autoComplete="username" aria-invalid={Boolean(registrationNumberTypingError)} aria-describedby={registrationNumberTypingError ? 'registration-number-error' : undefined} required />
              {registrationNumberTypingError && <div id="registration-number-error" className="autherror" role="alert">{registrationNumberTypingError}</div>}
            </label>
          )}
          {mode !== 'login' && mode !== 'reset' && mode !== 'sent' && (
            <label>University email
              <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder={mode === 'register' ? registrationType === 'student' ? expectedRegistrationEmail || 'eds776j25@student.kibu.ac.ke' : 'you@example.com' : 'name@students.kibu.ac.ke'} autoComplete="email" aria-invalid={Boolean(registrationEmailError)} aria-describedby={registrationEmailError ? 'registration-email-error' : undefined} required />
              {registrationEmailError && <div id="registration-email-error" className="autherror" role="alert">{registrationEmailError}</div>}
            </label>
          )}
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
          {mode === 'sent' && <button className="authback" type="button" onClick={() => { setMode(success.startsWith('If the address is registered') ? 'forgot' : 'login'); setSuccess(''); }}> {success.startsWith('If the address is registered') ? 'Use another email or resend instructions' : 'Back to sign in'}</button>}
          {mode === 'forgot' && <button className="authback" type="button" onClick={() => { setMode('login'); setError(''); setSuccess(''); }}>Back to sign in</button>}
          {mode === 'verify' && <button className="authback" type="button" disabled={submitting} onClick={async () => {
            const normalizedEmail = email.trim().toLowerCase();
            if (!normalizedEmail) return setError('Enter your university email to resend verification.');
            setError('');
            setSuccess('');
            setSubmitting(true);
            try {
              await authApi.resendEmailVerification(normalizedEmail);
              setSuccess(import.meta.env.DEV
                ? 'If the account is eligible, its verification link was emailed or recorded in backend/storage/logs/laravel.log.'
                : 'If the address is registered, a new verification link has been sent.');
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
