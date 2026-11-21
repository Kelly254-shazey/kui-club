import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import questionService from './questionService';
import Loading from '../../components/common/Loading';
import Badge from '../../components/common/Badge';

const QuestionDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [question, setQuestion] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [newAnswer, setNewAnswer] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [answerLoading, setAnswerLoading] = useState(false);
  const [acceptLoading, setAcceptLoading] = useState({});

  useEffect(() => {
    const loadQuestion = async () => {
      try {
        const [qRes, aRes] = await Promise.all([
          questionService.detail(id),
          questionService.answers.list(id),
        ]);
        setQuestion(qRes.data.data || qRes.data);
        setAnswers(aRes.data.data || aRes.data);
      } catch {
        setError('Failed to load question.');
      } finally {
        setLoading(false);
      }
    };

    loadQuestion();
  }, [id]);

  const isOwner = user && question?.author_id === user.id;
  const canAnswer = user && ['student', 'member', 'trusted_contributor', 'administrator'].includes(user.role);

  const handleAnswerSubmit = async (e) => {
    e.preventDefault();
    if (!newAnswer.trim()) return;
    setAnswerLoading(true);
    try {
      const response = await questionService.answers.create(id, newAnswer);
      setAnswers([...answers, response.data.data || response.data]);
      setNewAnswer('');
    } catch {
      setError('Failed to post answer.');
    } finally {
      setAnswerLoading(false);
    }
  };

  const handleAcceptAnswer = async (answerId) => {
    setAcceptLoading((prev) => ({ ...prev, [answerId]: true }));
    try {
      await questionService.answers.accept(id, answerId);
      setAnswers((prev) => prev.map((a) => ({
        ...a,
        is_accepted: a.id === answerId ? true : a.is_accepted,
      })));
    } catch {
      setError('Failed to accept answer.');
    } finally {
      setAcceptLoading((prev) => ({ ...prev, [answerId]: false }));
    }
  };

  const handleEditAnswer = (answerId, currentContent) => {
    const updated = window.prompt('Edit your answer:', currentContent);
    if (updated !== null && updated !== currentContent) {
      // Would call update API
      setAnswers((prev) => prev.map((a) => a.id === answerId ? { ...a, content: updated, is_edited: true } : a));
    }
  };

  const handleDeleteAnswer = async (answerId) => {
    if (window.confirm('Delete this answer?')) {
      try {
        await questionService.answers.delete(id, answerId);
        setAnswers((prev) => prev.filter((a) => a.id !== answerId));
      } catch {
        setError('Failed to delete answer.');
      }
    }
  };

  if (loading) return <Loading text="Loading question..." />;

  if (error) return (
    <div style={{ textAlign: 'center', padding: '48px' }}>
      <div className="error-message" style={{ display: 'inline-block' }}>{error}</div>
      <Link to="/questions" className="btn btn-primary" style={{ marginTop: '16px' }}>
        Back to Questions
      </Link>
    </div>
  );

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <Badge variant="primary" style={{ fontSize: '11px', marginBottom: '8px', display: 'block' }}>
              {question.category}
            </Badge>
            <h1>{question.title}</h1>
            <p style={{ color: 'var(--muted)' }}>
              by {question.author_name || 'Student'} &bull; {new Date(question.created_at).toLocaleDateString()}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            {isOwner && (
              <>
                <Link to={`/questions/${id}/edit`} className="btn btn-outline btn-lg" style={{ width: 'auto', padding: '10px 24px' }}>
                  Edit
                </Link>
                <button className="btn btn-danger btn-lg" onClick={() => {
                  if (window.confirm('Delete this question?')) {
                    questionService.delete(id).then(() => navigate('/questions'));
                  }
                }} style={{ width: 'auto', padding: '10px 24px' }}>
                  Delete
                </button>
              </>
            )}
            <Link to="/questions" className="btn btn-outline btn-lg" style={{ width: 'auto', padding: '10px 24px' }}>
              Back
            </Link>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px', marginTop: '24px' }}>
        <main>
          <div className="card" style={{ padding: '32px', marginBottom: '24px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Question</h3>
            <p style={{ color: 'var(--text)', lineHeight: '1.8', whiteSpace: 'pre-wrap' }}>{question.content || 'No content available.'}</p>
          </div>

          <div className="card" style={{ padding: '32px', marginBottom: '24px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Answers ({answers.length})</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {answers.length > 0 ? (
                answers.map((a) => {
                  const borderColor = a.is_accepted ? 'var(--success)' : 'var(--border)';
                  return (
                    <div key={a.id} style={{ padding: '16px', background: 'var(--background)', borderRadius: 'var(--radius)', border: `1px solid ${borderColor}` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <div>
                        <p style={{ color: 'var(--text)', fontWeight: '600', fontSize: '14px', margin: 0 }}>{a.author_name || 'Student'}</p>
                        <span style={{ color: 'var(--muted)', fontSize: '12px' }}>{new Date(a.created_at).toLocaleDateString()}</span>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        {a.is_accepted && (
                          <Badge variant="success" style={{ fontSize: '10px' }}>Accepted</Badge>
                        )}
                        {canAnswer && a.author_id === user?.id && (
                          <>
                            <button onClick={() => handleEditAnswer(a.id, a.content)} className="btn btn-ghost btn-sm" style={{ padding: '4px 8px' }}>Edit</button>
                            <button onClick={() => handleDeleteAnswer(a.id)} className="btn btn-ghost btn-sm" style={{ padding: '4px 8px', color: 'var(--error)' }}>Delete</button>
                          </>
                        )}
                        {isOwner && !a.is_accepted && (
                          <button
                            onClick={() => handleAcceptAnswer(a.id)}
                            disabled={acceptLoading[a.id]}
                            className="btn btn-success btn-sm"
                            style={{ padding: '6px 16px', fontSize: '13px' }}
                          >
                            {acceptLoading[a.id] ? '...' : 'Accept'}
                          </button>
                        )}
                      </div>
                    </div>
                    <p style={{ color: 'var(--text)', fontSize: '14px', lineHeight: '1.6', margin: 0 }}>{a.content}</p>
                    {a.is_edited && <span style={{ color: 'var(--muted)', fontSize: '11px', fontStyle: 'italic' }}>Edited</span>}
                  </div>
                )
                })
              ) : (
                <p style={{ color: 'var(--muted)', textAlign: 'center', padding: '24px 0' }}>No answers yet. Be the first to answer!</p>
              )}
            </div>
          </div>

          {canAnswer && (
            <div className="card" style={{ padding: '32px' }}>
              <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Post an Answer</h3>
              <form onSubmit={handleAnswerSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div className="input-group">
                  <label className="input-label">Your Answer</label>
                  <textarea
                    className="input"
                    rows={5}
                    placeholder="Share your knowledge and help solve this question..."
                    value={newAnswer}
                    onChange={(e) => setNewAnswer(e.target.value)}
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn-primary btn-lg"
                  disabled={answerLoading || !newAnswer.trim()}
                  style={{ alignSelf: 'flex-start' }}
                >
                  {answerLoading ? 'Posting...' : 'Post Answer'}
                </button>
              </form>
            </div>
          )}
        </main>

        <aside>
          <div className="card" style={{ padding: '24px', position: 'sticky', top: '24px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Question Details</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                <span style={{ color: 'var(--muted)' }}>Category</span>
                <Badge variant="primary">{question.category}</Badge>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                <span style={{ color: 'var(--muted)' }}>Author</span>
                <span style={{ color: 'var(--text)' }}>{question.author_name || 'Student'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                <span style={{ color: 'var(--muted)' }}>Answers</span>
                <span style={{ color: 'var(--text)' }}>{answers.length}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                <span style={{ color: 'var(--muted)' }}>Votes</span>
                <span style={{ color: 'var(--gold)' }}>{question.votes || 0}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default QuestionDetails;
