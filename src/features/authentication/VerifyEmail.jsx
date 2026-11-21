import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import authService from '../../services/authentication/authService';
import Loading from '../../components/common/Loading';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login } = useAuth();
  const token = searchParams.get('token');
  const [loading, setLoading] = useState(!!token);
  const [verified, setVerified] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(!token ? 'Invalid verification link. No token provided.' : '');

  useEffect(() => {
    if (!token) return;

    let cancelled = false;

    authService.verifyEmail(token)
      .then((response) => {
        if (cancelled) return;
        setLoading(false);
        setVerified(true);
        setMessage(response.data.message || 'Email verified successfully.');
        if (response.data.token && response.data.user) {
          login(response.data.token, response.data.user);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setLoading(false);
        setVerified(false);
        setError(err.response?.data?.message || 'Email verification failed. Please request a new verification link.');
      });

    return () => { cancelled = true; };
  }, [token, login]);

  const resendVerification = () => {
    const email = searchParams.get('email');
    if (!email) {
      setError('No email found to resend verification.');
      return;
    }
    setLoading(true);
    authService.forgotPassword(email)
      .then(() => {
        setLoading(false);
        setMessage('A new verification link has been sent to your email.');
        setError('');
      })
      .catch((err) => {
        setLoading(false);
        setError(err.response?.data?.message || 'Failed to resend verification email.');
      });
  };

  return (
    <div className="auth-content">
      <div className="form-card">
        <div className="form-header" style={{ textAlign: 'center' }}>
          <img src="/kibabii-logo.jpg" alt="Kibabii University crest" style={{ width: '60px', height: '60px', borderRadius: '8px', marginBottom: '16px' }} />
          <h2>Verify Your Email</h2>
          <p>Confirm your Kibabii University email address to activate your account.</p>
        </div>

        {loading && <Loading text="Verifying your email..." />}

        {!loading && verified && (
          <>
            {error && <div className="error-message">{error}</div>}
            {message && <div className="success-message">{message}</div>}
            <div style={{ textAlign: 'center', marginTop: '24px' }}>
              <button className="btn btn-primary btn-lg" onClick={() => navigate('/dashboard')} style={{ width: '100%' }}>
                Go to Dashboard
              </button>
              <button className="btn btn-outline btn-lg" onClick={() => navigate('/login')} style={{ width: '100%', marginTop: '12px' }}>
                Go to Login
              </button>
            </div>
          </>
        )}

        {!loading && !verified && (
          <>
            {error && <div className="error-message">{error}</div>}
            {message && <div className="success-message">{message}</div>}
            <div style={{ textAlign: 'center', marginTop: '24px' }}>
              <button className="btn btn-outline btn-lg" onClick={resendVerification} style={{ width: '100%' }}>
                Resend Verification Email
              </button>
              <button className="btn btn-outline btn-lg" onClick={() => navigate('/login')} style={{ width: '100%', marginTop: '12px' }}>
                Go to Login
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
