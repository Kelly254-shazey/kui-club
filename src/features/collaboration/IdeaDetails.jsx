import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import ideaService from './ideaService';
import Loading from '../../components/common/Loading';
import Badge from '../../components/common/Badge';

const IdeaDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [idea, setIdea] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [requestMessage, setRequestMessage] = useState('');
  const [requestLoading, setRequestLoading] = useState(false);
  const [respondLoading, setRespondLoading] = useState({});

  useEffect(() => {
    const loadIdea = async () => {
      try {
        const [ideaRes, requestsRes] = await Promise.all([
          ideaService.detail(id),
          ideaService.collaborationRequests.list(id),
        ]);
        setIdea(ideaRes.data.data || ideaRes.data);
        setRequests(requestsRes.data.data || requestsRes.data);
      } catch {
        setError('Failed to load idea.');
      } finally {
        setLoading(false);
      }
    };

    loadIdea();
  }, [id]);

  const isOwner = user && idea?.owner_id === user.id;
  const canRequest = user && !isOwner;
  const userHasRequested = requests.some((r) => r.requester_id === user?.id);

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    if (!requestMessage.trim()) return;
    setRequestLoading(true);
    try {
      await ideaService.collaborationRequests.create(id, requestMessage);
      setRequestMessage('');
      navigate(`/ideas/${id}`);
    } catch {
      setError('Failed to send collaboration request.');
    } finally {
      setRequestLoading(false);
    }
  };

  const handleRespond = async (requestId, decision) => {
    setRespondLoading((prev) => ({ ...prev, [requestId]: true }));
    try {
      await ideaService.collaborationRequests.respond(requestId, decision);
      setRequests((prev) => prev.map((r) => (r.id === requestId ? { ...r, status: decision } : r)));
    } catch {
      setError(`Failed to ${decision} request.`);
    } finally {
      setRespondLoading((prev) => ({ ...prev, [requestId]: false }));
    }
  };

  if (loading) return <Loading text="Loading idea..." />;

  if (error) return (
    <div style={{ textAlign: 'center', padding: '48px' }}>
      <div className="error-message" style={{ display: 'inline-block' }}>{error}</div>
      <Link to="/ideas" className="btn btn-primary" style={{ marginTop: '16px' }}>
        Back to Ideas
      </Link>
    </div>
  );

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
            <Badge variant={statusVariant(idea.status)} style={{ fontSize: '11px', marginBottom: '8px', display: 'block' }}>
              {idea.status}
            </Badge>
            <h1>{idea.title}</h1>
            <p style={{ color: 'var(--muted)' }}>
              by {idea.owner_name || 'Student'} &bull; {idea.required_skills?.length || 0} skills required
            </p>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            {isOwner && (
              <>
                <Link to={`/ideas/${id}/edit`} className="btn btn-outline btn-lg" style={{ width: 'auto', padding: '10px 24px' }}>
                  Edit
                </Link>
                <button className="btn btn-danger btn-lg" onClick={() => {
                  if (window.confirm('Archive this idea?')) {
                    ideaService.delete(id).then(() => navigate('/ideas'));
                  }
                }} style={{ width: 'auto', padding: '10px 24px' }}>
                  Archive
                </button>
              </>
            )}
            <Link to="/ideas" className="btn btn-outline btn-lg" style={{ width: 'auto', padding: '10px 24px' }}>
              Back
            </Link>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px', marginTop: '24px' }}>
        <main>
          <div className="card" style={{ padding: '32px', marginBottom: '24px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Description</h3>
            <p style={{ color: 'var(--text)', lineHeight: '1.8', whiteSpace: 'pre-wrap' }}>{idea.description || 'No description available.'}</p>
          </div>

          <div className="card" style={{ padding: '32px', marginBottom: '24px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Required Skills</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {idea.required_skills?.map((skill) => (
                <Badge key={skill} variant="primary" style={{ fontSize: '11px', padding: '6px 12px' }}>
                  {skill}
                </Badge>
              ))}
              {idea.technologies?.map((tech) => (
                <Badge key={tech} variant="primary" style={{ fontSize: '11px', padding: '6px 12px' }}>
                  {tech}
                </Badge>
              ))}
            </div>
          </div>

          <div className="card" style={{ padding: '32px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Collaboration</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px', background: 'var(--background)', borderRadius: 'var(--radius)' }}>
                <div>
                  <p style={{ color: 'var(--text)', fontWeight: '600' }}>Status</p>
                  <span style={{ color: 'var(--muted)', fontSize: '13px' }}>{idea.collaboration_preferences || 'Open to collaborators'}</span>
                </div>
                <Badge variant={statusVariant(idea.status)} style={{ fontSize: '10px' }}>
                  {idea.status}
                </Badge>
              </div>

              {canRequest && !userHasRequested && (
                <form onSubmit={handleRequestSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div className="input-group">
                    <label className="input-label">Message to Owner</label>
                    <textarea
                      className="input"
                      rows={3}
                      placeholder="Introduce yourself and explain why you want to collaborate..."
                      value={requestMessage}
                      onChange={(e) => setRequestMessage(e.target.value)}
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn btn-primary btn-lg"
                    disabled={requestLoading || !requestMessage.trim()}
                    style={{ alignSelf: 'flex-start' }}
                  >
                    {requestLoading ? 'Sending...' : 'Request to Collaborate'}
                  </button>
                </form>
              )}

              {canRequest && userHasRequested && (
                <div style={{ padding: '16px', background: 'var(--primary-light)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
                  <p style={{ color: 'var(--primary-dark)', fontSize: '14px', margin: 0 }}>
                    You have already sent a collaboration request for this idea.
                  </p>
                </div>
              )}

              {!canRequest && isOwner && (
                <p style={{ color: 'var(--muted)', fontSize: '13px', fontStyle: 'italic' }}>
                  You are the owner of this idea. View collaboration requests below.
                </p>
              )}
            </div>
          </div>

          {requests.length > 0 && (
            <div className="card" style={{ padding: '32px' }}>
              <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Collaboration Requests</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {requests.map((request) => (
                  <div key={request.id} style={{ padding: '16px', background: 'var(--background)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <div>
                        <p style={{ color: 'var(--text)', fontWeight: '600', fontSize: '14px', margin: 0 }}>{request.requester_name || 'User'}</p>
                        <span style={{ color: 'var(--muted)', fontSize: '12px' }}>{new Date(request.created_at).toLocaleDateString()}</span>
                      </div>
                      {isOwner && request.status === 'pending' && (
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            onClick={() => handleRespond(request.id, 'accepted')}
                            disabled={respondLoading[request.id]}
                            className="btn btn-success btn-sm"
                            style={{ padding: '6px 16px', fontSize: '13px' }}
                          >
                            {respondLoading[request.id] ? '...' : 'Accept'}
                          </button>
                          <button
                            onClick={() => handleRespond(request.id, 'rejected')}
                            disabled={respondLoading[request.id]}
                            className="btn btn-danger btn-sm"
                            style={{ padding: '6px 16px', fontSize: '13px' }}
                          >
                            {respondLoading[request.id] ? '...' : 'Reject'}
                          </button>
                        </div>
                      )}
                    </div>
                    <p style={{ color: 'var(--text)', fontSize: '14px', margin: 0 }}>{request.message}</p>
                    {isOwner && request.status !== 'pending' && (
                      <span style={{ color: 'var(--muted)', fontSize: '12px', fontWeight: '600' }}>
                        Status: {request.status}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>

        <aside>
          <div className="card" style={{ padding: '24px', position: 'sticky', top: '24px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Idea Details</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                <span style={{ color: 'var(--muted)' }}>Status</span>
                <Badge variant={statusVariant(idea.status)}>
                  {idea.status}
                </Badge>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                <span style={{ color: 'var(--muted)' }}>Owner</span>
                <span style={{ color: 'var(--text)' }}>{idea.owner_name || 'Student'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                <span style={{ color: 'var(--muted)' }}>Required Skills</span>
                <span style={{ color: 'var(--text)' }}>{idea.required_skills?.join(', ') || 'None specified'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                <span style={{ color: 'var(--muted)' }}>Technologies</span>
                <span style={{ color: 'var(--text)' }}>{idea.technologies?.join(', ') || 'None specified'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                <span style={{ color: 'var(--muted)' }}>Collaboration Requests</span>
                <span style={{ color: 'var(--text)' }}>{requests.length}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default IdeaDetails;
