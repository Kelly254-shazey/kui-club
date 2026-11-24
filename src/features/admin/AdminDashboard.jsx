import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import adminService from './adminService';
import Loading from '../../components/common/Loading';
import Badge from '../../components/common/Badge';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadStats = async () => {
      try {
        const response = await adminService.dashboard();
        setStats(response.data.data || response.data);
      } catch {
        setError('Failed to load admin dashboard stats.');
      } finally {
        setLoading(false);
      }
    };

    loadStats();
  }, []);

  const recentUsers = stats?.recent_users || [];

  if (loading) return <Loading text="Loading admin dashboard..." />;

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <span className="section-label">Admin</span>
            <h1>Admin Dashboard</h1>
            <p>Manage users, content, and platform settings.</p>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <Link to="/admin/users" className="btn btn-outline btn-sm">Users</Link>
            <Link to="/admin/reports" className="btn btn-outline btn-sm">Reports</Link>
          </div>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '24px', marginBottom: '40px' }}>
        <div className="card" style={{ padding: '24px' }}>
          <p style={{ color: 'var(--muted)', fontSize: '13px', textTransform: 'uppercase', fontWeight: '600' }}>Total Users</p>
          <h2 style={{ color: 'var(--text)', marginTop: '8px' }}>{stats?.total_users || 0}</h2>
          <span style={{ color: 'var(--muted)', fontSize: '12px' }}>{stats?.new_users_today || 0} new today</span>
        </div>
        <div className="card" style={{ padding: '24px' }}>
          <p style={{ color: 'var(--muted)', fontSize: '13px', textTransform: 'uppercase', fontWeight: '600' }}>Active Members</p>
          <h2 style={{ color: 'var(--text)', marginTop: '8px' }}>{stats?.active_members || 0}</h2>
          <span style={{ color: 'var(--muted)', fontSize: '12px' }}>{stats?.membership_rate || 0}% rate</span>
        </div>
        <div className="card" style={{ padding: '24px' }}>
          <p style={{ color: 'var(--muted)', fontSize: '13px', textTransform: 'uppercase', fontWeight: '600' }}>Resources</p>
          <h2 style={{ color: 'var(--text)', marginTop: '8px' }}>{stats?.total_resources || 0}</h2>
          <span style={{ color: 'var(--muted)', fontSize: '12px' }}>{stats?.pending_resources || 0} pending</span>
        </div>
        <div className="card" style={{ padding: '24px' }}>
          <p style={{ color: 'var(--muted)', fontSize: '13px', textTransform: 'uppercase', fontWeight: '600' }}>Events</p>
          <h2 style={{ color: 'var(--text)', marginTop: '8px' }}>{stats?.total_events || 0}</h2>
          <span style={{ color: 'var(--muted)', fontSize: '12px' }}>{stats?.upcoming_events || 0} upcoming</span>
        </div>
        <div className="card" style={{ padding: '24px' }}>
          <p style={{ color: 'var(--muted)', fontSize: '13px', textTransform: 'uppercase', fontWeight: '600' }}>Reports</p>
          <h2 style={{ color: 'var(--text)', marginTop: '8px' }}>{stats?.total_reports || 0}</h2>
          <Badge variant="warning" style={{ fontSize: '11px', marginTop: '8px', display: 'inline-block' }}>
            {stats?.pending_reports || 0} pending
          </Badge>
        </div>
        <div className="card" style={{ padding: '24px' }}>
          <p style={{ color: 'var(--muted)', fontSize: '13px', textTransform: 'uppercase', fontWeight: '600' }}>Groups</p>
          <h2 style={{ color: 'var(--text)', marginTop: '8px' }}>{stats?.total_groups || 0}</h2>
          <span style={{ color: 'var(--muted)', fontSize: '12px' }}>{stats?.total_group_members || 0} members</span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px', marginBottom: '40px' }}>
        <div className="card" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ color: 'var(--text)' }}>Recent Users</h3>
            <Link to="/admin/users" className="btn btn-outline btn-sm">View All</Link>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {recentUsers.length > 0 ? (
              recentUsers.map((u) => (
                <div key={u.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'var(--background)', borderRadius: 'var(--radius)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)', fontWeight: 'bold' }}>
                      {(u.first_name || u.name || 'U').charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p style={{ color: 'var(--text)', fontSize: '14px', margin: 0 }}>{u.first_name || u.name || 'User'}</p>
                      <span style={{ color: 'var(--muted)', fontSize: '12px' }}>{u.email}</span>
                    </div>
                  </div>
                  <Badge variant="primary" style={{ fontSize: '10px' }}>
                    {u.role || 'student'}
                  </Badge>
                </div>
              ))
            ) : (
              <p style={{ color: 'var(--muted)', textAlign: 'center', padding: '24px 0' }}>No recent users.</p>
            )}
          </div>
        </div>

        <div className="card" style={{ padding: '24px' }}>
          <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Quick Actions</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <Link to="/admin/users" className="btn btn-primary btn-sm" style={{ width: '100%' }}>
              Manage Users
            </Link>
            <Link to="/admin/reports" className="btn btn-outline btn-sm" style={{ width: '100%' }}>
              Review Reports
            </Link>
            <Link to="/admin/settings" className="btn btn-outline btn-sm" style={{ width: '100%' }}>
              Platform Settings
            </Link>
            <Link to="/admin/roles" className="btn btn-outline btn-sm" style={{ width: '100%' }}>
              Roles & Permissions
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
