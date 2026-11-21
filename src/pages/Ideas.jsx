export default function Ideas() {
  const ideas = [
    { title: 'Smart Library System', description: 'IoT-based library management with automated check-in/out, seat reservation, and real-time availability.', author: 'Team Alpha', status: 'Voting', votes: 45, comments: 12 },
    { title: 'Campus Food Delivery App', description: 'Student-run food delivery service connecting campus vendors with students via mobile app.', author: 'Team Beta', status: 'Approved', votes: 78, comments: 23 },
    { title: 'Peer Tutoring Marketplace', description: 'Platform connecting students who need help with those who can tutor, with scheduling and ratings.', author: 'Team Gamma', status: 'In Development', votes: 62, comments: 18 },
    { title: 'Virtual Career Fair Platform', description: 'Online platform for hosting virtual career fairs with video interviews, company booths, and networking.', author: 'Team Delta', status: 'Voting', votes: 34, comments: 8 },
  ];

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <span className="section-label">Ideas</span>
            <h1>Project Ideas</h1>
            <p>Submit, vote, and collaborate on innovative project ideas from the community.</p>
          </div>
          <button className="btn btn-primary">Submit Idea</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '24px' }}>
        {ideas.map((idea) => (
          <div key={idea.title} className="card" style={{ padding: '24px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
              <h3 style={{ color: 'var(--text)' }}>{idea.title}</h3>
              <span className={`badge ${idea.status === 'Approved' ? 'badge-success' : idea.status === 'In Development' ? 'badge-primary' : 'badge-warning'}`}>
                {idea.status}
              </span>
            </div>
            <p style={{ color: 'var(--muted)', marginBottom: '16px', flex: 1 }}>{idea.description}</p>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--muted)', fontSize: '14px' }}>by {idea.author}</span>
              <div style={{ display: 'flex', gap: '16px', color: 'var(--muted)', fontSize: '14px' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--gold)' }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                  </svg>
                  {idea.votes}
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                  </svg>
                  {idea.comments}
                </span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
              <button className="btn btn-primary btn-sm" style={{ flex: 1 }}>Vote</button>
              <button className="btn btn-outline btn-sm" style={{ flex: 1 }}>Discuss</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}