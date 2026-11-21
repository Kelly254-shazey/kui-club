import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import questionService from './questionService';
import Loading from '../../components/common/Loading';
import Badge from '../../components/common/Badge';

const QuestionListing = () => {
  const { user } = useAuth();
  const [questions, setQuestions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');

  useEffect(() => {
    const loadData = async () => {
      try {
        const [questionsRes, categoriesRes] = await Promise.all([
          questionService.list(),
          questionService.categories(),
        ]);
        setQuestions(questionsRes.data.data || questionsRes.data);
        setCategories(categoriesRes.data.data || categoriesRes.data);
      } catch {
        setError('Failed to load questions.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const filteredQuestions = questions.filter((q) => {
    const matchesSearch =
      q.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.content?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = !selectedCategory || q.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const canAsk = user && ['student', 'member', 'trusted_contributor', 'administrator'].includes(user.role);

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <span className="section-label">Q&A</span>
            <h1>Questions & Answers</h1>
            <p>Ask technical questions and share knowledge with the community.</p>
          </div>
          {canAsk && (
            <Link to="/questions/ask" className="btn btn-primary">
              Ask a Question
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
                placeholder="Search questions..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Categories</h3>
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
        </aside>

        <main>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <span style={{ color: 'var(--muted)', fontSize: '14px' }}>
              {filteredQuestions.length} questions found
            </span>
          </div>

          {loading ? (
            <Loading text="Loading questions..." />
          ) : filteredQuestions.length === 0 ? (
            <div className="empty-state" style={{ padding: '64px 24px' }}>
              <h3>No questions found</h3>
              <p>Try adjusting your search or category filter.</p>
              {canAsk && (
                <Link to="/questions/ask" className="btn btn-primary" style={{ marginTop: '16px' }}>
                  Ask a Question
                </Link>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {filteredQuestions.map((q) => (
                <div key={q.id} className="card" style={{ padding: '24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                    <h3 style={{ color: 'var(--text)', fontSize: '18px', marginRight: '16px' }}>{q.title}</h3>
                    <Badge variant="primary" style={{ fontSize: '11px' }}>
                      {q.category}
                    </Badge>
                  </div>
                  <p style={{ color: 'var(--muted)', fontSize: '14px', marginBottom: '16px', flex: 1 }}>{q.content || 'No content available.'}</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '24px', color: 'var(--muted)', fontSize: '13px' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 20.25c4.97 0 9-3.694 9-8.25s-4.03-8.25-9-8.25-9 3.694-9 8.25 4.03 8.25 9 8.25z"></path>
                        <path d="M12 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"></path>
                      </svg>
                      {q.answers_count || 0} answers
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--gold)' }}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                      </svg>
                      {q.votes || 0}
                    </span>
                    <span>{q.author_name || 'Student'} &bull; {new Date(q.created_at).toLocaleDateString()}</span>
                  </div>
                  <Link to={`/questions/${q.id}`} className="btn btn-outline btn-sm" style={{ marginTop: '12px', alignSelf: 'flex-start' }}>
                    View Question
                  </Link>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default QuestionListing;
