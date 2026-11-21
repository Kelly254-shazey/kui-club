import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import adminService from './adminService';
import Loading from '../../components/common/Loading';
import Badge from '../../components/common/Badge';

const AdminReports = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    const loadReports = async () => {
      try {
        const response = await adminService.reports();
        setReports(response.data.data || response.data);
      } catch {
        setError('Failed to load reports.');
      } finally {
        setLoading(false);
      }
    };

    loadReports();
  }, []);

  const filteredReports = reports.filter((r) => {
    if (filter === 'pending') return r.status === 'pending';
    if (filter === 'reviewed') return r.status !== 'pending';
    return true;
  });

  const pendingCount = reports.filter((r) => r.status === 'pending').length;

  const handleReview = async (id, decision) => {
    try {
      await adminService.reviewReport(id, decision);
      setReports((prev) => prev.map((r) => r.id === id ? { ...r, status: decision === 'approve' ? 'approved' : 'rejected' } : r));
    } catch {
      setError('Failed to review report.');
    }
  };

  if (loading) return <Loading text="Loading reports..." />;

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <span className="section-label">Admin</span>
            <h1>Content Reports</h1>
            <p>Review and moderate reported content.</p>
          </div>
          <Link to="/admin/dashboard" className="btn btn-outline btn-sm">Back to Dashboard</Link>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="card" style={{ padding: '16px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => setFilter('all')}
            className={`btn btn-ghost btn-sm ${filter === 'all' ? 'btn-primary' : ''}`}
          >
            All ({reports.length})
          </button>
          <button
            onClick={() => setFilter('pending')}
            className={`btn btn-ghost btn-sm ${filter === 'pending' ? 'btn-warning' : ''}`}
            style={{ color: pendingCount > 0 ? 'var(--primary)' : 'var(--muted)' }}
          >
            Pending ({pendingCount})
          </button>
          <button
            onClick={() => setFilter('reviewed')}
            className={`btn btn-ghost btn-sm ${filter === 'reviewed' ? 'btn-success' : ''}`}
          >
            Reviewed
          </button>
        </div>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--border)' }}>
              <th style={{ padding: '12px', color: 'var(--muted)', fontSize: '12px', textTransform: 'uppercase' }}>Report</th>
              <th style={{ padding: '12px', color: 'var(--muted)', fontSize: '12px', textTransform: 'uppercase' }}>Type</th>
              <th style={{ padding: '12px', color: 'var(--muted)', fontSize: '12px', textTransform: 'uppercase' }}>Reporter</th>
              <th style={{ padding: '12px', color: 'var(--muted)', fontSize: '12px', textTransform: 'uppercase' }}>Status</th>
              <th style={{ padding: '12px', color: 'var(--muted)', fontSize: '12px', textTransform: 'uppercase' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredReports.length > 0 ? (
              filteredReports.map((r) => (
                <tr key={r.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '16px 12px', color: 'var(--text)' }}>
                    <p style={{ color: 'var(--text)', fontSize: '14px', margin: 0 }}>{r.title || r.content || 'Content Report'}</p>
                    <span style={{ color: 'var(--muted)', fontSize: '12px' }}>{r.reason || ''}</span>
                  </td>
                  <td style={{ padding: '16px 12px' }}>
                    <Badge variant="primary" style={{ fontSize: '10px' }}>
                      {r.content_type || 'content'}
                    </Badge>
                  </td>
                  <td style={{ padding: '16px 12px', color: 'var(--muted)', fontSize: '14px' }}>
                    {r.reporter_name || 'Anonymous'}
                  </td>
                  <td style={{ padding: '16px 12px' }}>
                    <Badge variant={r.status === 'pending' ? 'warning' : 'success'} style={{ fontSize: '11px' }}>
                      {r.status}
                    </Badge>
                  </td>
                  <td style={{ padding: '16px 12px' }}>
                    {r.status === 'pending' && (
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          onClick={() => handleReview(r.id, 'approve')}
                          className="btn btn-ghost btn-sm"
                          style={{ padding: '4px 12px', fontSize: '12px', color: 'var(--success)' }}
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleReview(r.id, 'reject')}
                          className="btn btn-ghost btn-sm"
                          style={{ padding: '4px 12px', fontSize: '12px', color: 'var(--error)' }}
                        >
                          Reject
                        </button>
                      </div>
                    )}
                    {r.status !== 'pending' && (
                      <span style={{ color: 'var(--muted)', fontSize: '12px' }}>{r.status}</span>
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} style={{ padding: '32px', textAlign: 'center', color: 'var(--muted)' }}>
                  No reports found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminReports;
