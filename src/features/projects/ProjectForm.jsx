import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import projectService from './projectService';

const TECH_TAGS = ['React', 'Node.js', 'Python', 'Java', 'C++', 'Flutter', 'Vue.js', 'Django', 'MongoDB', 'PostgreSQL', 'Tailwind CSS', 'TypeScript', 'Go', 'Rust', 'AWS', 'Docker'];

const ProjectForm = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isEdit = !!id;
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    source_code_link: '',
    demo_link: '',
    collaboration_available: false,
    technologies: [],
    screenshots: [],
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    setError('');
  };

  const handleTechToggle = (tech) => {
    setFormData((prev) => ({
      ...prev,
      technologies: prev.technologies.includes(tech)
        ? prev.technologies.filter((t) => t !== tech)
        : [...prev.technologies, tech],
    }));
  };

  const handleScreenshotChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.some((f) => f.size > 5 * 1024 * 1024)) {
      setError('Each screenshot must be under 5MB.');
      return;
    }
    if (files.some((f) => !f.type.startsWith('image/'))) {
      setError('Please select valid image files.');
      return;
    }
    setFormData((prev) => ({
      ...prev,
      screenshots: [...prev.screenshots, ...files],
    }));
  };

  const removeScreenshot = (index) => {
    setFormData((prev) => ({
      ...prev,
      screenshots: prev.screenshots.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!formData.title) {
      setError('Title is required.');
      return;
    }

    if (!formData.description) {
      setError('Description is required.');
      return;
    }

    setSaving(true);
    setUploadProgress(0);

    try {
      if (isEdit) {
        await projectService.update(id, formData, (p) => setUploadProgress(p));
      } else {
        await projectService.create(formData, (p) => setUploadProgress(p));
      }
      setMessage('Project saved successfully.');
      setSaving(false);
      setUploadProgress(100);
      setTimeout(() => navigate(`/projects/${id || 'new'}`), 1500);
    } catch {
      setError(isEdit ? 'Failed to update project.' : 'Failed to create project.');
      setSaving(false);
      setUploadProgress(0);
    }
  };

  const canPublish = user && ['student', 'member', 'trusted_contributor', 'administrator'].includes(user.role);

  if (!canPublish) {
    return (
      <div style={{ textAlign: 'center', padding: '64px 24px' }}>
        <div className="error-message" style={{ display: 'inline-block', marginBottom: '24px' }}>
          Project publishing not available for your role.
        </div>
        <Link to="/projects" className="btn btn-primary">
          Back to Projects
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <span className="section-label">Student Projects</span>
        <h1>{isEdit ? 'Edit Project' : 'Create Project'}</h1>
        <p>Publish your software project to the KUI Computing Club showcase.</p>
      </div>

      {error && <div className="error-message">{error}</div>}
      {message && <div className="success-message">{message}</div>}

      <div style={{ maxWidth: '700px', margin: '0 auto' }}>
        <div className="form-card">
          {saving ? (
            <div style={{ textAlign: 'center', padding: '48px 24px' }}>
              <div className="loading-container" style={{ justifyContent: 'center', padding: '0' }}>
                <div style={{ width: '100%', maxWidth: '400px' }}>
                  <div style={{ background: 'var(--border)', height: '8px', borderRadius: '4px', marginBottom: '12px' }}>
                    <div style={{ background: 'var(--primary)', height: '100%', borderRadius: '4px', width: `${uploadProgress}%` }} />
                  </div>
                  <p style={{ color: 'var(--muted)', fontSize: '14px' }}>Saving project... {uploadProgress}%</p>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div className="input-group">
                <label className="input-label">Project Title <span className="required">*</span></label>
                <input
                  type="text"
                  name="title"
                  className="input"
                  placeholder="e.g., Campus Navigation App"
                  value={formData.title}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="input-group">
                <label className="input-label">Description <span className="required">*</span></label>
                <textarea
                  name="description"
                  className="input"
                  rows={5}
                  placeholder="Describe your project, its purpose, and key features..."
                  value={formData.description}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="input-group">
                <label className="input-label">Technologies</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {TECH_TAGS.map((tech) => (
                    <button
                      key={tech}
                      type="button"
                      onClick={() => handleTechToggle(tech)}
                      className={`btn btn-ghost btn-sm ${formData.technologies.includes(tech) ? 'btn-primary' : ''}`}
                      style={{ padding: '6px 12px' }}
                    >
                      {tech}
                    </button>
                  ))}
                </div>
                <p style={{ color: 'var(--muted)', fontSize: '13px', marginTop: '6px' }}>
                  Selected: {formData.technologies.join(', ') || 'None'}
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="input-group">
                  <label className="input-label">Source Code Link</label>
                  <input
                    type="url"
                    name="source_code_link"
                    className="input"
                    placeholder="https://github.com/username/project"
                    value={formData.source_code_link}
                    onChange={handleChange}
                  />
                </div>
                <div className="input-group">
                  <label className="input-label">Demo Link</label>
                  <input
                    type="url"
                    name="demo_link"
                    className="input"
                    placeholder="https://project.vercel.app"
                    value={formData.demo_link}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="input-group">
                <label className="input-label">Screenshots</label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleScreenshotChange}
                />
                <p style={{ color: 'var(--muted)', fontSize: '13px', marginTop: '6px' }}>
                  Max 5MB per image. JPG, PNG, or WebP.
                </p>
                {formData.screenshots.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '12px' }}>
                    {formData.screenshots.map((file, index) => (
                      <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px', background: 'var(--background)', borderRadius: 'var(--radius)', fontSize: '13px' }}>
                        <span>📷 {file.name}</span>
                        <button
                          type="button"
                          onClick={() => removeScreenshot(index)}
                          style={{ background: 'var(--error)', color: 'var(--white)', border: 'none', borderRadius: '4px', width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: '12px' }}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="input-group">
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', color: 'var(--text)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    name="collaboration_available"
                    checked={formData.collaboration_available}
                    onChange={handleChange}
                  />
                  Open to collaboration
                </label>
                <p style={{ color: 'var(--muted)', fontSize: '13px', marginTop: '6px' }}>
                  Allow other students to request to collaborate on this project.
                </p>
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  type="submit"
                  className="btn btn-primary btn-lg"
                  disabled={saving}
                  style={{ flex: 1 }}
                >
                  {saving ? 'Saving...' : isEdit ? 'Update Project' : 'Publish Project'}
                </button>
                <Link to="/projects" className="btn btn-outline btn-lg" style={{ flex: 1, textAlign: 'center' }}>
                  Cancel
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>

      <div style={{ maxWidth: '700px', margin: '40px auto 0', padding: '0 24px' }}>
        <div className="card" style={{ padding: '24px' }}>
          <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Publishing Guidelines</h3>
          <ul style={{ listStyle: 'none', padding: 0 }}>
            <li style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', marginBottom: '12px', color: 'var(--text)' }}>
              <span style={{ color: 'var(--primary)', fontWeight: '600' }}>✓</span>
              Project publishing is open to all students regardless of membership status.
            </li>
            <li style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', marginBottom: '12px', color: 'var(--text)' }}>
              <span style={{ color: 'var(--primary)', fontWeight: '600' }}>✓</span>
              Screenshots must be under 5MB each (JPG, PNG, WebP).
            </li>
            <li style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', marginBottom: '12px', color: 'var(--text)' }}>
              <span style={{ color: 'var(--primary)', fontWeight: '600' }}>✓</span>
              Only you can edit or archive your own projects.
            </li>
            <li style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', marginBottom: '12px', color: 'var(--text)' }}>
              <span style={{ color: 'var(--primary)', fontWeight: '600' }}>✓</span>
              Mark "Open to collaboration" to allow teammates to join your project.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default ProjectForm;
