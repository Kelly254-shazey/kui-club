import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import projectService from './projectService';
import Loading from '../../components/common/Loading';
import Badge from '../../components/common/Badge';

const ProjectDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [userRating, setUserRating] = useState(null);
  const [averageRating, setAverageRating] = useState(0);
  const [ratingCount, setRatingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [commentLoading, setCommentLoading] = useState(false);

  useEffect(() => {
    const loadProject = async () => {
      try {
        const [projectRes, commentsRes, ratingsRes] = await Promise.all([
          projectService.detail(id),
          projectService.comments.list(id),
          projectService.ratings.list(id),
        ]);
        setProject(projectRes.data.data || projectRes.data);
        setComments(commentsRes.data.data || commentsRes.data);
        const ratings = ratingsRes.data.data || ratingsRes.data;
        setRatingCount(ratings.length);
        setAverageRating(
          ratings.length > 0
            ? ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length
            : 0
        );
        const userRatingObj = ratings.find((r) => r.user_id === user?.id);
        if (userRatingObj) setUserRating(userRatingObj.rating);
      } catch {
        setError('Failed to load project.');
      } finally {
        setLoading(false);
      }
    };

    loadProject();
  }, [id, user?.id]);

  const isOwner = user && project?.owner_id === user.id;
  const canPublish = user && ['student', 'member', 'trusted_contributor', 'administrator'].includes(user.role);

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setCommentLoading(true);
    try {
      const response = await projectService.comments.create(id, newComment);
      setComments([...comments, response.data.data || response.data]);
      setNewComment('');
    } catch {
      setError('Failed to post comment.');
    } finally {
      setCommentLoading(false);
    }
  };

  const handleRating = async (rating) => {
    try {
      await projectService.ratings.create(id, rating);
      setUserRating(rating);
      const ratingsRes = await projectService.ratings.list(id);
      const ratings = ratingsRes.data.data || ratingsRes.data;
      setRatingCount(ratings.length);
      setAverageRating(
        ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length
      );
    } catch {
      setError('Failed to submit rating.');
    }
  };

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to archive this project?')) {
      try {
        await projectService.delete(id);
        navigate('/projects');
      } catch {
        setError('Failed to archive project.');
      }
    }
  };

  if (loading) return <Loading text="Loading project..." />;

  if (error) return (
    <div style={{ textAlign: 'center', padding: '48px' }}>
      <div className="error-message" style={{ display: 'inline-block' }}>{error}</div>
      <Link to="/projects" className="btn btn-primary" style={{ marginTop: '16px' }}>
        Back to Projects
      </Link>
    </div>
  );

  const stars = Array.from({ length: 5 }, (_, i) => i + 1);

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <Badge variant={project.publication_status === 'published' ? 'success' : 'warning'} style={{ fontSize: '11px', marginBottom: '8px', display: 'block' }}>
              {project.publication_status}
            </Badge>
            <h1>{project.title}</h1>
            <p style={{ color: 'var(--muted)' }}>
              by {project.owner_name || 'Student'} &bull; {project.member_count || 0} members
            </p>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            {isOwner && (
              <>
                <Link to={`/projects/${id}/edit`} className="btn btn-outline btn-lg" style={{ width: 'auto', padding: '10px 24px' }}>
                  Edit
                </Link>
                <button className="btn btn-danger btn-lg" onClick={handleDelete} style={{ width: 'auto', padding: '10px 24px' }}>
                  Archive
                </button>
              </>
            )}
            <Link to="/projects" className="btn btn-outline btn-lg" style={{ width: 'auto', padding: '10px 24px' }}>
              Back
            </Link>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px', marginTop: '24px' }}>
        <main>
          <div className="card" style={{ padding: '32px', marginBottom: '24px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Description</h3>
            <p style={{ color: 'var(--text)', lineHeight: '1.8', whiteSpace: 'pre-wrap' }}>{project.description || 'No description available.'}</p>
          </div>

          {project.screenshots?.length && (
            <div className="card" style={{ padding: '32px', marginBottom: '24px' }}>
              <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Screenshots</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px' }}>
                {project.screenshots.map((screenshot, index) => (
                  <div key={index} style={{ aspectRatio: '16/9', background: 'var(--background)', borderRadius: 'var(--radius)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)', fontSize: '14px' }}>
                    📷
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="card" style={{ padding: '32px', marginBottom: '24px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Links</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {project.source_code_link && (
                <a href={project.source_code_link} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-lg" style={{ width: 'auto' }}>
                  🔗 Source Code
                </a>
              )}
              {project.demo_link && (
                <a href={project.demo_link} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-lg" style={{ width: 'auto' }}>
                  🚀 Live Demo
                </a>
              )}
            </div>
          </div>

          <div className="card" style={{ padding: '32px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Ratings</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px' }}>
              <div style={{ fontSize: '32px', fontWeight: '700', color: 'var(--gold)' }}>{averageRating.toFixed(1)}</div>
              <div style={{ color: 'var(--muted)' }}>{ratingCount} rating{ratingCount !== 1 ? 's' : ''}</div>
            </div>
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              {stars.map((star) => (
                <button
                  key={star}
                  onClick={() => handleRating(star)}
                  className="btn btn-ghost btn-sm"
                  style={{
                    color: star <= (userRating || averageRating) ? 'var(--gold)' : 'var(--muted)',
                    fontSize: '20px',
                    padding: '4px',
                  }}
                >
                  ★
                </button>
              ))}
              {userRating === null && <span style={{ color: 'var(--muted)', fontSize: '13px', marginLeft: '8px' }}>Rate this project</span>}
            </div>
          </div>

          <div className="card" style={{ padding: '32px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Comments</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {comments.length > 0 ? (
                comments.map((comment) => (
                  <div key={comment.id} style={{ padding: '16px', background: 'var(--background)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span style={{ color: 'var(--text)', fontWeight: '600', fontSize: '14px' }}>{comment.author_name || 'User'}</span>
                      <span style={{ color: 'var(--muted)', fontSize: '12px' }}>{new Date(comment.created_at).toLocaleDateString()}</span>
                    </div>
                    <p style={{ color: 'var(--text)', fontSize: '14px', lineHeight: '1.6', margin: 0 }}>{comment.content}</p>
                  </div>
                ))
              ) : (
                <p style={{ color: 'var(--muted)', textAlign: 'center', padding: '24px 0' }}>No comments yet. Be the first to comment!</p>
              )}

              <form onSubmit={handleCommentSubmit} style={{ marginTop: '20px', paddingTop: '20px', borderTop: '1px solid var(--border)' }}>
                <div className="input-group" style={{ marginBottom: '12px' }}>
                  <label className="input-label">Add a comment</label>
                  <textarea
                    className="input"
                    rows={3}
                    placeholder="Share your thoughts..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={commentLoading || !newComment.trim()}
                  style={{ alignSelf: 'flex-start' }}
                >
                  {commentLoading ? 'Posting...' : 'Post Comment'}
                </button>
              </form>
            </div>
          </div>
        </main>

        <aside>
          <div className="card" style={{ padding: '24px', position: 'sticky', top: '24px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Project Info</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                <span style={{ color: 'var(--muted)' }}>Status</span>
                <Badge variant={project.publication_status === 'published' ? 'success' : 'warning'}>
                  {project.publication_status}
                </Badge>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                <span style={{ color: 'var(--muted)' }}>Collaboration</span>
                <span style={{ color: 'var(--text)' }}>{project.collaboration_available ? 'Open' : 'Not available'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                <span style={{ color: 'var(--muted)' }}>Technologies</span>
                <span style={{ color: 'var(--text)' }}>{project.technologies?.join(', ') || 'None'}</span>
              </div>
            </div>

            {project.collaboration_available && canPublish && (
              <button className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: '16px' }}>
                Request to Collaborate
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};

export default ProjectDetails;
