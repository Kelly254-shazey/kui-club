import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import membershipService from './membershipService';
import Loading from '../../components/common/Loading';

const MembershipListing = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [plans, setPlans] = useState([]);
  const [membershipStatus, setMembershipStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [subscribing, setSubscribing] = useState(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [plansRes, statusRes] = await Promise.all([
          membershipService.plans(),
          membershipService.status(),
        ]);
        setPlans(plansRes.data.data || plansRes.data);
        setMembershipStatus(statusRes.data.data || statusRes.data);
      } catch {
        setError('Failed to load membership data.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const handleSubscribe = async (plan) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setSubscribing(plan.id || plan.name);
    try {
      await membershipService.subscribe({ plan_id: plan.id || plan.name, plan_type: plan.name });
      setMembershipStatus((prev) => ({ ...prev, membership_status: 'active' }));
      setError('');
    } catch {
      setError('Failed to subscribe. Please try again.');
    } finally {
      setSubscribing(null);
    }
  };

  const isActive = membershipStatus?.membership_status === 'active';

  if (loading) return <Loading text="Loading membership plans..." />;

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <span className="section-label">Membership</span>
            <h1>Join KUI Computing Club</h1>
            <p>Choose a membership plan that fits your goals. All plans include access to our vibrant community.</p>
          </div>
          {isAuthenticated && !isActive && (
            <Link to="/membership/status" className="btn btn-outline btn-sm">
              My Membership Status
            </Link>
          )}
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      {isAuthenticated && isActive && (
        <div className="card" style={{ marginBottom: '24px', padding: '24px', background: 'var(--primary-light)', border: '1px solid var(--border)' }}>
          <h3 style={{ color: 'var(--primary-dark)', marginBottom: '8px' }}>Membership Active</h3>
          <p style={{ color: 'var(--primary-dark)', margin: 0 }}>
            Your membership is active. Enjoy full access to club resources and events.
          </p>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px', alignItems: 'start' }}>
        {plans.map((plan) => {
          const isPopular = plan.popular || plan.name === 'Premium Member';
          const isFree = plan.price === 'Free' || plan.price === '0' || plan.price === 0;
          return (
            <div key={plan.name} className="card" style={{ padding: '32px', display: 'flex', flexDirection: 'column', position: 'relative', border: isPopular ? '2px solid var(--gold)' : '1px solid var(--border)' }}>
              {isPopular && (
                <div style={{ position: 'absolute', top: '-12px', left: '50%', transform: 'translateX(-50%)', background: 'var(--gold)', color: 'var(--white)', padding: '4px 16px', borderRadius: '20px', fontSize: '12px', fontWeight: '600' }}>
                  Most Popular
                </div>
              )}
              <h3 style={{ marginBottom: '8px', color: 'var(--text)' }}>{plan.name}</h3>
              <div style={{ marginBottom: '8px' }}>
                <span style={{ fontSize: '36px', fontWeight: '700', color: 'var(--text)' }}>{plan.price}</span>
                <span style={{ color: 'var(--muted)' }}>{plan.period || '/year'}</span>
              </div>
              <ul style={{ listStyle: 'none', marginBottom: '24px', flex: 1 }}>
                {(plan.features || []).map((feature, idx) => (
                  <li key={idx} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 0', color: 'var(--text)', fontSize: '14px' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2.5" style={{ flexShrink: 0 }}>
                      <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                    {feature}
                  </li>
                ))}
              </ul>
              {isAuthenticated ? (
                isActive ? (
                  <button className="btn btn-outline btn-lg" disabled style={{ width: '100%' }}>
                    Active Member
                  </button>
                ) : (
                  <button
                    onClick={() => handleSubscribe(plan)}
                    disabled={subscribing === (plan.id || plan.name)}
                    className={`btn ${isFree ? 'btn-primary' : plan.variant || 'btn-outline'} btn-lg`}
                    style={{ width: '100%' }}
                  >
                    {subscribing === (plan.id || plan.name) ? 'Processing...' : plan.cta || 'Join'}
                  </button>
                )
              ) : (
                <Link to="/login" className="btn btn-outline btn-lg" style={{ width: '100%' }}>
                  {plan.cta || 'Join'}
                </Link>
              )}
            </div>
          );
        })}
      </div>

      <div className="card" style={{ marginTop: '48px', padding: '48px' }}>
        <h2 style={{ marginBottom: '16px', color: 'var(--text)', textAlign: 'center' }}>Ready to Get Involved?</h2>
        <p style={{ color: 'var(--muted)', textAlign: 'center', marginBottom: '32px', maxWidth: '600px', margin: '0 auto 32px' }}>
          Membership is open to all Kibabii University students. Join us to start learning, building, and innovating together.
        </p>
        <div style={{ textAlign: 'center' }}>
          {isAuthenticated ? (
            <Link to="/membership/status" className="btn btn-primary btn-lg">
              View My Membership
            </Link>
          ) : (
            <Link to="/login" className="btn btn-primary btn-lg">Apply for Membership</Link>
          )}
        </div>
      </div>
    </div>
  );
};

export default MembershipListing;
