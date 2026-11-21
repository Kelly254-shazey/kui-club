import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import membershipService from './membershipService';
import Loading from '../../components/common/Loading';
import Badge from '../../components/common/Badge';

const MembershipStatus = () => {
  const [status, setStatus] = useState(null);
  const [entitlements, setEntitlements] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadData = async () => {
      try {
        const [statusRes, entRes, payRes] = await Promise.all([
          membershipService.status(),
          membershipService.entitlements(),
          membershipService.payments(),
        ]);
        setStatus(statusRes.data.data || statusRes.data);
        setEntitlements(entRes.data.data || entRes.data);
        setPayments(payRes.data.data || payRes.data);
      } catch {
        setError('Failed to load membership status.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const isActive = status?.membership_status === 'active';

  if (loading) return <Loading text="Loading membership status..." />;

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <span className="section-label">Membership</span>
            <h1>My Membership</h1>
            <p>View your current membership status, benefits, and payment history.</p>
          </div>
          <Link to="/membership" className="btn btn-outline btn-sm">
            Browse Plans
          </Link>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px', marginTop: '24px' }}>
        <main>
          <div className="card" style={{ padding: '32px', marginBottom: '24px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Membership Status</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '24px', marginBottom: '24px' }}>
              <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: isActive ? 'var(--success-light)' : 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '32px', color: isActive ? 'var(--success)' : 'var(--primary)' }}>
                {isActive ? '🎓' : '📋'}
              </div>
              <div>
                <h2 style={{ color: 'var(--text)', margin: 0 }}>
                  {status?.plan_name || 'No Plan'} {isActive ? '(Active)' : '(Inactive)'}
                </h2>
                <Badge variant={isActive ? 'success' : 'warning'} style={{ fontSize: '11px', marginTop: '8px', display: 'inline-block' }}>
                  {status?.membership_status || 'inactive'}
                </Badge>
              </div>
            </div>
            {status?.expires_at && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--muted)', fontSize: '14px' }}>
                <span>Expires on</span>
                <span>{new Date(status.expires_at).toLocaleDateString()}</span>
              </div>
            )}
          </div>

          <div className="card" style={{ padding: '32px', marginBottom: '24px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Entitlements</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {entitlements.length > 0 ? (
                entitlements.map((e) => (
                  <div key={e.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'var(--background)', borderRadius: 'var(--radius)' }}>
                    <span style={{ color: 'var(--text)' }}>{e.name || e.title || 'Benefit'}</span>
                    <Badge variant="primary" style={{ fontSize: '10px' }}>
                      {e.active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                ))
              ) : (
                <p style={{ color: 'var(--muted)', textAlign: 'center', fontSize: '14px' }}>No entitlements available.</p>
              )}
            </div>
          </div>
        </main>

        <aside>
          <div className="card" style={{ padding: '24px', position: 'sticky', top: '24px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Recent Payments</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {payments.length > 0 ? (
                payments.map((p) => (
                  <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'var(--background)', borderRadius: 'var(--radius)' }}>
                    <div>
                      <p style={{ color: 'var(--text)', fontSize: '14px', margin: 0 }}>{p.plan_name || 'Membership Payment'}</p>
                      <span style={{ color: 'var(--muted)', fontSize: '12px' }}>{p.created_at ? new Date(p.created_at).toLocaleDateString() : ''}</span>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <p style={{ color: 'var(--text)', fontWeight: '600', margin: 0 }}>{p.amount || 'KES 0'}</p>
                      <Badge variant={p.status === 'completed' ? 'success' : p.status === 'pending' ? 'warning' : 'error'} style={{ fontSize: '10px' }}>
                        {p.status}
                      </Badge>
                    </div>
                  </div>
                ))
              ) : (
                <p style={{ color: 'var(--muted)', textAlign: 'center', fontSize: '14px' }}>No payment history.</p>
              )}
            </div>
          </div>

          {!isActive && (
            <div className="card" style={{ marginTop: '24px', padding: '24px' }}>
              <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Upgrade Membership</h3>
              <p style={{ color: 'var(--muted)', fontSize: '14px', marginBottom: '16px' }}>
                Upgrade to unlock premium benefits and full access.
              </p>
              <Link to="/membership" className="btn btn-primary btn-lg" style={{ width: '100%' }}>
                View Plans
              </Link>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};

export default MembershipStatus;
