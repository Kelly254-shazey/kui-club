export default function Resources() {
  const resources = [
    { title: 'React Official Documentation', category: 'Frontend', description: 'Complete guide to React including hooks, components, and best practices.', link: 'https://react.dev' },
    { title: 'Node.js Documentation', category: 'Backend', description: 'Official Node.js documentation for server-side JavaScript development.', link: 'https://nodejs.org/docs' },
    { title: 'MongoDB University', category: 'Database', description: 'Free courses on MongoDB, from basics to advanced aggregation.', link: 'https://university.mongodb.com' },
    { title: 'Git & GitHub Guides', category: 'Tools', description: 'Learn version control, branching strategies, and collaboration workflows.', link: 'https://guides.github.com' },
    { title: 'TypeScript Handbook', category: 'Language', description: 'Comprehensive guide to TypeScript for type-safe JavaScript development.', link: 'https://www.typescriptlang.org/docs' },
    { title: 'Docker Documentation', category: 'DevOps', description: 'Containerization platform for consistent development and deployment environments.', link: 'https://docs.docker.com' },
    { title: 'AWS Free Tier', category: 'Cloud', description: 'Get started with Amazon Web Services with 12 months of free tier access.', link: 'https://aws.amazon.com/free' },
    { title: 'Vercel Documentation', category: 'Deployment', description: 'Deploy frontend applications with zero configuration.', link: 'https://vercel.com/docs' },
  ];

  return (
    <div>
      <div className="page-header">
        <span className="section-label">Resources</span>
        <h1>Learning Resources</h1>
        <p>Curated collection of tutorials, documentation, and tools to level up your skills.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '24px' }}>
        {resources.map((resource) => (
          <div key={resource.title} className="card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', height: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <span className="badge badge-primary">{resource.category}</span>
            </div>
            <h3 style={{ marginBottom: '12px', color: 'var(--text)' }}>{resource.title}</h3>
            <p style={{ color: 'var(--muted)', flex: 1, marginBottom: '16px', fontSize: '14px' }}>{resource.description}</p>
            <a href={resource.link} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm" style={{ alignSelf: 'flex-start' }}>
              View Resource
            </a>
          </div>
        ))}
      </div>

      <div className="card" style={{ marginTop: '48px', padding: '32px' }}>
        <h2 style={{ marginBottom: '16px', color: 'var(--text)' }}>Suggest a Resource</h2>
        <p style={{ color: 'var(--muted)', marginBottom: '24px' }}>Know a great learning resource? Help the community by sharing it with us.</p>
        <form style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '480px' }}>
          <div className="input-group">
            <label className="input-label">Resource Title <span className="required">*</span></label>
            <input type="text" className="input" placeholder="e.g., Advanced React Patterns" />
          </div>
          <div className="input-group">
            <label className="input-label">Category <span className="required">*</span></label>
            <select className="input">
              <option value="">Select category</option>
              <option value="frontend">Frontend</option>
              <option value="backend">Backend</option>
              <option value="database">Database</option>
              <option value="devops">DevOps</option>
              <option value="cloud">Cloud</option>
              <option value="tools">Tools</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className="input-group">
            <label className="input-label">URL <span className="required">*</span></label>
            <input type="url" className="input" placeholder="https://example.com" />
          </div>
          <div className="input-group">
            <label className="input-label">Description</label>
            <textarea className="input" rows={3} placeholder="Brief description of what this resource covers..." />
          </div>
          <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>Submit Resource</button>
        </form>
      </div>
    </div>
  );
}