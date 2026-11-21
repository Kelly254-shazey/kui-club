import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import adminService from './adminService';
import Loading from '../../components/common/Loading';
import Badge from '../../components/common/Badge';

const ROLES = ['student', 'member', 'trusted_contributor', 'group_leader', 'administrator'];

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [assigning, setAssigning] = useState({});

  useEffect(() => {
    const loadData = async () => {
      try {
        const usersRes = await adminService.users();
        setUsers(usersRes.data.data || usersRes.data);
      } catch {
        setError('Failed to load users.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.first_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.last_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  const handleAssignRole = async (userId, roleId) => {
    setAssigning((prev) => ({ ...prev, [userId]: true }));
    try {
      await adminService.assignRole(userId, roleId);
      setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, role: roleId } : u));
    } catch {
      setError('Failed to assign role.');
    } finally {
      setAssigning((prev) => ({ ...prev, [userId]: false }));
    }
  };

  const handleRevokeRole = async (userId, roleId) => {
    setAssigning((prev) => ({ ...prev, [userId]: true }));
    try {
      await adminService.revokeRole(userId, roleId);
      setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, role: 'student' } : u));
    } catch {
      setError('Failed to revoke role.');
    } finally {
      setAssigning((prev) => ({ ...prev, [userId]: false }));
    }
  };

  if (loading) return <Loading text="Loading users..." />;

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <span className="section-label">Admin</span>
            <h1>User Management</h1>
            <p>Manage club members and their roles.</p>
          </div>
          <Link to="/admin/dashboard" className="btn btn-outline btn-sm">Back to Dashboard</Link>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="input-group" style={{ maxWidth: '500px', marginBottom: '24px' }}>
        <input
          type="text"
          className="input"
          placeholder="Search users by name or email..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--border)' }}>
              <th style={{ padding: '12px', color: 'var(--muted)', fontSize: '12px', textTransform: 'uppercase' }}>Name</th>
              <th style={{ padding: '12px', color: 'var(--muted)', fontSize: '12px', textTransform: 'uppercase' }}>Email</th>
              <th style={{ padding: '12px', color: 'var(--muted)', fontSize: '12px', textTransform: 'uppercase' }}>Role</th>
              <th style={{ padding: '12px', color: 'var(--muted)', fontSize: '12px', textTransform: 'uppercase' }}>Status</th>
              <th style={{ padding: '12px', color: 'var(--muted)', fontSize: '12px', textTransform: 'uppercase' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.length > 0 ? (
              filteredUsers.map((u) => (
                <tr key={u.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '16px 12px', color: 'var(--text)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)', fontWeight: 'bold' }}>
                        {(u.first_name || u.name || 'U').charAt(0).toUpperCase()}
                      </div>
                      <span>{u.first_name || u.name || 'User'} {u.last_name || ''}</span>
                    </div>
                  </td>
                  <td style={{ padding: '16px 12px', color: 'var(--muted)', fontSize: '14px' }}>{u.email}</td>
                  <td style={{ padding: '16px 12px' }}>
                    <Badge variant="primary" style={{ fontSize: '11px' }}>
                      {u.role || 'student'}
                    </Badge>
                  </td>
                  <td style={{ padding: '16px 12px' }}>
                    <Badge variant="success" style={{ fontSize: '11px' }}>
                      {u.is_active !== false ? 'Active' : 'Inactive'}
                    </Badge>
                  </td>
                  <td style={{ padding: '16px 12px' }}>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {ROLES.map((role) => (
                        <button
                          key={role}
                          onClick={() => handleAssignRole(u.id, role)}
                          disabled={assigning[u.id]}
                          className={`btn btn-ghost btn-sm ${u.role === role ? 'btn-primary' : ''}`}
                          style={{ padding: '4px 10px', fontSize: '12px' }}
                        >
                          {assigning[u.id] ? '...' : role.charAt(0).toUpperCase() + role.slice(1)}
                        </button>
                      ))}
                      <button
                        onClick={() => handleRevokeRole(u.id, u.role)}
                        disabled={assigning[u.id]}
                        className="btn btn-ghost btn-sm"
                        style={{ padding: '4px 10px', fontSize: '12px', color: 'var(--error)' }}
                      >
                        Revoke
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} style={{ padding: '32px', textAlign: 'center', color: 'var(--muted)' }}>
                  No users found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminUsers;
