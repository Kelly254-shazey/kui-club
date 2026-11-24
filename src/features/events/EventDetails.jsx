import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import eventService from './eventService';
import Loading from '../../components/common/Loading';
import Badge from '../../components/common/Badge';

const EventDetails = () => {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rsvpLoading, setRsvpLoading] = useState(false);
  const [eventDate, setEventDate] = useState(null);
  const [isUpcoming, setIsUpcoming] = useState(false);

  useEffect(() => {
    const loadEvent = async () => {
      try {
        const response = await eventService.detail(id);
        const eventData = response.data.data || response.data;
        setEvent(eventData);
        const date = eventData?.date ? new Date(eventData.date) : null;
        setEventDate(date);
        setIsUpcoming(date ? date >= new Date() : false);
      } catch {
        setError('Failed to load event.');
      } finally {
        setLoading(false);
      }
    };

    loadEvent();
  }, [id]);

  const isOwner = user && event?.organizer_id === user.id;
  const isRegistered = event?.is_registered || false;

  const handleRSVP = async () => {
    if (!isAuthenticated) return;
    setRsvpLoading(true);
    try {
      if (isRegistered) {
        await eventService.cancelRegistration(id);
        setEvent((prev) => ({ ...prev, is_registered: false }));
      } else {
        await eventService.register(id);
        setEvent((prev) => ({ ...prev, is_registered: true }));
      }
    } catch {
      setError('Failed to update RSVP.');
    } finally {
      setRsvpLoading(false);
    }
  };

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this event?')) {
      try {
        await eventService.delete(id);
        navigate('/events');
      } catch {
        setError('Failed to delete event.');
      }
    }
  };

  if (loading) return <Loading text="Loading event..." />;

  if (error) return (
    <div style={{ textAlign: 'center', padding: '48px' }}>
      <div className="error-message" style={{ display: 'inline-block' }}>{error}</div>
      <Link to="/events" className="btn btn-primary" style={{ marginTop: '16px' }}>
        Back to Events
      </Link>
    </div>
  );

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <Badge variant="primary" style={{ fontSize: '11px', marginBottom: '8px', display: 'block' }}>
              {event.type}
            </Badge>
            <h1>{event.title}</h1>
            <p style={{ color: 'var(--muted)' }}>
              {eventDate ? eventDate.toLocaleDateString() : 'TBD'} &bull; {event.time} &bull; {event.location}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            {isAuthenticated ? (
              <>
                {isOwner ? (
                  <>
                    <Link to={`/events/${id}/edit`} className="btn btn-outline btn-lg" style={{ width: 'auto', padding: '10px 24px' }}>
                      Edit
                    </Link>
                    <button className="btn btn-danger btn-lg" onClick={handleDelete} style={{ width: 'auto', padding: '10px 24px' }}>
                      Delete
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={handleRSVP}
                      disabled={rsvpLoading}
                      className={`btn ${isRegistered ? 'btn-outline' : 'btn-primary'} btn-lg`}
                      style={{ width: 'auto', padding: '10px 24px' }}
                    >
                      {rsvpLoading ? '...' : isRegistered ? 'Cancel RSVP' : 'RSVP'}
                    </button>
                  </>
                )}
              </>
            ) : (
              <Link to="/login" className="btn btn-primary btn-lg" style={{ width: 'auto', padding: '10px 24px' }}>
                RSVP
              </Link>
            )}
            <Link to="/events" className="btn btn-outline btn-lg" style={{ width: 'auto', padding: '10px 24px' }}>
              Back
            </Link>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px', marginTop: '24px' }}>
        <main>
          <div className="card" style={{ padding: '32px', marginBottom: '24px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Description</h3>
            <p style={{ color: 'var(--text)', lineHeight: '1.8', whiteSpace: 'pre-wrap' }}>{event.description || 'No description available.'}</p>
          </div>

          <div className="card" style={{ padding: '32px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Event Details</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
              <div>
                <p style={{ color: 'var(--muted)', fontSize: '13px', textTransform: 'uppercase', fontWeight: '600' }}>Date</p>
                <p style={{ color: 'var(--text)' }}>{eventDate ? eventDate.toLocaleDateString() : 'TBD'}</p>
              </div>
              <div>
                <p style={{ color: 'var(--muted)', fontSize: '13px', textTransform: 'uppercase', fontWeight: '600' }}>Time</p>
                <p style={{ color: 'var(--text)' }}>{event.time}</p>
              </div>
              <div>
                <p style={{ color: 'var(--muted)', fontSize: '13px', textTransform: 'uppercase', fontWeight: '600' }}>Location</p>
                <p style={{ color: 'var(--text)' }}>{event.location}</p>
              </div>
              <div>
                <p style={{ color: 'var(--muted)', fontSize: '13px', textTransform: 'uppercase', fontWeight: '600' }}>Status</p>
                <Badge variant={isUpcoming ? 'success' : 'warning'} style={{ fontSize: '11px' }}>
                  {isUpcoming ? 'Upcoming' : 'Past'}
                </Badge>
              </div>
              <div>
                <p style={{ color: 'var(--muted)', fontSize: '13px', textTransform: 'uppercase', fontWeight: '600' }}>Attendees</p>
                <p style={{ color: 'var(--text)' }}>{event.attendee_count || 0}</p>
              </div>
              <div>
                <p style={{ color: 'var(--muted)', fontSize: '13px', textTransform: 'uppercase', fontWeight: '600' }}>Organizer</p>
                <p style={{ color: 'var(--text)' }}>{event.organizer_name || 'Unknown'}</p>
              </div>
            </div>
          </div>
        </main>

        <aside>
          <div className="card" style={{ padding: '24px', position: 'sticky', top: '24px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>RSVP</h3>
            {isAuthenticated ? (
              <>
                <button
                  onClick={handleRSVP}
                  disabled={rsvpLoading}
                  className={`btn ${isRegistered ? 'btn-outline' : 'btn-primary'} btn-lg`}
                  style={{ width: '100%', marginBottom: '12px' }}
                >
                  {rsvpLoading ? '...' : isRegistered ? 'Cancel RSVP' : 'RSVP'}
                </button>
                <span style={{ color: 'var(--muted)', fontSize: '13px' }}>
                  {isRegistered ? 'You are registered for this event.' : 'Not yet registered.'}
                </span>
              </>
            ) : (
              <div style={{ textAlign: 'center' }}>
                <p style={{ color: 'var(--muted)', fontSize: '13px', marginBottom: '12px' }}>Please log in to RSVP.</p>
                <Link to="/login" className="btn btn-primary btn-lg" style={{ width: '100%' }}>
                  Login
                </Link>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};

export default EventDetails;
