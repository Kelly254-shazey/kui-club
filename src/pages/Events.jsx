import { useState } from 'react';

export default function Events() {
  const [filter, setFilter] = useState('upcoming');

  const events = [
    { title: 'React Workshop: Hooks Deep Dive', date: '2026-11-25', time: '14:00', location: 'Computer Lab 3', type: 'Workshop', status: 'upcoming', attendees: 23 },
    { title: 'Hackathon 2026: EdTech Solutions', date: '2026-12-05', time: '09:00', location: 'Main Hall', type: 'Hackathon', status: 'upcoming', attendees: 67 },
    { title: 'Git & GitHub Masterclass', date: '2026-11-15', time: '10:00', location: 'Online', type: 'Workshop', status: 'past', attendees: 45 },
    { title: 'Tech Talk: Career in AI/ML', date: '2026-11-08', time: '15:00', location: 'Lecture Theater', type: 'Talk', status: 'past', attendees: 89 },
    { title: 'Year-End Coding Competition', date: '2026-12-20', time: '13:00', location: 'Computer Lab 1', type: 'Competition', status: 'upcoming', attendees: 12 },
  ];

  const filteredEvents = events.filter(e => e.status === filter);

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <span className="section-label">Events</span>
            <h1>Club Events</h1>
            <p>Workshops, hackathons, tech talks, and competitions. Join us to learn and network!</p>
          </div>
          <button className="btn btn-primary">Create Event</button>
        </div>
      </div>

      <div className="card" style={{ padding: '16px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {['upcoming', 'past'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`btn ${filter === f ? 'btn-primary' : 'btn-outline'} btn-sm`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {filteredEvents.length === 0 ? (
        <div className="empty-state">
          <h3>No events found</h3>
          <p>No {filter} events at the moment. Check back later!</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '16px' }}>
          {filteredEvents.map((event) => (
            <div key={event.title} className="card" style={{ padding: '24px', display: 'flex', gap: '24px', alignItems: 'flex-start' }}>
              <div style={{ background: 'var(--primary-light)', color: 'var(--primary)', borderRadius: 'var(--radius-lg)', padding: '24px', textAlign: 'center', minWidth: '100px' }}>
                <div style={{ fontSize: '28px', fontWeight: '700' }}>
                  {new Date(event.date).getDate()}
                </div>
                <div style={{ fontSize: '12px', fontWeight: '600', textTransform: 'uppercase' }}>
                  {new Date(event.date).toLocaleString('default', { month: 'short' })}
                </div>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                  <h3 style={{ color: 'var(--text)' }}>{event.title}</h3>
                  <span className={`badge ${event.type === 'Workshop' ? 'badge-primary' : event.type === 'Hackathon' ? 'badge-success' : event.type === 'Talk' ? 'badge-warning' : 'badge-error'}`}>
                    {event.type}
                  </span>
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
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                      <circle cx="9" cy="7" r="4"></circle>
                      <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                      <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                    </svg>
                    {event.attendees} attending
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="btn btn-primary btn-sm">RSVP</button>
                  <button className="btn btn-outline btn-sm">View Details</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}