import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import eventService from './eventService';

const EVENT_TYPES = ['Workshop', 'Hackathon', 'Talk', 'Competition', 'Social'];

const EventForm = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams();
  const [isEditMode] = useState(!!id);
  const [formData, setFormData] = useState({
    title: '',
    type: 'Workshop',
    date: '',
    time: '',
    location: '',
    description: '',
  });
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (id) {
      const loadEvent = async () => {
        try {
          const response = await eventService.detail(id);
          const event = response.data.data || response.data;
          const eventDate = new Date(event.date);
          setFormData({
            title: event.title || '',
            type: event.type || 'Workshop',
            date: eventDate.toISOString().split('T')[0] || '',
            time: event.time || '',
            location: event.location || '',
            description: event.description || '',
          });
        } catch {
          setError('Failed to load event for editing.');
        }
      };
      loadEvent();
    }
  }, [id]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!formData.title) {
      setError('Event title is required.');
      return;
    }

    if (!formData.date) {
      setError('Event date is required.');
      return;
    }

    if (!formData.time) {
      setError('Event time is required.');
      return;
    }

    if (!formData.location) {
      setError('Event location is required.');
      return;
    }

    setCreating(true);

    try {
      if (isEditMode && id) {
        await eventService.update(id, formData);
        setMessage('Event updated successfully.');
      } else {
        await eventService.create(formData);
        setMessage('Event created successfully.');
      }
      setCreating(false);
      setTimeout(() => navigate('/events'), 1500);
    } catch {
      setError(isEditMode ? 'Update failed. Please try again.' : 'Create failed. Please try again.');
      setCreating(false);
    }
  };

  const canCreate = user && ['member', 'trusted_contributor', 'administrator'].includes(user.role);

  if (!canCreate) {
    return (
      <div style={{ textAlign: 'center', padding: '64px 24px' }}>
        <div className="error-message" style={{ display: 'inline-block', marginBottom: '24px' }}>
          Event creation not available for your role.
        </div>
        <Link to="/events" className="btn btn-primary">
          Back to Events
        </Link>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto', padding: '32px' }}>
      <div className="page-header" style={{ marginBottom: '24px' }}>
        <Link to="/events" className="btn btn-outline btn-sm" style={{ marginBottom: '16px', display: 'inline-block' }}>
          Back to Events
        </Link>
        <span className="section-label">Events</span>
        <h1>{isEditMode ? 'Edit Event' : 'Create Event'}</h1>
        <p>{isEditMode ? 'Update your event details.' : 'Create a new club event for the community.'}</p>
      </div>

      {error && <div className="error-message">{error}</div>}
      {message && <div className="success-message">{message}</div>}

      <div className="card" style={{ padding: '32px' }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="input-group">
            <label className="input-label">Event Title <span className="required">*</span></label>
            <input
              type="text"
              name="title"
              className="input"
              placeholder="e.g., React Workshop: Hooks Deep Dive"
              value={formData.title}
              onChange={handleChange}
              required
            />
          </div>

          <div className="input-group">
            <label className="input-label">Event Type <span className="required">*</span></label>
            <select name="type" className="input" value={formData.type} onChange={handleChange} required>
              {EVENT_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="input-group">
              <label className="input-label">Date <span className="required">*</span></label>
              <input
                type="date"
                name="date"
                className="input"
                value={formData.date}
                onChange={handleChange}
                required
              />
            </div>
            <div className="input-group">
              <label className="input-label">Time <span className="required">*</span></label>
              <input
                type="time"
                name="time"
                className="input"
                value={formData.time}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="input-group">
            <label className="input-label">Location <span className="required">*</span></label>
            <input
              type="text"
              name="location"
              className="input"
              placeholder="e.g., Computer Lab 3"
              value={formData.location}
              onChange={handleChange}
              required
            />
          </div>

          <div className="input-group">
            <label className="input-label">Description</label>
            <textarea
              name="description"
              className="input"
              rows={5}
              placeholder="Describe what this event is about..."
              value={formData.description}
              onChange={handleChange}
            />
          </div>

          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={creating}
              style={{ flex: 1 }}
            >
              {creating ? (isEditMode ? 'Updating...' : 'Creating...') : isEditMode ? 'Update Event' : 'Create Event'}
            </button>
            <Link to="/events" className="btn btn-outline btn-lg" style={{ flex: 1, textAlign: 'center' }}>
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EventForm;
