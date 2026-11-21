export default function Projects() {
  const projects = [
    { title: 'Campus Navigation App', description: 'Mobile app to help new students navigate Kibabii University campus with interactive maps and building information.', status: 'In Progress', tech: ['React Native', 'Firebase', 'Expo'], members: 4 },
    { title: 'Student Portfolio Platform', description: 'Web platform for students to showcase their projects, skills, and connect with potential employers.', status: 'Planning', tech: ['Next.js', 'Tailwind', 'Prisma'], members: 3 },
    { title: 'Automated Attendance System', description: 'QR code based attendance tracking for club events and university lectures.', status: 'Completed', tech: ['React', 'Node.js', 'MongoDB'], members: 5 },
    { title: 'Code Challenge Platform', description: 'Internal platform for hosting coding competitions and practice problems.', status: 'In Progress', tech: ['Vue.js', 'Express', 'Docker'], members: 3 },
  ];

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <span className="section-label">Projects</span>
            <h1>Club Projects</h1>
            <p>Collaborative projects built by our members. Join a team or start your own!</p>
          </div>
          <button className="btn btn-primary">Start New Project</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '24px' }}>
        {projects.map((project) => (
          <div key={project.title} className="card" style={{ padding: '24px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
              <h3 style={{ color: 'var(--text)' }}>{project.title}</h3>
              <span className={`badge ${project.status === 'Completed' ? 'badge-success' : project.status === 'In Progress' ? 'badge-primary' : 'badge-warning'}`}>
                {project.status}
              </span>
            </div>
            <p style={{ color: 'var(--muted)', marginBottom: '16px', flex: 1 }}>{project.description}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
              {project.tech.map((t) => (
                <span key={t} className="badge badge-primary" style={{ fontSize: '11px', padding: '2px 8px' }}>{t}</span>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--muted)', fontSize: '14px' }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ display: 'inline', marginRight: '4px', verticalAlign: 'middle' }}>
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                  <circle cx="9" cy="7" r="4"></circle>
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                  <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                </svg>
                {project.members} members
              </span>
              <button className="btn btn-outline btn-sm">View Details</button>
            </div>
          </div>
        ))}
      </div>

      <div className="card" style={{ marginTop: '48px', padding: '48px', textAlign: 'center' }}>
        <h2 style={{ marginBottom: '16px', color: 'var(--text)' }}>Have a Project Idea?</h2>
        <p style={{ color: 'var(--muted)', marginBottom: '24px', maxWidth: '500px', margin: '0 auto 24px' }}>
          Pitch your idea to the club and find teammates to bring it to life. We provide mentorship, resources, and a showcase platform.
        </p>
        <button className="btn btn-secondary btn-lg">Pitch a Project</button>
      </div>
    </div>
  );
}