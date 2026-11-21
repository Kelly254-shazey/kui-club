export default function About() {
  return (
    <div>
      <div className="page-header">
        <span className="section-label">About Us</span>
        <h1>About KUI Computing Club</h1>
        <p>Learn more about our mission, vision, and the team behind the club.</p>
      </div>

      <div className="card" style={{ padding: '48px' }}>
        <h2 style={{ marginBottom: '16px', color: 'var(--text)' }}>Our Mission</h2>
        <p style={{ color: 'var(--muted)', marginBottom: '24px', lineHeight: '1.8' }}>
          The Kibabii University Computing and Informatics Club (KUI Computing Club) is a student-led organization dedicated to fostering a vibrant community of technology enthusiasts. We aim to bridge the gap between academic learning and industry practices by providing hands-on experience, mentorship, and networking opportunities.
        </p>

        <h2 style={{ marginBottom: '16px', color: 'var(--text)' }}>Our Vision</h2>
        <p style={{ color: 'var(--muted)', marginBottom: '24px', lineHeight: '1.8' }}>
          To become the leading student tech community in the region, empowering every member to innovate, collaborate, and launch impactful tech careers.
        </p>

        <h2 style={{ marginBottom: '16px', color: 'var(--text)' }}>Core Values</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '24px', marginTop: '16px' }}>
          <div>
            <h3 style={{ color: 'var(--primary)', marginBottom: '8px' }}>Learn</h3>
            <p style={{ color: 'var(--muted)', fontSize: '14px' }}>Continuous learning through workshops, tutorials, and peer teaching.</p>
          </div>
          <div>
            <h3 style={{ color: 'var(--primary)', marginBottom: '8px' }}>Build</h3>
            <p style={{ color: 'var(--muted)', fontSize: '14px' }}>Hands-on project development with real-world applications.</p>
          </div>
          <div>
            <h3 style={{ color: 'var(--primary)', marginBottom: '8px' }}>Innovate</h3>
            <p style={{ color: 'var(--muted)', fontSize: '14px' }}>Creative problem-solving and entrepreneurial thinking.</p>
          </div>
          <div>
            <h3 style={{ color: 'var(--primary)', marginBottom: '8px' }}>Connect</h3>
            <p style={{ color: 'var(--muted)', fontSize: '14px' }}>Networking with alumni, industry professionals, and peers.</p>
          </div>
        </div>
      </div>

      <div className="page-header" style={{ marginTop: '48px' }}>
        <span className="section-label">Leadership</span>
        <h2>Executive Team</h2>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '24px' }}>
        {[
          { role: 'Chairperson', name: 'TBD' },
          { role: 'Vice Chairperson', name: 'TBD' },
          { role: 'Secretary', name: 'TBD' },
          { role: 'Treasurer', name: 'TBD' },
          { role: 'Technical Lead', name: 'TBD' },
          { role: 'Events Coordinator', name: 'TBD' },
        ].map((member) => (
          <div key={member.role} className="card" style={{ padding: '24px', textAlign: 'center' }}>
            <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'var(--primary-light)', margin: '0 auto 16px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)', fontSize: '28px', fontWeight: 'bold' }}>
              {member.name.charAt(0)}
            </div>
            <h3 style={{ marginBottom: '4px' }}>{member.name}</h3>
            <p style={{ color: 'var(--primary)', fontSize: '14px', fontWeight: '500' }}>{member.role}</p>
          </div>
        ))}
      </div>
    </div>
  );
}