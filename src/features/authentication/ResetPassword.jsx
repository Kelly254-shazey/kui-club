import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Link } from 'react-router-dom';
import authService from '../../services/authentication/authService';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const token = searchParams.get('token');

  const handleReset = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!token) {
      setError('Invalid reset link. No token provided.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setLoading(true);

    try {
      await authService.resetPassword(token, password);
      setMessage('Your password has been reset successfully. You can now log in.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reset password. Please request a new reset link.');
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="auth-content">
        <div className="form-card">
          <div className="form-header" style={{ textAlign: 'center' }}>
            <img src="/kibabii-logo.jpg" alt="Kibabii University crest" style={{ width: '60px', height: '60px', borderRadius: '8px', marginBottom: '16px' }} />
            <h2>Reset Password</h2>
          </div>
          <div className="error-message">Invalid or missing reset token. Please request a new password reset.</div>
          <div style={{ textAlign: 'center', marginTop: '24px' }}>
            <Link to="/forgot-password" className="btn btn-primary btn-lg" style={{ width: '100%' }}>
              Request Reset Link
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-content">
      <div className="form-card">
        <div className="form-header" style={{ textAlign: 'center' }}>
          <img src="/kibabii-logo.jpg" alt="Kibabii University crest" style={{ width: '60px', height: '60px', borderRadius: '8px', marginBottom: '16px' }} />
          <h2>Reset Password</h2>
          <p>Create a new password for your KUI Computing Club account.</p>
        </div>

        {error && <div className="error-message">{error}</div>}
        {message && <div className="success-message">{message}</div>}

        {!message && (
          <form onSubmit={handleReset} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="input-group">
              <label className="input-label">New Password <span className="required">*</span></label>
              <input
                type="password"
                name="password"
                className="input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="new-password"
              />
            </div>
            <div className="input-group">
              <label className="input-label">Confirm Password <span className="required">*</span></label>
              <input
                type="password"
                name="confirmPassword"
                className="input"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                autoComplete="new-password"
              />
            </div>
            <button type="submit" className="btn btn-primary btn-lg" disabled={loading} style={{ width: '100%' }}>
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>
          </form>
        )}

        {message && (
          <div style={{ textAlign: 'center' }}>
            <Link to="/login" className="btn btn-primary btn-lg" style={{ width: '100%' }}>
              Go to Login
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
