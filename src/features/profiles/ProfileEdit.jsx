import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import profileService from '../profiles/profileService';

const ProfileEdit = () => {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    student_id: '',
    department: '',
    course: '',
    bio: '',
  });
  const [avatar, setAvatar] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError('Avatar must be smaller than 5MB.');
        return;
      }
      if (!file.type.startsWith('image/')) {
        setError('Please select a valid image file.');
        return;
      }
      setAvatar(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

      const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');

    try {
      await profileService.updateProfile(formData);
      if (avatar) {
        await profileService.uploadAvatar(avatar);
      }
      setMessage('Profile updated successfully.');
      setSaving(false);
    } catch {
      setError('Failed to update profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="page-header" style={{ marginBottom: '24px' }}>
        <span className="section-label">Profile</span>
        <h1>Edit Profile</h1>
        <p>Update your personal information and preferences.</p>
      </div>

      {error && <div className="error-message">{error}</div>}
      {message && <div className="success-message">{message}</div>}

      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        <div className="form-card">
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
            <div style={{ position: 'relative' }}>
              <img
                src={avatarPreview || (user?.avatar_url || '/kibabii-logo.jpg')}
                alt="Profile avatar"
                style={{ width: '120px', height: '120px', borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--border)' }}
              />
              {avatarPreview && (
                <button
                  type="button"
                  onClick={() => {
                    setAvatar(null);
                    setAvatarPreview(null);
                  }}
                  style={{ position: 'absolute', bottom: '0', right: '0', background: 'var(--error)', color: 'var(--white)', border: 'none', borderRadius: '50%', width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: '12px' }}
                >
                  ×
                </button>
              )}
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', color: 'var(--text)', cursor: 'pointer' }}>
              <input type="file" accept="image/*" onChange={handleAvatarChange} style={{ display: 'none' }} />
              <span style={{ color: 'var(--primary)', fontWeight: '500' }}>Change avatar</span>
            </label>
            <p style={{ color: 'var(--muted)', fontSize: '13px' }}>Max 5MB. JPG, PNG, or WebP.</p>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div className="input-group">
                <label className="input-label">First Name <span className="required">*</span></label>
                <input
                  type="text"
                  name="first_name"
                  className="input"
                  placeholder="John"
                  value={formData.first_name}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="input-group">
                <label className="input-label">Last Name <span className="required">*</span></label>
                <input
                  type="text"
                  name="last_name"
                  className="input"
                  placeholder="Doe"
                  value={formData.last_name}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <label className="input-label">Email Address <span className="required">*</span></label>
              <input
                type="email"
                name="email"
                className="input"
                placeholder="you@kibabii.ac.ke"
                value={formData.email}
                onChange={handleChange}
                required
                autoComplete="email"
              />
            </div>

            <div className="input-group">
              <label className="input-label">Student ID</label>
              <input
                type="text"
                name="student_id"
                className="input"
                placeholder="e.g., COM/2021/001"
                value={formData.student_id}
                onChange={handleChange}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div className="input-group">
                <label className="input-label">Department</label>
                <input
                  type="text"
                  name="department"
                  className="input"
                  placeholder="Computing & Informatics"
                  value={formData.department}
                  onChange={handleChange}
                />
              </div>
              <div className="input-group">
                <label className="input-label">Course</label>
                <input
                  type="text"
                  name="course"
                  className="input"
                  placeholder="BSc Computer Science"
                  value={formData.course}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="input-group">
              <label className="input-label">Bio</label>
              <textarea
                name="bio"
                className="input"
                rows={4}
                placeholder="Tell us about yourself, your interests, and your tech journey..."
                value={formData.bio}
                onChange={handleChange}
              />
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button type="submit" className="btn btn-primary btn-lg" disabled={saving} style={{ flex: 1 }}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
              <Link to="/profile" className="btn btn-outline btn-lg" style={{ flex: 1, textAlign: 'center' }}>Cancel</Link>
            </div>
          </form>
        </div>
      </div>
    </>
  );
};

export default ProfileEdit;
