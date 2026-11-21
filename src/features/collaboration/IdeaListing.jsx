import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import ideaService from './ideaService';
import Loading from '../../components/common/Loading';
import Badge from '../../components/common/Badge';

const IDEA_STATUSES = ['Open for collaboration', 'In progress', 'Paused', 'Completed'];

const TechTags = [
  'React', 'Node.js', 'Python', 'Java', 'C++', 'Flutter', 'Vue.js',
  'Django', 'MongoDB', 'PostgreSQL', 'Tailwind CSS', 'TypeScript',
];

const IdeaListing = () => {
  const { user } = useAuth();
  const [ideas, setIdeas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedTech, setSelectedTech] = useState('');

  useEffect(() => {
    const loadIdeas = async () => {
      try {
        const response = await ideaService.list();
        setIdeas(response.data.data || response.data);
      } catch {
        setError('Failed to load ideas.');
      } finally {
        setLoading(false);
      }
    };

    loadIdeas();
  }, []);

  const filteredIdeas = ideas.filter((idea) => {
    const matchesSearch =
      idea.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      idea.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = !selectedStatus || idea.status === selectedStatus;
    const matchesTech = !selectedTech || idea.technologies?.includes(selectedTech);
    return matchesSearch && matchesStatus && matchesTech;
  });

  const canCreate = user && ['student', 'member', 'trusted_contributor', 'administrator'].includes(user.role);

  const statusVariant = (status) => {
    switch (status) {
      case 'Open for collaboration': return 'success';
      case 'In progress': return 'primary';
      case 'Paused': return 'warning';
      case 'Completed': return 'error';
      default: return 'primary';
    }
  };

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <span className="section-label">Project Ideas</span>
            <h1>Collaboration Ideas</h1>
            <p>Share project ideas and find teammates to collaborate.</p>
          </div>
          {canCreate && (
            <Link to="/ideas/create" className="btn btn-primary">
              Share Idea
            </Link>
          )}
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: '32px', marginTop: '24px' }}>
        <aside>
          <div className="card" style={{ padding: '24px', marginBottom: '24px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Search</h3>
            <div className="input-group" style={{ marginBottom: '20px' }}>
              <input
                type="text"
                className="input"
                placeholder="Search ideas..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Status</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button
                onClick={() => setSelectedStatus('')}
                className={`btn btn-ghost btn-sm ${!selectedStatus ? 'btn-primary' : ''}`}
                style={{ justifyContent: 'flex-start', textAlign: 'left' }}
              >
                All Statuses
              </button>
              {IDEA_STATUSES.map((status) => (
                <button
                  key={status}
                  onClick={() => setSelectedStatus(status)}
                  className={`btn btn-ghost btn-sm ${selectedStatus === status ? 'btn-primary' : ''}`}
                  style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <div className="card" style={{ padding: '24px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Technologies</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button
                onClick={() => setSelectedTech('')}
                className={`btn btn-ghost btn-sm ${!selectedTech ? 'btn-primary' : ''}`}
                style={{ justifyContent: 'flex-start', textAlign: 'left' }}
              >
                All Technologies
              </button>
              {TechTags.map((tech) => (
                <button
                  key={tech}
                  onClick={() => setSelectedTech(tech)}
                  className={`btn btn-ghost btn-sm ${selectedTech === tech ? 'btn-primary' : ''}`}
                  style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                >
                  {tech}
                </button>
              ))}
            </div>
          </div>
        </aside>

        <main>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <span style={{ color: 'var(--muted)', fontSize: '14px' }}>
              {filteredIdeas.length} ideas found
            </span>
          </div>

          {loading ? (
            <Loading text="Loading ideas..." />
          ) : filteredIdeas.length === 0 ? (
            <div className="empty-state" style={{ padding: '64px 24px' }}>
              <h3>No ideas found</h3>
              <p>Try adjusting your search or filter.</p>
              {canCreate && (
                <Link to="/ideas/create" className="btn btn-primary" style={{ marginTop: '16px' }}>
                  Share Idea
                </Link>
              )}
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '24px' }}>
              {filteredIdeas.map((idea) => (
                <div key={idea.id} className="card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', height: '100%' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                    <h3 style={{ color: 'var(--text)', fontSize: '18px', marginRight: '16px' }}>{idea.title}</h3>
                    <Badge variant={statusVariant(idea.status)} style={{ fontSize: '10px' }}>
                      {idea.status}
                    </Badge>
                  </div>
                  <p style={{ color: 'var(--muted)', fontSize: '14px', marginBottom: '16px', flex: 1 }}>{idea.description || 'No description available.'}</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '16px' }}>
                    {idea.required_skills?.map((skill) => (
                      <Badge key={skill} variant="primary" style={{ fontSize: '10px', padding: '4px 8px' }}>
                        {skill}
                      </Badge>
                    ))}
                    {idea.technologies?.map((tech) => (
                      <Badge key={tech} variant="primary" style={{ fontSize: '10px', padding: '4px 8px' }}>
                        {tech}
                      </Badge>
                    ))}
                  </div>
                  <div style={{ marginTop: 'auto', paddingTop: '16px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: 'var(--muted)', fontSize: '13px' }}>
                      by {idea.owner_name || 'Student'}
                    </span>
                    <Link to={`/ideas/${idea.id}`} className="btn btn-outline btn-sm">View</Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default IdeaListing;
