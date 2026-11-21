import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import questionService from './questionService';

const AskQuestion = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingSubmit, setLoadingSubmit] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    title: '',
    category: '',
    content: '',
  });

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const response = await questionService.categories();
        setCategories(response.data.data || response.data);
      } catch {
        setError('Failed to load categories.');
      } finally {
        setLoadingCategories(false);
      }
    };

    loadCategories();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoadingSubmit(true);
    try {
      await questionService.create(form);
      navigate('/questions');
    } catch {
      setError('Failed to submit question. Please try again.');
    } finally {
      setLoadingSubmit(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div style={{ textAlign: 'center', padding: '48px' }}>
        <h2>Login Required</h2>
        <p>You must be logged in to ask a question.</p>
        <Link to="/login" className="btn btn-primary">Login</Link>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '32px' }}>
      <div className="page-header" style={{ marginBottom: '24px' }}>
        <Link to="/questions" className="btn btn-outline btn-sm" style={{ marginBottom: '16px', display: 'inline-block' }}>
          Back to Questions
        </Link>
        <span className="section-label">Q&A</span>
        <h1>Ask a Question</h1>
        <p>Share your technical question with the community.</p>
      </div>

      {error && <div className="error-message">{error}</div>}

      <form className="card" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '20px' }} onSubmit={handleSubmit}>
        <div>
          <label className="input-label">Title *</label>
          <input
            type="text"
            className="input"
            name="title"
            placeholder="What is your question?"
            value={form.title}
            onChange={handleChange}
            required
          />
        </div>

        <div>
          <label className="input-label">Category *</label>
          <select className="input" name="category" value={form.category} onChange={handleChange} required>
            <option value="">Select a category</option>
            {loadingCategories ? (
              <option disabled>Loading categories...</option>
            ) : (
              categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))
            )}
          </select>
        </div>

        <div>
          <label className="input-label">Content *</label>
          <textarea
            className="input"
            name="content"
            rows={8}
            placeholder="Describe your question in detail..."
            value={form.content}
            onChange={handleChange}
            required
          />
        </div>

        <button
          type="submit"
          className="btn btn-primary btn-lg"
          disabled={loadingSubmit || loadingCategories || !form.title || !form.category || !form.content}
          style={{ alignSelf: 'flex-start' }}
        >
          {loadingSubmit ? 'Posting...' : 'Post Question'}
        </button>
      </form>
    </div>
  );
};

export default AskQuestion;
