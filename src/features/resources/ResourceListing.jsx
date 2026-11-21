import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import resourceService from './resourceService';
import Loading from '../../components/common/Loading';
import Badge from '../../components/common/Badge';

const RESOURCE_CATEGORIES = [
  'Lecture Notes',
  'Past Examination Papers',
  'Tutorials',
  'Practical Exercises',
  'Other Academic Materials',
];

const ResourceListing = () => {
  const { user } = useAuth();
  const [resources, setResources] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  useEffect(() => {
    const loadData = async () => {
      try {
        const [resourcesRes, categoriesRes] = await Promise.all([
          resourceService.list(),
          resourceService.categories(),
        ]);
        setResources(resourcesRes.data || resourcesRes);
        setCategories(categoriesRes.data || categoriesRes);
      } catch {
        setError('Failed to load resources.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const filteredResources = resources.filter((resource) => {
    const matchesSearch =
      resource.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      resource.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      !selectedCategory || resource.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const canUpload = user && ['student', 'member', 'trusted_contributor', 'administrator'].includes(user.role);

  const sortedResources = [...filteredResources].sort((a, b) => {
    if (sortBy === 'newest') {
      return new Date(b.created_at || b.upload_date || 0) - new Date(a.created_at || a.upload_date || 0);
    }
    return 0;
  });

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <span className="section-label">Academic Resources</span>
            <h1>Resource Library</h1>
            <p>Access lecture notes, past papers, tutorials, and practical exercises.</p>
          </div>
          {canUpload && (
            <Link to="/resources/upload" className="btn btn-primary">
              Upload Resource
            </Link>
          )}
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: '32px', marginTop: '24px' }}>
        <aside>
          <div className="card" style={{ padding: '24px', marginBottom: '24px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Search</h3>
            <div className="input-group" style={{ marginBottom: '16px' }}>
              <input
                type="text"
                className="input"
                placeholder="Search resources..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Category</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button
                onClick={() => setSelectedCategory('')}
                className={`btn btn-ghost btn-sm ${!selectedCategory ? 'btn-primary' : ''}`}
                style={{ justifyContent: 'flex-start', textAlign: 'left' }}
              >
                All Categories
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`btn btn-ghost btn-sm ${selectedCategory === cat ? 'btn-primary' : ''}`}
                  style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="card" style={{ padding: '24px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Popular Categories</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {RESOURCE_CATEGORIES.map((cat) => (
                <div key={cat} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', color: 'var(--muted)' }}>
                  <span>{cat}</span>
                  <Badge variant="primary" style={{ fontSize: '10px' }}>0</Badge>
                </div>
              ))}
            </div>
          </div>
        </aside>

        <main>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <span style={{ color: 'var(--muted)', fontSize: '14px' }}>
              {sortedResources.length} resources found
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '13px', color: 'var(--muted)' }}>Sort by:</span>
              <select
                className="input"
                style={{ width: 'auto', padding: '6px 12px', fontSize: '13px' }}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
              </select>
            </div>
          </div>

          {loading ? (
            <Loading text="Loading resources..." />
          ) : sortedResources.length === 0 ? (
            <div className="empty-state" style={{ padding: '64px 24px' }}>
              <h3>No resources found</h3>
              <p>Try adjusting your search or category filter.</p>
              {canUpload && (
                <Link to="/resources/upload" className="btn btn-primary" style={{ marginTop: '16px' }}>
                  Upload Resource
                </Link>
              )}
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '24px' }}>
              {sortedResources.map((resource) => (
                <div key={resource.id || resource.title} className="card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', height: '100%' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                    <Badge variant="primary" style={{ fontSize: '11px' }}>
                      {resource.category}
                    </Badge>
                    <Badge variant={resource.publication_status === 'published' ? 'success' : 'warning'} style={{ fontSize: '10px' }}>
                      {resource.publication_status || 'draft'}
                    </Badge>
                  </div>
                  <h3 style={{ color: 'var(--text)', marginBottom: '8px', fontSize: '18px' }}>{resource.title}</h3>
                  <p style={{ color: 'var(--muted)', fontSize: '14px', marginBottom: '16px', flex: 1 }}>{resource.description || 'No description available.'}</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '16px' }}>
                    {resource.tags?.map((tag) => (
                      <Badge key={tag} variant="primary" style={{ fontSize: '10px', padding: '4px 8px' }}>
                        {tag}
                      </Badge>
                    ))}
                  </div>
                  <div style={{ marginTop: 'auto', paddingTop: '16px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: 'var(--muted)', fontSize: '13px' }}>
                      {resource.course_unit || 'General'}
                    </span>
                    <Link to={`/resources/${resource.id}`} className="btn btn-outline btn-sm">View</Link>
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

export default ResourceListing;
