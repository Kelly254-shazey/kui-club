import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import groupService from './groupService';
import Loading from '../../components/common/Loading';
import Badge from '../../components/common/Badge';

const GroupDetails = () => {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [group, setGroup] = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [joinLoading, setJoinLoading] = useState(false);

  useEffect(() => {
    const loadGroup = async () => {
      try {
        const [groupRes, membersRes] = await Promise.all([
          groupService.detail(id),
          groupService.members(id),
        ]);
        setGroup(groupRes.data.data || groupRes.data);
        setMembers(membersRes.data.data || membersRes.data);
      } catch {
        setError('Failed to load group.');
      } finally {
        setLoading(false);
      }
    };

    loadGroup();
  }, [id]);

  const isOwner = user && group?.owner_id === user.id;
  const isMember = group?.members?.some?.((m) => m.id === user?.id) || group?.is_member || false;

  const handleJoinLeave = async () => {
    if (!isAuthenticated) return;
    setJoinLoading(true);
    try {
      if (isMember) {
        await groupService.leave(id);
        setGroup((prev) => ({ ...prev, is_member: false }));
        setMembers((prev) => prev.filter((m) => m.id !== user?.id));
      } else {
        await groupService.join(id);
        setGroup((prev) => ({ ...prev, is_member: true }));
      }
    } catch {
      setError('Failed to update group membership.');
    } finally {
      setJoinLoading(false);
    }
  };

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this group?')) {
      try {
        await groupService.delete(id);
        navigate('/groups');
      } catch {
        setError('Failed to delete group.');
      }
    }
  };

  if (loading) return <Loading text="Loading group..." />;

  if (error) return (
    <div style={{ textAlign: 'center', padding: '48px' }}>
      <div className="error-message" style={{ display: 'inline-block' }}>{error}</div>
      <Link to="/groups" className="btn btn-primary" style={{ marginTop: '16px' }}>
        Back to Groups
      </Link>
    </div>
  );

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <span className="section-label">Groups</span>
            <h1>{group.name}</h1>
            <p style={{ color: 'var(--muted)' }}>{group.description || 'No description available.'}</p>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            {isAuthenticated ? (
              <>
                {isOwner ? (
                  <>
                    <Link to={`/groups/${id}/edit`} className="btn btn-outline btn-lg" style={{ width: 'auto', padding: '10px 24px' }}>
                      Edit
                    </Link>
                    <button className="btn btn-danger btn-lg" onClick={handleDelete} style={{ width: 'auto', padding: '10px 24px' }}>
                      Delete
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={handleJoinLeave}
                      disabled={joinLoading}
                      className={`btn ${isMember ? 'btn-outline' : 'btn-primary'} btn-lg`}
                      style={{ width: 'auto', padding: '10px 24px' }}
                    >
                      {joinLoading ? '...' : isMember ? 'Leave Group' : 'Join Group'}
                    </button>
                  </>
                )}
              </>
            ) : (
              <Link to="/login" className="btn btn-primary btn-lg" style={{ width: 'auto', padding: '10px 24px' }}>
                Join Group
              </Link>
            )}
            <Link to="/groups" className="btn btn-outline btn-lg" style={{ width: 'auto', padding: '10px 24px' }}>
              Back
            </Link>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px', marginTop: '24px' }}>
        <main>
          <div className="card" style={{ padding: '32px', marginBottom: '24px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>About</h3>
            <p style={{ color: 'var(--text)', lineHeight: '1.8' }}>{group.description || 'No description available.'}</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px', marginTop: '24px' }}>
              <div>
                <p style={{ color: 'var(--muted)', fontSize: '13px', textTransform: 'uppercase', fontWeight: '600' }}>Owner</p>
                <p style={{ color: 'var(--text)' }}>{group.owner_name || 'Unknown'}</p>
              </div>
              <div>
                <p style={{ color: 'var(--muted)', fontSize: '13px', textTransform: 'uppercase', fontWeight: '600' }}>Members</p>
                <p style={{ color: 'var(--text)' }}>{members.length}</p>
              </div>
              <div>
                <p style={{ color: 'var(--muted)', fontSize: '13px', textTransform: 'uppercase', fontWeight: '600' }}>Created</p>
                <p style={{ color: 'var(--text)' }}>{group.created_at ? new Date(group.created_at).toLocaleDateString() : 'N/A'}</p>
              </div>
              <div>
                <p style={{ color: 'var(--muted)', fontSize: '13px', textTransform: 'uppercase', fontWeight: '600' }}>Your Status</p>
                <Badge variant={isMember ? 'success' : 'primary'} style={{ fontSize: '11px' }}>
                  {isMember ? 'Member' : 'Not joined'}
                </Badge>
              </div>
            </div>
          </div>

          <div className="card" style={{ padding: '32px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Group Discussions</h3>
            <p style={{ color: 'var(--muted)', textAlign: 'center', padding: '32px 0' }}>
              Discussions coming soon. Start a conversation with group members.
            </p>
          </div>
        </main>

        <aside>
          <div className="card" style={{ padding: '24px', position: 'sticky', top: '24px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Members ({members.length})</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {members.length > 0 ? (
                members.map((m) => (
                  <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '8px', background: 'var(--background)', borderRadius: 'var(--radius)' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', color: 'var(--primary)' }}>
                      {(m.first_name || m.name || 'U').charAt(0).toUpperCase()}
                    </div>
                    <span style={{ color: 'var(--text)', fontSize: '14px' }}>{m.first_name || m.name || 'Member'}</span>
                    {m.id === user?.id && <span style={{ color: 'var(--muted)', fontSize: '11px', marginLeft: 'auto' }}>You</span>}
                    {isOwner && m.id !== user?.id && group?.owner_id !== m.id && (
                      <button className="btn btn-ghost btn-sm" style={{ padding: '4px 8px', color: 'var(--error)' }}>Remove</button>
                    )}
                  </div>
                ))
              ) : (
                <p style={{ color: 'var(--muted)', textAlign: 'center', fontSize: '14px' }}>No members yet.</p>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default GroupDetails;
