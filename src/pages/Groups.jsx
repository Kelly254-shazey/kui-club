export default function Groups() {
  const groups = [
    { name: 'Web Development', description: 'Frontend and backend web technologies including React, Vue, Node.js, and more.', members: 45, icon: '🌐' },
    { name: 'Mobile Development', description: 'Cross-platform and native mobile app development with React Native, Flutter, and Kotlin.', members: 28, icon: '📱' },
    { name: 'Data Science & AI', description: 'Machine learning, data analysis, and AI applications using Python, TensorFlow, and PyTorch.', members: 35, icon: '🤖' },
    { name: 'DevOps & Cloud', description: 'CI/CD, containerization, cloud platforms (AWS, GCP, Azure), and infrastructure as code.', members: 22, icon: '☁️' },
    { name: 'Cybersecurity', description: 'Ethical hacking, network security, cryptography, and security best practices.', members: 18, icon: '🔒' },
    { name: 'Game Development', description: 'Game design and development with Unity, Godot, and web-based game technologies.', members: 15, icon: '🎮' },
  ];

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <span className="section-label">Groups</span>
            <h1>Interest Groups</h1>
            <p>Join specialized groups to dive deeper into specific technology areas.</p>
          </div>
          <button className="btn btn-primary">Create Group</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '24px' }}>
        {groups.map((group) => (
          <div key={group.name} className="card" style={{ padding: '32px', textAlign: 'center' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>{group.icon}</div>
            <h3 style={{ marginBottom: '12px', color: 'var(--text)' }}>{group.name}</h3>
            <p style={{ color: 'var(--muted)', marginBottom: '24px', fontSize: '14px' }}>{group.description}</p>
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', marginBottom: '24px', color: 'var(--muted)', fontSize: '14px' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
              </svg>
              {group.members} members
            </div>
            <button className="btn btn-outline" style={{ width: '100%' }}>Join Group</button>
          </div>
        ))}
      </div>
    </div>
  );
}