import { useState } from 'react';

export default function Contact() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    alert('Thank you for your message! We\'ll get back to you soon.');
    setFormData({ name: '', email: '', subject: '', message: '' });
  };

  const contactInfo = [
    { icon: '📍', title: 'Visit Us', details: 'Kibabii University, Computing Department, Bungoma, Kenya' },
    { icon: '📧', title: 'Email Us', details: 'computingclub@kibabii.ac.ke' },
    { icon: '💬', title: 'Discord', details: 'discord.gg/kuicomputingclub' },
    { icon: '🐦', title: 'Twitter', details: '@KUIComputingClub' },
  ];

  return (
    <div>
      <div className="section-heading">
        <span>Contact</span>
        <h1>Get in Touch</h1>
        <p>Have questions? Want to collaborate? We'd love to hear from you.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px', marginBottom: '48px' }}>
        {contactInfo.map((item) => (
          <div key={item.title} className="card" style={{ padding: '32px', textAlign: 'center' }}>
            <div style={{ fontSize: '36px', marginBottom: '16px' }}>{item.icon}</div>
            <h3 style={{ marginBottom: '12px', color: 'var(--text)' }}>{item.title}</h3>
            <p style={{ color: 'var(--muted)' }}>{item.details}</p>
          </div>
        ))}
      </div>

      <div className="card" style={{ padding: '48px', maxWidth: '600px', margin: '0 auto' }}>
        <h2 style={{ marginBottom: '24px', color: 'var(--text)', textAlign: 'center' }}>Send Us a Message</h2>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="input-group">
            <label className="input-label">Full Name <span className="required">*</span></label>
            <input
              type="text"
              name="name"
              className="input"
              placeholder="Your name"
              value={formData.name}
              onChange={handleChange}
              required
            />
          </div>
          <div className="input-group">
            <label className="input-label">Email Address <span className="required">*</span></label>
            <input
              type="email"
              name="email"
              className="input"
              placeholder="you@example.com"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>
          <div className="input-group">
            <label className="input-label">Subject <span className="required">*</span></label>
            <select name="subject" className="input" value={formData.subject} onChange={handleChange} required>
              <option value="">Select a subject</option>
              <option value="general">General Inquiry</option>
              <option value="membership">Membership</option>
              <option value="partnership">Partnership/Sponsorship</option>
              <option value="event">Event Collaboration</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className="input-group">
            <label className="input-label">Message <span className="required">*</span></label>
            <textarea
              name="message"
              className="input"
              rows={5}
              placeholder="Your message..."
              value={formData.message}
              onChange={handleChange}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary btn-lg" style={{ alignSelf: 'flex-start' }}>
            Send Message
          </button>
        </form>
      </div>
    </div>
  );
}