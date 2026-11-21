import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import ideaService from './ideaService';
import Badge from '../../components/common/Badge';

const IDEA_STATUSES = ['Open for collaboration', 'In progress', 'Paused', 'Completed'];
const TechTags = [
  'React', 'Node.js', 'Python', 'Java', 'C++', 'Flutter', 'Vue.js',
  'Django', 'MongoDB', 'PostgreSQL', 'Tailwind CSS', 'TypeScript',
];
const CommonSkills = [
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'Go', 'Rust',
  'React', 'Vue.js', 'Angular', 'Node.js', 'Django', 'Flask', 'Spring',
  'MongoDB', 'PostgreSQL', 'MySQL', 'Redis', 'AWS', 'Docker', 'Kubernetes',
  'Git', 'Figma', 'UI/UX Design', 'Machine Learning', 'Data Analysis',
];

const IdeaForm = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isEdit = !!id;
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    status: 'Open for collaboration',
    required_skills: [],
    technologies: [],
    collaboration_preferences: 'Open to collaborators',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError('');
  };

  const handleSkillToggle = (skill) => {
    setFormData((prev) => ({
      ...prev,
      required_skills: prev.required_skills.includes(skill)
        ? prev.required_skills.filter((s) => s !== skill)
        : [...prev.required_skills, skill],
    }));
  };

  const handleTechToggle = (tech) => {
    setFormData((prev) => ({
      ...prev,
      technologies: prev.technologies.includes(tech)
        ? prev.technologies.filter((t) => t !== tech)
        : [...prev.technologies, tech],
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

    try {
      if (isEdit) {
        await ideaService.update(id, formData);
      } else {
        await ideaService.create(formData);
      }
      setMessage('Idea saved successfully.');
      setSaving(false);
      setTimeout(() => navigate(`/ideas/${id || 'new'}`), 1500);
    } catch {
      setError(isEdit ? 'Failed to update idea.' : 'Failed to create idea.');
      setSaving(false);
    }
  };

  const canCreate = user && ['student', 'member', 'trusted_contributor', 'administrator'].includes(user.role);

  if (!canCreate) {
    return (
      <div style={{ textAlign: 'center', padding: '64px 24px' }}>
        <div className="error-message" style={{ display: 'inline-block', marginBottom: '24px' }}>
          Idea creation not available for your role.
        </div>
        <Link to="/ideas" className="btn btn-primary">
          Back to Ideas
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <span className="section-label">Project Ideas</span>
        <h1>{isEdit ? 'Edit Idea' : 'Share Project Idea'}</h1>
        <p>Post a project idea to find collaborators.</p>
      </div>

      {error && <div className="error-message">{error}</div>}
      {message && <div className="success-message">{message}</div>}

      <div style={{ maxWidth: '700px', margin: '0 auto' }}>
        <div className="form-card">
          {saving ? (
            <div style={{ textAlign: 'center', padding: '48px 24px' }}>
              <div className="loading-container" style={{ justifyContent: 'center', padding: '0' }}>
                <p style={{ color: 'var(--muted)', fontSize: '14px' }}>Saving idea...</p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div className="input-group">
                <label className="input-label">Idea Title <span className="required">*</span></label>
                <input
                  type="text"
                  name="title"
                  className="input"
                  placeholder="e.g., Smart Library Management System"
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
                  placeholder="Describe your project idea, what it does, and what you're looking for..."
                  value={formData.description}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="input-group">
                <label className="input-label">Status</label>
                <select name="status" className="input" value={formData.status} onChange={handleChange}>
                  {IDEA_STATUSES.map((status) => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>

              <div className="input-group">
                <label className="input-label">Required Skills</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {CommonSkills.map((skill) => (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => handleSkillToggle(skill)}
                      className={`btn btn-ghost btn-sm ${formData.required_skills.includes(skill) ? 'btn-primary' : ''}`}
                      style={{ padding: '6px 12px' }}
                    >
                      {skill}
                    </button>
                  ))}
                </div>
                <p style={{ color: 'var(--muted)', fontSize: '13px', marginTop: '6px' }}>
                  Selected: {formData.required_skills.join(', ') || 'None'}
                </p>
              </div>

              <div className="input-group">
                <label className="input-label">Technologies</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {TechTags.map((tech) => (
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

              <div className="input-group">
                <label className="input-label">Collaboration Preferences</label>
                <select name="collaboration_preferences" className="input" value={formData.collaboration_preferences} onChange={handleChange}>
                  <option value="Open to collaborators">Open to collaborators</option>
                  <option value="Seeking specific skills">Seeking specific skills</option>
                  <option value="Not actively seeking">Not actively seeking</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  type="submit"
                  className="btn btn-primary btn-lg"
                  disabled={saving}
                  style={{ flex: 1 }}
                >
                  {saving ? 'Saving...' : isEdit ? 'Update Idea' : 'Share Idea'}
                </button>
                <Link to="/ideas" className="btn btn-outline btn-lg" style={{ flex: 1, textAlign: 'center' }}>
                  Cancel
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>

      <div style={{ maxWidth: '700px', margin: '40px auto 0', padding: '0 24px' }}>
        <div className="card" style={{ padding: '24px' }}>
          <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Idea Statuses</h3>
          <ul style={{ listStyle: 'none', padding: 0 }}>
            <li style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px', color: 'var(--text)' }}>
              <Badge variant="success" style={{ fontSize: '10px' }}>Open for collaboration</Badge>
              <span>Accepting collaboration requests from other students.</span>
            </li>
            <li style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px', color: 'var(--text)' }}>
              <Badge variant="primary" style={{ fontSize: '10px' }}>In progress</Badge>
              <span>Actively being developed by collaborators.</span>
            </li>
            <li style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px', color: 'var(--text)' }}>
              <Badge variant="warning" style={{ fontSize: '10px' }}>Paused</Badge>
              <span>Temporarily on hold.</span>
            </li>
            <li style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px', color: 'var(--text)' }}>
              <Badge variant="error" style={{ fontSize: '10px' }}>Completed</Badge>
              <span>Project finished and archived.</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default IdeaForm;
