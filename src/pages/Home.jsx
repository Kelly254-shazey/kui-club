import { Link } from 'react-router-dom';
import Badge from '../components/common/Badge';

const Home = () => {
  const latestProjects = [
    { title: 'Campus Navigation App', description: 'Mobile app for navigating Kibabii University campus.', tech: ['React Native', 'Firebase'], status: 'In Progress' },
    { title: 'Student Portfolio Platform', description: 'Web platform to showcase student projects.', tech: ['Next.js', 'Tailwind'], status: 'Planning' },
    { title: 'Automated Attendance System', description: 'QR code attendance tracking for events.', tech: ['React', 'Node.js'], status: 'Completed' },
  ];

  const latestResources = [
    { title: 'React Official Documentation', category: 'Frontend', type: 'Lecture Notes' },
    { title: 'Node.js Best Practices Guide', category: 'Backend', type: 'Tutorials' },
    { title: 'MongoDB Aggregation Cheat Sheet', category: 'Database', type: 'Practical Exercises' },
  ];

  const upcomingEvents = [
    { title: 'React Workshop: Hooks Deep Dive', date: 'Nov 25, 2026', time: '14:00', location: 'Computer Lab 3' },
    { title: 'Hackathon 2026: EdTech Solutions', date: 'Dec 5, 2026', time: '09:00', location: 'Main Hall' },
  ];

  const announcements = [
    { title: 'Welcome New Members', content: 'Welcome to the 2026 cohort of KUI Computing Club members!', date: 'Nov 1, 2026' },
    { title: 'Monthly Hackathon', content: 'Join our monthly hackathon this Saturday at 9 AM.', date: 'Oct 25, 2026' },
  ];

  const features = [
    { title: 'Academic Resources', desc: 'Access lecture notes, past papers, tutorials, and practical exercises.', icon: '📚' },
    { title: 'Project Showcase', desc: 'Build and publish your software projects with team collaboration.', icon: '🚀' },
    { title: 'Technical Q&A', desc: 'Ask questions, share answers, and grow with the community.', icon: '❓' },
    { title: 'Interest Groups', desc: 'Join specialized groups for web, mobile, AI, DevOps, and more.', icon: '👥' },
    { title: 'Events & Workshops', desc: 'Attend hackathons, tech talks, and coding workshops.', icon: '📅' },
    { title: 'Membership', desc: 'Join the club and access premium benefits and mentorship.', icon: '🎓' },
  ];

  return (
    <div>
      <section className="hero">
        <div className="hero-content">
          <span className="section-label">Kibabii University</span>
          <h1>KUI Computing Club</h1>
          <p>Connect. Learn. Build. Innovate. Join a community of passionate developers at Kibabii University.</p>
          <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/projects" className="btn btn-primary btn-lg">View Projects</Link>
            <Link to="/events" className="btn btn-outline btn-lg">Upcoming Events</Link>
            <Link to="/membership" className="btn btn-secondary btn-lg">Join Us</Link>
          </div>
        </div>
      </section>

      <section style={{ padding: '80px 0' }}>
        <div className="section-heading">
          <span>What We Offer</span>
          <h2>Platform Features</h2>
          <p>Everything you need to grow as a developer and technologist.</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
          {features.map((feature, index) => {
            const links = ['/resources', '/projects', '/questions', '/groups', '/events', '/membership'];
            return (
              <Link key={feature.title} to={links[index]} style={{ textDecoration: 'none', color: 'inherit' }}>
                <div className="card" style={{ padding: '32px', textAlign: 'center', height: '100%', transition: 'transform 0.2s ease, box-shadow 0.2s ease' }}>
                  <div style={{ fontSize: '40px', marginBottom: '16px' }}>{feature.icon}</div>
                  <h3 style={{ marginBottom: '12px', color: 'var(--text)' }}>{feature.title}</h3>
                  <p style={{ color: 'var(--muted)', fontSize: '14px' }}>{feature.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section style={{ padding: '80px 0', background: 'var(--white)' }}>
        <div className="section-heading">
          <span>Latest Projects</span>
          <h2>Featured Projects</h2>
          <p>Collaborative projects built by our members.</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '24px' }}>
          {latestProjects.map((project, index) => (
            <Link key={project.title} to={`/projects/${index + 1}`} style={{ textDecoration: 'none', color: 'inherit' }}>
              <div className="card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', height: '100%', transition: 'transform 0.2s ease, box-shadow 0.2s ease' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                  <h3 style={{ color: 'var(--text)', fontSize: '18px' }}>{project.title}</h3>
                  <Badge variant={project.status === 'Completed' ? 'success' : project.status === 'In Progress' ? 'primary' : 'warning'}>
                    {project.status}
                  </Badge>
                </div>
                <p style={{ color: 'var(--muted)', marginBottom: '16px', fontSize: '14px' }}>{project.description}</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '16px' }}>
                  {project.tech.map((t) => (
                    <Badge key={t} variant="primary" style={{ fontSize: '11px', padding: '4px 8px' }}>
                      {t}
                    </Badge>
                  ))}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section style={{ padding: '80px 0' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '48px', alignItems: 'start' }}>
          <div>
            <div className="section-heading" style={{ textAlign: 'left' }}>
              <span>Latest Resources</span>
              <h2>Academic Resources</h2>
              <p>Lecture notes, past papers, tutorials, and more.</p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {latestResources.map((resource, index) => (
                <Link key={resource.title} to={`/resources/${index + 1}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', transition: 'background 0.2s ease, border-color 0.2s ease' }}>
                    <div>
                      <span style={{ fontWeight: '600', color: 'var(--text)' }}>{resource.title}</span>
                      <br />
                      <span style={{ fontSize: '12px', color: 'var(--muted)' }}>{resource.category} &bull; {resource.type}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
          <div>
            <div className="section-heading" style={{ textAlign: 'left' }}>
              <span>Upcoming Events</span>
              <h2>What's Next</h2>
              <p>Workshops, hackathons, and tech talks.</p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {upcomingEvents.map((event, index) => (
                <Link key={event.title} to={`/events/${index + 1}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                  <div className="card" style={{ padding: '20px', display: 'flex', gap: '16px', alignItems: 'center', transition: 'transform 0.2s ease, box-shadow 0.2s ease' }}>
                    <div style={{ background: 'var(--primary-light)', color: 'var(--primary)', borderRadius: 'var(--radius)', padding: '12px', textAlign: 'center', minWidth: '70px' }}>
                      <div style={{ fontSize: '20px', fontWeight: '700' }}>{new Date(event.date).getDate()}</div>
                      <div style={{ fontSize: '11px', fontWeight: '600', textTransform: 'uppercase' }}>{new Date(event.date).toLocaleString('default', { month: 'short' })}</div>
                    </div>
                    <div style={{ flex: 1 }}>
                      <h4 style={{ color: 'var(--text)', marginBottom: '4px' }}>{event.title}</h4>
                      <span style={{ color: 'var(--muted)', fontSize: '13px' }}>{event.time} &bull; {event.location}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section style={{ padding: '80px 0', background: 'var(--white)' }}>
        <div className="section-heading">
          <span>Announcements</span>
          <h2>Club Announcements</h2>
          <p>Stay updated with the latest from KUI Computing Club.</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
          {announcements.map((announcement) => (
            <div key={announcement.title} className="card" style={{ padding: '24px', transition: 'transform 0.2s ease, box-shadow 0.2s ease' }}>
              <h3 style={{ marginBottom: '8px', color: 'var(--text)' }}>{announcement.title}</h3>
              <p style={{ color: 'var(--muted)', fontSize: '14px', marginBottom: '12px' }}>{announcement.content}</p>
              <span style={{ color: 'var(--primary)', fontSize: '12px', fontWeight: '600' }}>{announcement.date}</span>
            </div>
          ))}
        </div>
      </section>

      <section style={{ padding: '80px 0' }}>
        <div className="section-heading">
          <span>Membership</span>
          <h2>Become a Member</h2>
          <p>Join KUI Computing Club and unlock your potential.</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
          <div className="card" style={{ padding: '32px', textAlign: 'center' }}>
            <h3 style={{ marginBottom: '8px', color: 'var(--text)' }}>Student Member</h3>
            <div style={{ fontSize: '32px', fontWeight: '700', color: 'var(--text)', marginBottom: '8px' }}>Free</div>
            <span style={{ color: 'var(--muted)' }}>/ year</span>
            <ul style={{ listStyle: 'none', textAlign: 'left', marginTop: '24px' }}>
              {['Access to all workshops', 'Join interest groups', 'Participate in hackathons', 'Community Discord access'].map((f) => (
                <li key={f} style={{ color: 'var(--text)', fontSize: '14px', marginBottom: '8px' }}>✓ {f}</li>
              ))}
            </ul>
            <Link to="/membership" className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: '16px' }}>Join Free</Link>
          </div>
          <div className="card" style={{ padding: '32px', textAlign: 'center', border: '2px solid var(--gold)' }}>
            <div style={{ position: 'absolute', top: '-10px', left: '50%', transform: 'translateX(-50%)', background: 'var(--gold)', color: 'var(--white)', padding: '4px 16px', borderRadius: '20px', fontSize: '12px', fontWeight: '600' }}>Most Popular</div>
            <h3 style={{ marginBottom: '8px', color: 'var(--text)' }}>Premium Member</h3>
            <div style={{ fontSize: '32px', fontWeight: '700', color: 'var(--text)', marginBottom: '8px' }}>KES 1,500</div>
            <span style={{ color: 'var(--muted)' }}>/ year</span>
            <ul style={{ listStyle: 'none', textAlign: 'left', marginTop: '24px' }}>
              {['All Student benefits', 'Priority event registration', '1-on-1 mentorship', 'Exclusive resource library'].map((f) => (
                <li key={f} style={{ color: 'var(--text)', fontSize: '14px', marginBottom: '8px' }}>✓ {f}</li>
              ))}
            </ul>
            <Link to="/membership" className="btn btn-secondary btn-lg" style={{ width: '100%', marginTop: '16px' }}>Upgrade</Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
