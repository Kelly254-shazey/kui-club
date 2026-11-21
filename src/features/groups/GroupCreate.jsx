import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import groupService from './groupService';

const GroupCreate = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams();
  const [isEditMode] = useState(!!id);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
  });
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (id) {
      const loadGroup = async () => {
        try {
          const response = await groupService.detail(id);
          const group = response.data.data || response.data;
          setFormData({
            name: group.name || '',
            description: group.description || '',
          });
        } catch {
          setError('Failed to load group for editing.');
        }
      };
      loadGroup();
    }
  }, [id]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!formData.name) {
      setError('Group name is required.');
      return;
    }

    setCreating(true);

    try {
      if (isEditMode && id) {
        await groupService.update(id, formData);
        setMessage('Group updated successfully.');
      } else {
        await groupService.create(formData);
        setMessage('Group created successfully.');
      }
      setCreating(false);
      setTimeout(() => navigate('/groups'), 1500);
    } catch {
      setError(isEditMode ? 'Update failed. Please try again.' : 'Create failed. Please try again.');
      setCreating(false);
    }
  };

  const canCreate = user && ['student', 'member', 'trusted_contributor', 'administrator'].includes(user.role);

  if (!canCreate) {
    return (
      <div style={{ textAlign: 'center', padding: '64px 24px' }}>
        <div className="error-message" style={{ display: 'inline-block', marginBottom: '24px' }}>
          Group creation not available for your role.
        </div>
        <Link to="/groups" className="btn btn-primary">
          Back to Groups
        </Link>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto', padding: '32px' }}>
      <div className="page-header" style={{ marginBottom: '24px' }}>
        <Link to="/groups" className="btn btn-outline btn-sm" style={{ marginBottom: '16px', display: 'inline-block' }}>
          Back to Groups
        </Link>
        <span className="section-label">Groups</span>
        <h1>{isEditMode ? 'Edit Group' : 'Create Group'}</h1>
        <p>{isEditMode ? 'Update your group details.' : 'Create a new interest group for the community.'}</p>
      </div>

      {error && <div className="error-message">{error}</div>}
      {message && <div className="success-message">{message}</div>}

      <div className="card" style={{ padding: '32px' }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="input-group">
            <label className="input-label">Group Name <span className="required">*</span></label>
            <input
              type="text"
              name="name"
              className="input"
              placeholder="e.g., Web Development"
              value={formData.name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="input-group">
            <label className="input-label">Description</label>
            <textarea
              name="description"
              className="input"
              rows={5}
              placeholder="Describe what this group is about..."
              value={formData.description}
              onChange={handleChange}
            />
          </div>

          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={creating}
              style={{ flex: 1 }}
            >
              {creating ? (isEditMode ? 'Updating...' : 'Creating...') : isEditMode ? 'Update Group' : 'Create Group'}
            </button>
            <Link to="/groups" className="btn btn-outline btn-lg" style={{ flex: 1, textAlign: 'center' }}>
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
};

export default GroupCreate;
