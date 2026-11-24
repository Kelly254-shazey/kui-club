import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import authService from '../../services/authentication/authService';

export default function Register() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    studentId: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    setLoading(true);

try {
        const response = await authService.register({
          first_name: formData.firstName,
          last_name: formData.lastName,
          email: formData.email,
          password: formData.password,
          student_id: formData.studentId || undefined,
        });
        const { token, user } = response.data;
        login(token, user);
        const isAdmin = user.role === 'administrator' || (user.roles || []).includes('administrator');
        navigate(isAdmin ? '/admin' : '/dashboard');
      } catch {
      setError('Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-content">
      <div className="form-card">
        <div className="form-header">
          <img src="/kibabii-logo.jpg" alt="Kibabii University crest" style={{ width: '60px', height: '60px', borderRadius: '8px', marginBottom: '16px' }} />
          <h2>Create Account</h2>
          <p>Join KUI Computing Club today</p>
        </div>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="input-group">
              <label className="input-label">First Name <span className="required">*</span></label>
              <input
                type="text"
                name="firstName"
                className="input"
                placeholder="John"
                value={formData.firstName}
                onChange={handleChange}
                required
                autoComplete="given-name"
              />
            </div>
            <div className="input-group">
              <label className="input-label">Last Name <span className="required">*</span></label>
              <input
                type="text"
                name="lastName"
                className="input"
                placeholder="Doe"
                value={formData.lastName}
                onChange={handleChange}
                required
                autoComplete="family-name"
              />
            </div>
          </div>

          <div className="input-group">
            <label className="input-label">Email <span className="required">*</span></label>
            <input
              type="email"
              name="email"
              className="input"
              placeholder="you@kibabii.ac.ke"
              value={formData.email}
              onChange={handleChange}
              required
              autoComplete="email"
            />
          </div>

          <div className="input-group">
            <label className="input-label">Student ID (Optional)</label>
            <input
              type="text"
              name="studentId"
              className="input"
              placeholder="e.g., COM/2021/001"
              value={formData.studentId}
              onChange={handleChange}
              autoComplete="off"
            />
          </div>

          <div className="input-group">
            <label className="input-label">Password <span className="required">*</span></label>
            <input
              type="password"
              name="password"
              className="input"
              placeholder="At least 8 characters"
              value={formData.password}
              onChange={handleChange}
              required
              autoComplete="new-password"
              minLength={8}
            />
          </div>

          <div className="input-group">
            <label className="input-label">Confirm Password <span className="required">*</span></label>
            <input
              type="password"
              name="confirmPassword"
              className="input"
              placeholder="Confirm your password"
              value={formData.confirmPassword}
              onChange={handleChange}
              required
              autoComplete="new-password"
            />
          </div>

          <div className="input-group">
            <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '14px', color: 'var(--text)', cursor: 'pointer' }}>
              <input type="checkbox" required style={{ width: '18px', height: '18px', accentColor: 'var(--primary)', marginTop: '2px' }} />
              I agree to the <Link to="/terms" style={{ color: 'var(--primary)' }}>Terms of Service</Link> and <Link to="/privacy" style={{ color: 'var(--primary)' }}>Privacy Policy</Link>
            </label>
          </div>

          <button type="submit" className="btn btn-primary btn-lg" disabled={loading} style={{ width: '100%' }}>
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '24px', color: 'var(--muted)' }}>
          Already have an account? <Link to="/login" style={{ color: 'var(--primary)', fontWeight: '500' }}>Sign In</Link>
        </p>
      </div>
    </div>
  );
}