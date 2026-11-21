import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import resourceService from './resourceService';
import Loading from '../../components/common/Loading';
import Badge from '../../components/common/Badge';

const ResourceDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [resource, setResource] = useState(null);
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadResource = async () => {
      try {
        const [resourceRes, versionsRes] = await Promise.all([
          resourceService.detail(id),
          resourceService.versions(id),
        ]);
        setResource(resourceRes.data.data || resourceRes.data);
        setVersions(versionsRes.data.data || versionsRes.data);
      } catch {
        setError('Failed to load resource.');
      } finally {
        setLoading(false);
      }
    };

    loadResource();
  }, [id]);

  const isOwner = user && resource?.uploader_id === user.id;
  const canDownload = user && resource?.publication_status === 'published';

  const handleDownload = async () => {
    try {
      const blob = await resourceService.download(id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = resource?.title || 'resource';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch {
      setError('Failed to download resource.');
    }
  };

  if (loading) return <Loading text="Loading resource..." />;

  if (error) return (
    <div style={{ textAlign: 'center', padding: '48px' }}>
      <div className="error-message" style={{ display: 'inline-block' }}>{error}</div>
      <Link to="/resources" className="btn btn-primary" style={{ marginTop: '16px' }}>
        Back to Resources
      </Link>
    </div>
  );

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <Badge variant={resource.publication_status === 'published' ? 'success' : 'warning'} style={{ fontSize: '11px', marginBottom: '8px', display: 'block' }}>
              {resource.publication_status}
            </Badge>
            <h1>{resource.title}</h1>
            <p style={{ color: 'var(--muted)' }}>
              {resource.category} &bull; {resource.course_unit || 'General'} &bull;
              {resource.academic_year || 'N/A'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            {canDownload && (
              <button className="btn btn-primary btn-lg" onClick={handleDownload} style={{ width: 'auto', padding: '10px 24px' }}>
                Download
              </button>
            )}
            {isOwner && (
              <>
                <Link to={`/resources/${id}/edit`} className="btn btn-outline btn-lg" style={{ width: 'auto', padding: '10px 24px' }}>
                  Edit
                </Link>
                <button className="btn btn-danger btn-lg" onClick={() => {
                  if (window.confirm('Are you sure you want to archive this resource?')) {
                    resourceService.delete(id).then(() => navigate('/resources'));
                  }
                }} style={{ width: 'auto', padding: '10px 24px' }}>
                  Archive
                </button>
              </>
            )}
            <Link to="/resources" className="btn btn-outline btn-lg" style={{ width: 'auto', padding: '10px 24px' }}>
              Back
            </Link>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px', marginTop: '24px' }}>
        <main>
          <div className="card" style={{ padding: '32px', marginBottom: '24px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Description</h3>
            <p style={{ color: 'var(--text)', lineHeight: '1.8', whiteSpace: 'pre-wrap' }}>{resource.description || 'No description available.'}</p>
          </div>

          <div className="card" style={{ padding: '32px', marginBottom: '24px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Resource Details</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
              <div>
                <p style={{ color: 'var(--muted)', fontSize: '13px', textTransform: 'uppercase', fontWeight: '600' }}>Category</p>
                <p style={{ color: 'var(--text)' }}>{resource.category}</p>
              </div>
              <div>
                <p style={{ color: 'var(--muted)', fontSize: '13px', textTransform: 'uppercase', fontWeight: '600' }}>Course Unit</p>
                <p style={{ color: 'var(--text)' }}>{resource.course_unit || 'Not specified'}</p>
              </div>
              <div>
                <p style={{ color: 'var(--muted)', fontSize: '13px', textTransform: 'uppercase', fontWeight: '600' }}>Academic Year</p>
                <p style={{ color: 'var(--text)' }}>{resource.academic_year || 'Not specified'}</p>
              </div>
              <div>
                <p style={{ color: 'var(--muted)', fontSize: '13px', textTransform: 'uppercase', fontWeight: '600' }}>Publication Status</p>
                <Badge variant={resource.publication_status === 'published' ? 'success' : 'warning'}>
                  {resource.publication_status}
                </Badge>
              </div>
              <div>
                <p style={{ color: 'var(--muted)', fontSize: '13px', textTransform: 'uppercase', fontWeight: '600' }}>Uploaded By</p>
                <p style={{ color: 'var(--text)' }}>{resource.uploader_name || 'Unknown'}</p>
              </div>
              <div>
                <p style={{ color: 'var(--muted)', fontSize: '13px', textTransform: 'uppercase', fontWeight: '600' }}>Upload Date</p>
                <p style={{ color: 'var(--text)' }}>{new Date(resource.created_at || resource.upload_date || 0).toLocaleDateString()}</p>
              </div>
            </div>
          </div>

          {resource.tags?.length && (
            <div className="card" style={{ padding: '32px' }}>
              <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Tags</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {resource.tags.map((tag) => (
                  <Badge key={tag} variant="primary" style={{ fontSize: '11px', padding: '6px 12px' }}>
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </main>

        <aside>
          <div className="card" style={{ padding: '24px', position: 'sticky', top: '24px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Actions</h3>
            {canDownload && (
              <button className="btn btn-primary btn-lg" onClick={handleDownload} style={{ width: '100%', marginBottom: '12px' }}>
                Download File
              </button>
            )}
            {isOwner && (
              <>
                <Link to={`/resources/${id}/edit`} className="btn btn-outline btn-lg" style={{ width: '100%', marginBottom: '12px' }}>
                  Edit Resource
                </Link>
                <button className="btn btn-outline btn-lg" onClick={() => resourceService.versions(id).then(res => setVersions(res.data.data || res.data))} style={{ width: '100%', marginBottom: '12px' }}>
                  View Versions
                </button>
                <button className="btn btn-danger btn-lg" onClick={() => {
                  if (window.confirm('Archive this resource?')) {
                    resourceService.delete(id).then(() => navigate('/resources'));
                  }
                }} style={{ width: '100%' }}>
                  Archive Resource
                </button>
              </>
            )}
            {!canDownload && !isOwner && (
              <div style={{ padding: '16px', background: 'var(--background)', borderRadius: 'var(--radius)', textAlign: 'center' }}>
                <p style={{ color: 'var(--muted)', fontSize: '14px', marginBottom: '0' }}>
                  Download not available for this resource.
                </p>
              </div>
            )}
          </div>

          {versions.length > 0 && (
            <div className="card" style={{ marginTop: '24px', padding: '24px' }}>
              <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Version History</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {versions.map((version) => (
                  <div key={version.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'var(--background)', borderRadius: 'var(--radius)' }}>
                    <div>
                      <p style={{ color: 'var(--text)', fontSize: '14px', marginBottom: '4px' }}>{version.version_number || 'v1.0'}</p>
                      <span style={{ color: 'var(--muted)', fontSize: '12px' }}>{version.upload_date || version.created_at}</span>
                    </div>
                    <button className="btn btn-outline btn-sm">Download</button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};

export default ResourceDetails;
