import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import resourceService from './resourceService';

const RESOURCE_CATEGORIES = [
  'Lecture Notes',
  'Past Examination Papers',
  'Tutorials',
  'Practical Exercises',
  'Other Academic Materials',
];

const ALLOWED_TYPES = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain', 'image/jpeg', 'image/png'];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

const ResourceUpload = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams();
  const [file, setFile] = useState(null);
  const [isEditMode] = useState(!!id);
  const [formData, setFormData] = useState({
    title: '',
    category: '',
    course_unit: '',
    academic_year: '',
    description: '',
  });
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (id) {
      const loadResource = async () => {
        try {
          const response = await resourceService.detail(id);
          const resource = response.data.data || response.data;
          setFormData({
            title: resource.title || '',
            category: resource.category || '',
            course_unit: resource.course_unit || '',
            academic_year: resource.academic_year || '',
            description: resource.description || '',
          });
        } catch {
          setError('Failed to load resource for editing.');
        }
      };
      loadResource();
    }
  }, [id]);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    if (!ALLOWED_TYPES.includes(selectedFile.type)) {
      setError('Invalid file type. Allowed: PDF, DOC, DOCX, TXT, JPG, PNG.');
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError('File size must be under 10MB.');
      return;
    }

    setFile(selectedFile);
    setError('');
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!file && !isEditMode) {
      setError('Please select a file to upload.');
      return;
    }

    if (!formData.title) {
      setError('Title is required.');
      return;
    }

    if (!formData.category) {
      setError('Please select a category.');
      return;
    }

    setUploading(true);
    setProgress(0);

    try {
      if (isEditMode && id) {
        await resourceService.update(id, formData);
        setMessage('Resource updated successfully.');
      } else {
        await resourceService.upload(
          file,
          {
            title: formData.title,
            category: formData.category,
            course_unit: formData.course_unit,
            academic_year: formData.academic_year,
            description: formData.description,
          },
          (percent) => setProgress(percent)
        );
        setMessage('Resource uploaded successfully.');
      }
      setUploading(false);
      setProgress(100);
      setTimeout(() => navigate('/resources'), 1500);
    } catch {
      setError(isEditMode ? 'Update failed. Please try again.' : 'Upload failed. Please try again.');
      setUploading(false);
      setProgress(0);
    }
  };

  const canUpload = user && ['student', 'member', 'trusted_contributor', 'administrator'].includes(user.role);

  if (!canUpload) {
    return (
      <div style={{ textAlign: 'center', padding: '64px 24px' }}>
        <div className="error-message" style={{ display: 'inline-block', marginBottom: '24px' }}>
          Upload access not available for your role.
        </div>
        <Link to="/resources" className="btn btn-primary">
          Back to Resources
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <span className="section-label">Academic Resources</span>
        <h1>{isEditMode ? 'Edit Resource' : 'Upload Resource'}</h1>
        <p>{isEditMode ? 'Update your academic resource.' : 'Share academic materials with the KUI Computing Club community.'}</p>
      </div>

      {error && <div className="error-message">{error}</div>}
      {message && <div className="success-message">{message}</div>}

      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        <div className="form-card">
          {uploading ? (
            <div style={{ textAlign: 'center', padding: '48px 24px' }}>
              <div className="loading-container" style={{ justifyContent: 'center', padding: '0' }}>
                <div style={{ width: '100%', maxWidth: '300px' }}>
                  <div style={{ background: 'var(--border)', height: '8px', borderRadius: '4px', marginBottom: '12px' }}>
                    <div style={{ background: 'var(--primary)', height: '100%', borderRadius: '4px', width: `${progress}%` }} />
                  </div>
                  <p style={{ color: 'var(--muted)', fontSize: '14px' }}>{isEditMode ? 'Updating...' : 'Uploading...'} {progress}%</p>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div className="input-group">
                <label className="input-label">Title <span className="required">*</span></label>
                <input
                  type="text"
                  name="title"
                  className="input"
                  placeholder="e.g., React Lecture Notes - Week 1"
                  value={formData.title}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="input-group">
                <label className="input-label">Category <span className="required">*</span></label>
                <select name="category" className="input" value={formData.category} onChange={handleChange} required>
                  <option value="">Select category</option>
                  {RESOURCE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div className="input-group">
                <label className="input-label">Course Unit</label>
                <input
                  type="text"
                  name="course_unit"
                  className="input"
                  placeholder="e.g., COM 101 - Introduction to Programming"
                  value={formData.course_unit}
                  onChange={handleChange}
                />
              </div>

              <div className="input-group">
                <label className="input-label">Academic Year</label>
                <input
                  type="text"
                  name="academic_year"
                  className="input"
                  placeholder="e.g., 2025/2026"
                  value={formData.academic_year}
                  onChange={handleChange}
                />
              </div>

              <div className="input-group">
                <label className="input-label">Description</label>
                <textarea
                  name="description"
                  className="input"
                  rows={4}
                  placeholder="Brief description of what this resource covers..."
                  value={formData.description}
                  onChange={handleChange}
                />
              </div>

              {!isEditMode && (
                <div className="input-group">
                  <label className="input-label">File <span className="required">*</span></label>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.txt,.jpg,.png"
                    onChange={handleFileChange}
                    required
                  />
                  <p style={{ color: 'var(--muted)', fontSize: '13px', marginTop: '6px' }}>
                    Allowed: PDF, DOC, DOCX, TXT, JPG, PNG. Max size: 10MB.
                  </p>
                </div>
              )}

              <button type="submit" className="btn btn-primary btn-lg" disabled={uploading} style={{ alignSelf: 'flex-start' }}>
                {uploading ? (isEditMode ? 'Updating...' : 'Uploading...') : isEditMode ? 'Update Resource' : 'Upload Resource'}
              </button>
            </form>
          )}
        </div>
      </div>

      {!isEditMode && (
        <div style={{ maxWidth: '600px', margin: '40px auto 0', padding: '0 24px' }}>
          <div className="card" style={{ padding: '24px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Upload Guidelines</h3>
            <ul style={{ listStyle: 'none', padding: 0 }}>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', marginBottom: '12px', color: 'var(--text)' }}>
                <span style={{ color: 'var(--primary)', fontWeight: '600' }}>✓</span>
                File must be under 10MB in size.
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', marginBottom: '12px', color: 'var(--text)' }}>
                <span style={{ color: 'var(--primary)', fontWeight: '600' }}>✓</span>
                Supported formats: PDF, DOC, DOCX, TXT, JPG, PNG.
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', marginBottom: '12px', color: 'var(--text)' }}>
                <span style={{ color: 'var(--primary)', fontWeight: '600' }}>✓</span>
                Resources are reviewed before publication (unless you are a Trusted Contributor).
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', marginBottom: '12px', color: 'var(--text)' }}>
                <span style={{ color: 'var(--primary)', fontWeight: '600' }}>✓</span>
                Do not upload copyrighted material without permission.
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

export default ResourceUpload;
