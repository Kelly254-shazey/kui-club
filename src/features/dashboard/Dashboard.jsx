import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import profileService from '../profiles/profileService';
import Loading from '../../components/common/Loading';
import Badge from '../../components/common/Badge';

const Dashboard = () => {
  const { user, isAuthenticated } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(isAuthenticated);
  const [error, setError] = useState('');

  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;

    const loadProfile = async () => {
      try {
        const response = await profileService.getProfile();
        setProfile(response.data.data || response.data);
      } catch {
        setError('Failed to load profile.');
      } finally {
        setLoading(false);
        setInitialized(true);
      }
    };

    if (!initialized) {
      loadProfile();
    }
  }, [isAuthenticated, initialized]);

  if (loading) return <Loading text="Loading dashboard..." />;

  const recentActivities = [
    { action: 'Uploaded resource', item: 'React Lecture Notes', time: '2 hours ago' },
    { action: 'Joined group', item: 'Web Development Group', time: '5 hours ago' },
    { action: 'Posted question', item: 'React Hooks best practices', time: '1 day ago' },
    { action: 'Registered for event', item: 'Hackathon 2026', time: '2 days ago' },
  ];

  const membershipStatus = user?.membership_status || 'inactive';
  const membershipBadge = membershipStatus === 'active' ? 'success' : 'warning';

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <span className="section-label">Dashboard</span>
            <h1>Welcome back, {user?.first_name || 'Student'}</h1>
            <p>Here's what's happening with your KUI Computing Club account.</p>
          </div>
          <div className="membership-card" style={{ padding: '16px 24px', background: 'var(--primary-light)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '12px', fontWeight: '600', color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '4px' }}>
              Membership Status
            </div>
            <div style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text)' }}>
              {membershipStatus.charAt(0).toUpperCase() + membershipStatus.slice(1)}
            </div>
            <Badge variant={membershipBadge} style={{ marginTop: '8px', fontSize: '11px' }}>
              {membershipStatus.charAt(0).toUpperCase() + membershipStatus.slice(1)}
            </Badge>
          </div>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px', marginBottom: '40px' }}>
        <div className="card" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <p style={{ color: 'var(--muted)', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: '600' }}>Profile Completion</p>
              <h2 style={{ color: 'var(--text)', marginTop: '8px' }}>{profile ? '85%' : '0%'}</h2>
            </div>
            <div style={{ fontSize: '32px' }}>👤</div>
          </div>
          <p style={{ color: 'var(--muted)', fontSize: '14px', marginTop: '16px' }}>
            Complete your profile to unlock all platform features.
          </p>
          <Link to="/profile/edit" className="btn btn-primary btn-sm" style={{ marginTop: '16px', width: '100%' }}>
            Edit Profile
          </Link>
        </div>

        <div className="card" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <p style={{ color: 'var(--muted)', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: '600' }}>My Resources</p>
              <h2 style={{ color: 'var(--text)', marginTop: '8px' }}>0</h2>
            </div>
            <div style={{ fontSize: '32px' }}>📚</div>
          </div>
          <p style={{ color: 'var(--muted)', fontSize: '14px', marginTop: '16px' }}>
            Academic resources you've uploaded or bookmarked.
          </p>
          <Link to="/resources" className="btn btn-outline btn-sm" style={{ marginTop: '16px', width: '100%' }}>
            Browse Resources
          </Link>
        </div>

        <div className="card" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <p style={{ color: 'var(--muted)', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: '600' }}>My Projects</p>
              <h2 style={{ color: 'var(--text)', marginTop: '8px' }}>0</h2>
            </div>
            <div style={{ fontSize: '32px' }}>🚀</div>
          </div>
          <p style={{ color: 'var(--muted)', fontSize: '14px', marginTop: '16px' }}>
            Projects you've created or are collaborating on.
          </p>
          <Link to="/projects" className="btn btn-outline btn-sm" style={{ marginTop: '16px', width: '100%' }}>
            Browse Projects
          </Link>
        </div>

        <div className="card" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <p style={{ color: 'var(--muted)', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: '600' }}>My Groups</p>
              <h2 style={{ color: 'var(--text)', marginTop: '8px' }}>0</h2>
            </div>
            <div style={{ fontSize: '32px' }}>👥</div>
          </div>
          <p style={{ color: 'var(--muted)', fontSize: '14px', marginTop: '16px' }}>
            Interest groups you've joined.
          </p>
          <Link to="/groups" className="btn btn-outline btn-sm" style={{ marginTop: '16px', width: '100%' }}>
            Browse Groups
          </Link>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px', marginBottom: '40px' }}>
        <div className="card" style={{ padding: '24px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h3 style={{ color: 'var(--text)' }}>Recent Activities</h3>
            <Link to="/dashboard/activities" className="btn btn-outline btn-sm">View All</Link>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {recentActivities.map((activity, index) => (
              <div key={index} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ color: 'var(--text)', fontWeight: '500' }}>{activity.action}</span>
                  <span style={{ color: 'var(--muted)', fontSize: '13px' }}>{activity.item}</span>
                </div>
                <span style={{ color: 'var(--muted)', fontSize: '12px' }}>{activity.time}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card" style={{ padding: '24px', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ color: 'var(--text)', marginBottom: '20px' }}>Quick Actions</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <Link to="/resources/upload" className="btn btn-primary btn-sm" style={{ width: '100%' }}>Upload Resource</Link>
            <Link to="/projects/create" className="btn btn-outline btn-sm" style={{ width: '100%' }}>Create Project</Link>
            <Link to="/ideas/create" className="btn btn-outline btn-sm" style={{ width: '100%' }}>Share Project Idea</Link>
            <Link to="/questions/ask" className="btn btn-outline btn-sm" style={{ width: '100%' }}>Ask a Question</Link>
            <Link to="/events" className="btn btn-outline btn-sm" style={{ width: '100%' }}>Register for Event</Link>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
        <div className="card" style={{ padding: '24px' }}>
          <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>My Collaborations</h3>
          <div className="empty-state" style={{ padding: '32px 20px' }}>
            <h4 style={{ color: 'var(--text)', marginBottom: '8px' }}>No active collaborations</h4>
            <p style={{ color: 'var(--muted)', fontSize: '14px', marginBottom: '16px' }}>
              You haven't joined any collaborations yet. Browse project ideas to find teammates.
            </p>
            <Link to="/ideas" className="btn btn-outline btn-sm">Browse Ideas</Link>
          </div>
        </div>

        <div className="card" style={{ padding: '24px' }}>
          <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>My Questions</h3>
          <div className="empty-state" style={{ padding: '32px 20px' }}>
            <h4 style={{ color: 'var(--text)', marginBottom: '8px' }}>No questions asked</h4>
            <p style={{ color: 'var(--muted)', fontSize: '14px', marginBottom: '16px' }}>
              Ask technical questions and get answers from the community.
            </p>
            <Link to="/questions/ask" className="btn btn-outline btn-sm">Ask a Question</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
