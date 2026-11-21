import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import eventService from './eventService';
import Loading from '../../components/common/Loading';
import Badge from '../../components/common/Badge';

const EVENT_TYPES = ['Workshop', 'Hackathon', 'Talk', 'Competition', 'Social'];

const EventListing = () => {
  const { user, isAuthenticated } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('upcoming');
  const [typeFilter, setTypeFilter] = useState('');

  useEffect(() => {
    const loadEvents = async () => {
      try {
        const response = await eventService.list();
        setEvents(response.data.data || response.data);
      } catch {
        setError('Failed to load events.');
      } finally {
        setLoading(false);
      }
    };

    loadEvents();
  }, []);

  const filteredEvents = events.filter((e) => {
    const now = new Date();
    const eventDate = new Date(e.date);
    const isUpcoming = eventDate >= now;
    const matchesStatus = filter === 'upcoming' ? isUpcoming : !isUpcoming;
    const matchesType = !typeFilter || e.type === typeFilter;
    return matchesStatus && matchesType;
  });

  const canCreate = user && ['member', 'trusted_contributor', 'administrator'].includes(user.role);

  const handleRSVP = async (id, currentlyRegistered) => {
    if (!isAuthenticated) return;
    try {
      if (currentlyRegistered) {
        await eventService.cancelRegistration(id);
        setEvents((prev) => prev.map((e) => e.id === id ? { ...e, is_registered: false, attendee_count: Math.max(0, (e.attendee_count || 0) - 1) } : e));
      } else {
        await eventService.register(id);
        setEvents((prev) => prev.map((e) => e.id === id ? { ...e, is_registered: true, attendee_count: (e.attendee_count || 0) + 1 } : e));
      }
    } catch {
      setError('Failed to update RSVP.');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <span className="section-label">Events</span>
            <h1>Club Events</h1>
            <p>Workshops, hackathons, tech talks, and competitions. Join us to learn and network!</p>
          </div>
          {canCreate && (
            <Link to="/events/create" className="btn btn-primary">
              Create Event
            </Link>
          )}
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="card" style={{ padding: '16px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
          {['upcoming', 'past'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`btn ${filter === f ? 'btn-primary' : 'btn-outline'} btn-sm`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
          <button
            onClick={() => setTypeFilter('')}
            className={`btn btn-ghost btn-sm ${!typeFilter ? 'btn-primary' : ''}`}
          >
            All Types
          </button>
          {EVENT_TYPES.map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`btn btn-ghost btn-sm ${typeFilter === t ? 'btn-primary' : ''}`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <Loading text="Loading events..." />
      ) : filteredEvents.length === 0 ? (
        <div className="empty-state" style={{ padding: '64px 24px' }}>
          <h3>No events found</h3>
          <p>No {filter} events at the moment. Check back later!</p>
          {canCreate && (
            <Link to="/events/create" className="btn btn-primary" style={{ marginTop: '16px' }}>
              Create Event
            </Link>
          )}
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '16px' }}>
          {filteredEvents.map((event) => {
            const eventDate = new Date(event.date);
            const isRegistered = event.is_registered;
            return (
              <div key={event.id} className="card" style={{ padding: '24px', display: 'flex', gap: '24px', alignItems: 'flex-start' }}>
                <div style={{ background: 'var(--primary-light)', color: 'var(--primary)', borderRadius: 'var(--radius-lg)', padding: '24px', textAlign: 'center', minWidth: '100px' }}>
                  <div style={{ fontSize: '28px', fontWeight: '700' }}>
                    {eventDate.getDate()}
                  </div>
                  <div style={{ fontSize: '12px', fontWeight: '600', textTransform: 'uppercase' }}>
                    {eventDate.toLocaleString('default', { month: 'short' })}
                  </div>
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                    <h3 style={{ color: 'var(--text)' }}>{event.title}</h3>
                    <Badge variant="primary" style={{ fontSize: '11px' }}>
                      {event.type}
                    </Badge>
                  </div>
                  <div style={{ display: 'flex', gap: '24px', color: 'var(--muted)', fontSize: '14px', marginBottom: '12px', flexWrap: 'wrap' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="10"></circle>
                        <polyline points="12 6 12 12 16 14"></polyline>
                      </svg>
                      {event.time}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                        <circle cx="12" cy="10" r="3"></circle>
                      </svg>
                      {event.location}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                        <circle cx="9" cy="7" r="4" />
                        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                      </svg>
                      {event.attendee_count || 0} attending
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    {isAuthenticated ? (
                      <button
                        onClick={() => handleRSVP(event.id, isRegistered)}
                        className={`btn ${isRegistered ? 'btn-outline' : 'btn-primary'} btn-sm`}
                      >
                        {isRegistered ? 'Cancel RSVP' : 'RSVP'}
                      </button>
                    ) : (
                      <Link to="/login" className="btn btn-outline btn-sm">RSVP</Link>
                    )}
                    <Link to={`/events/${event.id}`} className="btn btn-outline btn-sm">View Details</Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default EventListing;
