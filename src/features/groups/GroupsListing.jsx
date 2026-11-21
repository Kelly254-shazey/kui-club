import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import groupService from './groupService';
import Loading from '../../components/common/Loading';
import Badge from '../../components/common/Badge';

const GroupsListing = () => {
  const { user, isAuthenticated } = useAuth();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const loadGroups = async () => {
      try {
        const response = await groupService.list();
        setGroups(response.data.data || response.data);
      } catch {
        setError('Failed to load groups.');
      } finally {
        setLoading(false);
      }
    };

    loadGroups();
  }, []);

  const filteredGroups = groups.filter((g) => {
    const matchesSearch =
      g.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      g.description?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  const canCreate = user && ['student', 'member', 'trusted_contributor', 'administrator'].includes(user.role);

  const handleJoin = async (id) => {
    if (!isAuthenticated) return;
    try {
      await groupService.join(id);
      setGroups((prev) => prev.map((g) => g.id === id ? { ...g, is_member: true, member_count: (g.member_count || 0) + 1 } : g));
    } catch {
      setError('Failed to join group.');
    }
  };

  const handleLeave = async (id) => {
    if (!isAuthenticated) return;
    try {
      await groupService.leave(id);
      setGroups((prev) => prev.map((g) => g.id === id ? { ...g, is_member: false, member_count: Math.max(0, (g.member_count || 0) - 1) } : g));
    } catch {
      setError('Failed to leave group.');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <span className="section-label">Groups</span>
            <h1>Interest Groups</h1>
            <p>Join specialized groups to dive deeper into specific technology areas.</p>
          </div>
          {canCreate && (
            <Link to="/groups/create" className="btn btn-primary">
              Create Group
            </Link>
          )}
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="input-group" style={{ maxWidth: '500px', margin: '24px auto' }}>
        <input
          type="text"
          className="input"
          placeholder="Search groups..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {loading ? (
        <Loading text="Loading groups..." />
      ) : filteredGroups.length === 0 ? (
        <div className="empty-state" style={{ padding: '64px 24px' }}>
          <h3>No groups found</h3>
          <p>Try adjusting your search.</p>
          {canCreate && (
            <Link to="/groups/create" className="btn btn-primary" style={{ marginTop: '16px' }}>
              Create Group
            </Link>
          )}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '24px' }}>
          {filteredGroups.map((group) => {
            const isMember = group.is_member;
            return (
              <div key={group.id} className="card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', height: '100%' }}>
                <div style={{ fontSize: '48px', marginBottom: '16px' }}>{group.icon || '👥'}</div>
                <h3 style={{ marginBottom: '8px', color: 'var(--text)' }}>{group.name}</h3>
                <p style={{ color: 'var(--muted)', fontSize: '14px', marginBottom: '16px', flex: 1 }}>{group.description || 'No description available.'}</p>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', color: 'var(--muted)', fontSize: '13px' }}>
                  <span>{group.member_count || 0} members</span>
                  <Badge variant={isMember ? 'success' : 'primary'} style={{ fontSize: '10px' }}>
                    {isMember ? 'Member' : 'Not joined'}
                  </Badge>
                </div>
                {isAuthenticated ? (
                  <button
                    onClick={() => (isMember ? handleLeave(group.id) : handleJoin(group.id))}
                    className={`btn ${isMember ? 'btn-outline' : 'btn-primary'}`}
                    style={{ width: '100%' }}
                  >
                    {isMember ? 'Leave Group' : 'Join Group'}
                  </button>
                ) : (
                  <Link to="/login" className="btn btn-outline" style={{ width: '100%' }}>
                    Join Group
                  </Link>
                )}
                <Link to={`/groups/${group.id}`} className="btn btn-outline btn-sm" style={{ marginTop: '12px', alignSelf: 'flex-start', width: 'auto' }}>
                  View Details
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default GroupsListing;
