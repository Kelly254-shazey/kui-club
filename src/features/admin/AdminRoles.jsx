import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import adminService from './adminService';
import Loading from '../../components/common/Loading';
import Badge from '../../components/common/Badge';

const AdminRoles = () => {
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadData = async () => {
      try {
        const [rolesRes, permsRes] = await Promise.all([
          adminService.roles(),
          adminService.permissions(),
        ]);
        setRoles(rolesRes.data.data || rolesRes.data);
        setPermissions(permsRes.data.data || permsRes.data);
      } catch {
        setError('Failed to load roles and permissions.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  if (loading) return <Loading text="Loading roles..." />;

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <span className="section-label">Admin</span>
            <h1>Roles & Permissions</h1>
            <p>Manage system roles and permissions.</p>
          </div>
          <Link to="/admin/dashboard" className="btn btn-outline btn-sm">Back to Dashboard</Link>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px', marginTop: '24px' }}>
        <div className="card" style={{ padding: '24px' }}>
          <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Roles ({roles.length})</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {roles.length > 0 ? (
              roles.map((r) => (
                <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'var(--background)', borderRadius: 'var(--radius)' }}>
                  <span style={{ color: 'var(--text)', fontSize: '14px' }}>{r.name || r.role}</span>
                  <Badge variant="primary" style={{ fontSize: '10px' }}>
                    {r.name || r.role}
                  </Badge>
                </div>
              ))
            ) : (
              <p style={{ color: 'var(--muted)', textAlign: 'center', padding: '24px 0' }}>No roles found.</p>
            )}
          </div>
        </div>

        <div className="card" style={{ padding: '24px' }}>
          <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Permissions ({permissions.length})</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {permissions.length > 0 ? (
              permissions.map((p) => (
                <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'var(--background)', borderRadius: 'var(--radius)' }}>
                  <span style={{ color: 'var(--text)', fontSize: '14px' }}>{p.name || p.permission}</span>
                  <Badge variant="success" style={{ fontSize: '10px' }}>
                    {p.name || p.permission}
                  </Badge>
                </div>
              ))
            ) : (
              <p style={{ color: 'var(--muted)', textAlign: 'center', padding: '24px 0' }}>No permissions found.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminRoles;
