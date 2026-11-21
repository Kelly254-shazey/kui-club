import { useState, useEffect } from 'react';
import notificationService from './notificationService';
import Loading from '../../components/common/Loading';
import Badge from '../../components/common/Badge';

const NotificationListing = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    const loadNotifications = async () => {
      try {
        const response = await notificationService.list();
        setNotifications(response.data.data || response.data);
      } catch {
        setError('Failed to load notifications.');
      } finally {
        setLoading(false);
      }
    };

    loadNotifications();
  }, []);

  const filteredNotifications = notifications.filter((n) => {
    if (filter === 'unread') return !n.read;
    if (filter === 'read') return n.read;
    return true;
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkRead = async (id) => {
    try {
      await notificationService.markRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
    } catch {
      setError('Failed to mark notification as read.');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.readAll();
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, read: true }))
      );
    } catch {
      setError('Failed to mark all notifications as read.');
    }
  };

  const TYPE_ICONS = {
    system: '🔔',
    membership: '🎓',
    event: '📅',
    project: '🚀',
    idea: '💡',
    question: '❓',
    group: '👥',
    resource: '📚',
  };

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <span className="section-label">Notifications</span>
            <h1>Notifications</h1>
            <p>Stay updated with club activities, announcements, and reminders.</p>
          </div>
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="btn btn-outline btn-sm"
              style={{ padding: '6px 16px' }}
            >
              Mark all as read
            </button>
          )}
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="card" style={{ padding: '16px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => setFilter('all')}
            className={`btn btn-ghost btn-sm ${filter === 'all' ? 'btn-primary' : ''}`}
          >
            All ({notifications.length})
          </button>
          <button
            onClick={() => setFilter('unread')}
            className={`btn btn-ghost btn-sm ${filter === 'unread' ? 'btn-primary' : ''}`}
            style={{ color: unreadCount > 0 ? 'var(--primary)' : 'var(--muted)' }}
          >
            Unread ({unreadCount})
          </button>
          <button
            onClick={() => setFilter('read')}
            className={`btn btn-ghost btn-sm ${filter === 'read' ? 'btn-primary' : ''}`}
          >
            Read
          </button>
        </div>
      </div>

      {loading ? (
        <Loading text="Loading notifications..." />
      ) : filteredNotifications.length === 0 ? (
        <div className="empty-state" style={{ padding: '64px 24px' }}>
          <h3>No notifications</h3>
          <p>{filter === 'unread' ? 'You are all caught up!' : 'No notifications found.'}</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {filteredNotifications.map((n) => (
            <div key={n.id} className="card" style={{ padding: '20px', borderLeft: `4px solid ${n.read ? 'var(--border)' : 'var(--primary)'}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '20px' }}>{TYPE_ICONS[n.type] || '🔔'}</span>
                  <h4 style={{ color: 'var(--text)', margin: 0, fontSize: '16px' }}>{n.title}</h4>
                </div>
                <Badge variant={n.read ? 'secondary' : 'primary'} style={{ fontSize: '10px' }}>
                  {n.read ? 'Read' : 'New'}
                </Badge>
              </div>
              <p style={{ color: 'var(--muted)', fontSize: '14px', marginBottom: '12px', lineHeight: '1.6' }}>{n.content || n.message || ''}</p>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--muted)', fontSize: '12px' }}>
                  {n.created_at ? new Date(n.created_at).toLocaleDateString() : ''}
                </span>
                {!n.read && (
                  <button
                    onClick={() => handleMarkRead(n.id)}
                    className="btn btn-outline btn-sm"
                    style={{ padding: '4px 12px', fontSize: '12px' }}
                  >
                    Mark as read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default NotificationListing;
