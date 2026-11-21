import { useState } from 'react';
import { Link } from 'react-router-dom';
import authService from '../../services/authentication/authService';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [step, setStep] = useState('request');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleRequest = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');

    try {
      await authService.forgotPassword(email);
      setMessage('If an account exists for this email, you will receive a password reset link.');
      setStep('sent');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send reset link. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-content">
      <div className="form-card">
        <div className="form-header" style={{ textAlign: 'center' }}>
          <img src="/kibabii-logo.jpg" alt="Kibabii University crest" style={{ width: '60px', height: '60px', borderRadius: '8px', marginBottom: '16px' }} />
          <h2>Forgot Password</h2>
          <p>Enter your university email to receive a password reset link.</p>
        </div>

        {error && <div className="error-message">{error}</div>}
        {message && <div className="success-message">{message}</div>}

        {step === 'request' && (
          <form onSubmit={handleRequest} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="input-group">
              <label className="input-label">University Email <span className="required">*</span></label>
              <input
                type="email"
                name="email"
                className="input"
                placeholder="you@kibabii.ac.ke"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>
            <button type="submit" className="btn btn-primary btn-lg" disabled={loading} style={{ width: '100%' }}>
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
        )}

        {step === 'sent' && (
          <div style={{ textAlign: 'center' }}>
            <p style={{ color: 'var(--muted)', marginBottom: '24px' }}>
              Check your inbox for a password reset link. Follow the instructions to create a new password.
            </p>
            <Link to="/login" className="btn btn-outline btn-lg" style={{ width: '100%' }}>
              Back to Login
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
