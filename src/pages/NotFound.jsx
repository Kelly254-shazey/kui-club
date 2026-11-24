import { Link } from 'react-router-dom';

const NotFound = () => {
  return (
    <div style={{ textAlign: 'center', padding: '80px 24px', maxWidth: '600px', margin: '0 auto' }}>
      <div style={{ fontSize: '96px', fontWeight: '700', color: 'var(--primary)', marginBottom: '16px', opacity: '0.15' }}>
        404
      </div>
      <h1 style={{ color: 'var(--text)', marginBottom: '12px' }}>Page Not Found</h1>
      <p style={{ color: 'var(--muted)', marginBottom: '32px' }}>
        Sorry, the page you're looking for doesn't exist or has been moved.
      </p>
      <Link to="/" className="btn btn-primary btn-lg">
        Go to Homepage
      </Link>
    </div>
  );
};

export default NotFound;