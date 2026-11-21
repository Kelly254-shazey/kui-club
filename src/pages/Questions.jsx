export default function Questions() {
  const questions = [
    { title: 'How to set up React with TypeScript?', author: 'John Doe', category: 'Frontend', answers: 5, votes: 12, time: '2 hours ago' },
    { title: 'Best practices for REST API design', author: 'Jane Smith', category: 'Backend', answers: 8, votes: 24, time: '5 hours ago' },
    { title: 'MongoDB aggregation pipeline optimization', author: 'Mike Johnson', category: 'Database', answers: 3, votes: 7, time: '1 day ago' },
    { title: 'Docker multi-stage builds for Node.js', author: 'Sarah Wilson', category: 'DevOps', answers: 6, votes: 18, time: '2 days ago' },
    { title: 'React Query vs SWR for data fetching', author: 'Alex Brown', category: 'Frontend', answers: 12, votes: 31, time: '3 days ago' },
  ];

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <span className="section-label">Q&A</span>
            <h1>Questions & Answers</h1>
            <p>Ask questions, share knowledge, and help fellow members solve coding challenges.</p>
          </div>
          <button className="btn btn-primary">Ask a Question</button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '24px' }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'grid', gap: '16px' }}>
            {questions.map((q) => (
              <div key={q.title} className="card" style={{ padding: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                  <h3 style={{ color: 'var(--text)', flex: 1, marginRight: '16px' }}>{q.title}</h3>
                  <span className="badge badge-primary">{q.category}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '24px', color: 'var(--muted)', fontSize: '14px' }}>
                  <span>by {q.author}</span>
                  <span>{q.time}</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 20.25c4.97 0 9-3.694 9-8.25s-4.03-8.25-9-8.25-9 3.694-9 8.25 4.03 8.25 9 8.25z"></path>
                      <path d="M12 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"></path>
                    </svg>
                    {q.answers} answers
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--gold)' }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                    </svg>
                    {q.votes}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <aside style={{ width: '300px', flexShrink: 0 }}>
          <div className="card" style={{ padding: '24px' }}>
            <h3 style={{ marginBottom: '16px', color: 'var(--text)' }}>Categories</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {['All', 'Frontend', 'Backend', 'Database', 'DevOps', 'Mobile', 'AI/ML', 'Other'].map((cat) => (
                <button key={cat} className="btn btn-ghost" style={{ justifyContent: 'flex-start', textAlign: 'left' }}>{cat}</button>
              ))}
            </div>
          </div>
          <div className="card" style={{ marginTop: '24px', padding: '24px' }}>
            <h3 style={{ marginBottom: '16px', color: 'var(--text)' }}>Top Contributors</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {['Jane Smith (42)', 'Alex Brown (38)', 'Mike Johnson (29)', 'Sarah Wilson (25)'].map((name) => (
                <div key={name} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)', fontWeight: 'bold', fontSize: '14px' }}>
                    {name.charAt(0)}
                  </div>
                  <span style={{ fontSize: '14px' }}>{name}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}