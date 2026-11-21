import { useAuth } from '../hooks/useAuth';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const { user } = useAuth();

  const stats = [
    { label: 'Projects Joined', value: '3', icon: '📁' },
    { label: 'Events Attended', value: '7', icon: '📅' },
    { label: 'Questions Asked', value: '12', icon: '❓' },
    { label: 'Badges Earned', value: '5', icon: '🏆' },
  ];

  const recentActivity = [
    { action: 'Joined project', target: 'Campus Navigation App', time: '2 days ago' },
    { action: 'RSVP\'d to', target: 'React Workshop: Hooks Deep Dive', time: '5 days ago' },
    { action: 'Answered question', target: 'MongoDB aggregation pipeline optimization', time: '1 week ago' },
    { action: 'Earned badge', target: 'First Project Contribution', time: '2 weeks ago' },
  ];

  const upcomingEvents = [
    { title: 'React Workshop: Hooks Deep Dive', date: 'Nov 25, 2026', time: '2:00 PM' },
    { title: 'Hackathon 2026: EdTech Solutions', date: 'Dec 5, 2026', time: '9:00 AM' },
  ];

  return (
    <div>
      <div className="page-header">
        <span className="section-label">Dashboard</span>
        <h1>Welcome back, {user?.display_name || user?.first_name || 'Member'}!</h1>
        <p>Here's what's happening with your account and the club.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '24px', marginBottom: '48px' }}>
        {stats.map((stat) => (
          <div key={stat.label} className="card" style={{ padding: '24px', textAlign: 'center' }}>
            <div style={{ fontSize: '36px', marginBottom: '8px' }}>{stat.icon}</div>
            <div style={{ fontSize: '32px', fontWeight: '700', color: 'var(--primary)' }}>{stat.value}</div>
            <div style={{ color: 'var(--muted)', fontSize: '14px' }}>{stat.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        <div className="card">
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0, fontSize: '16px' }}>Recent Activity</h3>
            <Link to="/activity" className="btn btn-ghost btn-sm">View All</Link>
          </div>
          <div className="card-body" style={{ padding: '16px 24px 24px' }}>
            {recentActivity.length === 0 ? (
              <div className="empty-state" style={{ padding: '32px' }}>
                <p style={{ color: 'var(--muted)' }}>No recent activity</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {recentActivity.map((activity, i) => (
                  <div key={i} style={{ display: 'flex', gap: '12px', paddingBottom: '16px', borderBottom: i < recentActivity.length - 1 ? '1px solid var(--border)' : 'none' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--primary)', marginTop: '6px', flexShrink: 0 }} />
                    <div style={{ flex: 1 }}>
                      <p style={{ margin: 0, color: 'var(--text)', fontSize: '14px' }}>
                        <strong>{activity.action}</strong> {activity.target}
                      </p>
                      <p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: '12px' }}>{activity.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0, fontSize: '16px' }}>Upcoming Events</h3>
            <Link to="/events" className="btn btn-ghost btn-sm">View All</Link>
          </div>
          <div className="card-body" style={{ padding: '16px 24px 24px' }}>
            {upcomingEvents.length === 0 ? (
              <div className="empty-state" style={{ padding: '32px' }}>
                <p style={{ color: 'var(--muted)' }}>No upcoming events</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {upcomingEvents.map((event) => (
                  <div key={event.title} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px' }}>
                    <div>
                      <p style={{ margin: '0 0 4px', color: 'var(--text)', fontWeight: '500' }}>{event.title}</p>
                      <p style={{ margin: 0, color: 'var(--muted)', fontSize: '14px' }}>
                        {event.date} at {event.time}
                      </p>
                    </div>
                    <Link to="/events" className="btn btn-outline btn-sm">RSVP</Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div style={{ marginTop: '48px' }}>
        <div className="page-header">
          <span className="section-label">Quick Actions</span>
          <h2>Get Involved</h2>
        </div>
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
          <Link to="/projects" className="btn btn-primary">Browse Projects</Link>
          <Link to="/ideas" className="btn btn-outline">Submit Idea</Link>
          <Link to="/groups" className="btn btn-outline">Join a Group</Link>
          <Link to="/questions" className="btn btn-outline">Ask a Question</Link>
          <Link to="/events" className="btn btn-secondary">View Events</Link>
        </div>
      </div>
    </div>
  );
}