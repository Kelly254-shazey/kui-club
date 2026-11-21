import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import projectService from './projectService';
import Loading from '../../components/common/Loading';
import Badge from '../../components/common/Badge';

const ProjectListing = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTech, setSelectedTech] = useState('');

  const techTags = ['React', 'Node.js', 'Python', 'Java', 'C++', 'Flutter', 'Vue.js', 'Django', 'MongoDB', 'PostgreSQL'];

  useEffect(() => {
    const loadProjects = async () => {
      try {
        const response = await projectService.list();
        setProjects(response.data.data || response.data);
      } catch {
        setError('Failed to load projects.');
      } finally {
        setLoading(false);
      }
    };

    loadProjects();
  }, []);

  const filteredProjects = projects.filter((project) => {
    const matchesSearch =
      project.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      project.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTech = !selectedTech || project.technologies?.includes(selectedTech);
    return matchesSearch && matchesTech;
  });

  const canCreate = user && ['student', 'member', 'trusted_contributor', 'administrator'].includes(user.role);

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <span className="section-label">Student Projects</span>
            <h1>Project Showcase</h1>
            <p>Explore projects built by KUI Computing Club members.</p>
          </div>
          {canCreate && (
            <Link to="/projects/create" className="btn btn-primary">
              Create Project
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
                placeholder="Search projects..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Technologies</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button
                onClick={() => setSelectedTech('')}
                className={`btn btn-ghost btn-sm ${!selectedTech ? 'btn-primary' : ''}`}
                style={{ justifyContent: 'flex-start', textAlign: 'left' }}
              >
                All Technologies
              </button>
              {techTags.map((tech) => (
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
              {filteredProjects.length} projects found
            </span>
          </div>

          {loading ? (
            <Loading text="Loading projects..." />
          ) : filteredProjects.length === 0 ? (
            <div className="empty-state" style={{ padding: '64px 24px' }}>
              <h3>No projects found</h3>
              <p>Try adjusting your search or technology filter.</p>
              {canCreate && (
                <Link to="/projects/create" className="btn btn-primary" style={{ marginTop: '16px' }}>
                  Create Project
                </Link>
              )}
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '24px' }}>
              {filteredProjects.map((project) => (
                <div key={project.id} className="card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', height: '100%' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                    <h3 style={{ color: 'var(--text)', fontSize: '18px', marginRight: '16px' }}>{project.title}</h3>
                    <Badge variant={project.publication_status === 'published' ? 'success' : 'warning'} style={{ fontSize: '10px' }}>
                      {project.publication_status}
                    </Badge>
                  </div>
                  <p style={{ color: 'var(--muted)', fontSize: '14px', marginBottom: '16px', flex: 1 }}>{project.description || 'No description available.'}</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '16px' }}>
                    {project.technologies?.map((tech) => (
                      <Badge key={tech} variant="primary" style={{ fontSize: '10px', padding: '4px 8px' }}>
                        {tech}
                      </Badge>
                    ))}
                  </div>
                  <div style={{ marginTop: 'auto', paddingTop: '16px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: 'var(--muted)', fontSize: '13px' }}>
                      {project.owner_name || 'Student'} &bull; {project.member_count || 0} members
                    </span>
                    <Link to={`/projects/${project.id}`} className="btn btn-outline btn-sm">View</Link>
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

export default ProjectListing;
