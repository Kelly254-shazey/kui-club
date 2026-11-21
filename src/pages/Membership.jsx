export default function Membership() {
  const plans = [
    { name: 'Student Member', price: 'Free', period: '/year', features: ['Access to all workshops', 'Join interest groups', 'Participate in hackathons', 'Community Discord access', 'Project showcase opportunities'], cta: 'Join Free', variant: 'outline' },
    { name: 'Premium Member', price: 'KES 1,500', period: '/year', features: ['All Student benefits', 'Priority event registration', '1-on-1 mentorship sessions', 'Exclusive resource library', 'Certificate of participation', 'Job board access'], cta: 'Upgrade', variant: 'primary', popular: true },
    { name: 'Corporate Partner', price: 'Custom', period: '', features: ['Custom workshop delivery', 'Direct talent pipeline', 'Brand visibility at events', 'Speaking opportunities', 'Co-branded hackathons', 'Annual impact report'], cta: 'Contact Us', variant: 'secondary' },
  ];

  return (
    <div>
      <div className="section-heading">
        <span>Membership</span>
        <h1>Join KUI Computing Club</h1>
        <p>Choose a membership plan that fits your goals. All plans include access to our vibrant community.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px', alignItems: 'start' }}>
        {plans.map((plan) => (
          <div key={plan.name} className="card" style={{ padding: '32px', display: 'flex', flexDirection: 'column', position: 'relative', border: plan.popular ? '2px solid var(--gold)' : '1px solid var(--border)' }}>
            {plan.popular && (
              <div style={{ position: 'absolute', top: '-12px', left: '50%', transform: 'translateX(-50%)', background: 'var(--gold)', color: 'var(--white)', padding: '4px 16px', borderRadius: '20px', fontSize: '12px', fontWeight: '600' }}>
                Most Popular
              </div>
            )}
            <h3 style={{ marginBottom: '8px', color: 'var(--text)' }}>{plan.name}</h3>
            <div style={{ marginBottom: '8px' }}>
              <span style={{ fontSize: '36px', fontWeight: '700', color: 'var(--text)' }}>{plan.price}</span>
              <span style={{ color: 'var(--muted)' }}>{plan.period}</span>
            </div>
            <ul style={{ listStyle: 'none', marginBottom: '24px', flex: 1 }}>
              {plan.features.map((feature) => (
                <li key={feature} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 0', color: 'var(--text)', fontSize: '14px' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2.5" style={{ flexShrink: 0 }}>
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                  {feature}
                </li>
              ))}
            </ul>
            <button className={`btn btn-${plan.variant} btn-lg`} style={{ width: '100%' }}>
              {plan.cta}
            </button>
          </div>
        ))}
      </div>

      <div className="card" style={{ marginTop: '48px', padding: '48px' }}>
        <h2 style={{ marginBottom: '16px', color: 'var(--text)', textAlign: 'center' }}>Ready to Get Involved?</h2>
        <p style={{ color: 'var(--muted)', textAlign: 'center', marginBottom: '32px', maxWidth: '600px', margin: '0 auto 32px' }}>
          Membership is open to all Kibabii University students. Join us to start learning, building, and innovating together.
        </p>
        <div style={{ textAlign: 'center' }}>
          <button className="btn btn-primary btn-lg">Apply for Membership</button>
        </div>
      </div>
    </div>
  );
}