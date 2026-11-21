import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import profileService from '../profiles/profileService';
import Loading from '../../components/common/Loading';
import Badge from '../../components/common/Badge';

const CURRENT_YEAR = new Date().getFullYear();

const ProfileView = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const targetId = id || user?.id;
        const response = await profileService.getPublicProfile(targetId);
        setProfile(response.data.data || response.data);
      } catch {
        setError('Failed to load profile.');
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [id, user?.id]);

  if (loading) return <Loading text="Loading profile..." />;

  if (error) return (
    <div style={{ textAlign: 'center', padding: '48px' }}>
      <div className="error-message" style={{ display: 'inline-block' }}>{error}</div>
    </div>
  );

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <span className="section-label">Profile</span>
            <h1>{profile?.display_name || profile?.first_name || 'User Profile'}</h1>
            <p style={{ color: 'var(--muted)' }}>
              {profile?.role ? profile.role.charAt(0).toUpperCase() + profile.role.slice(1) : 'Student'} &bull;
              Kibabii University
            </p>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <Link to="/profile/edit" className="btn btn-outline btn-sm">Edit Profile</Link>
            <Link to="/dashboard" className="btn btn-primary btn-sm">Back to Dashboard</Link>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: '40px', alignItems: 'start' }}>
        <div className="card" style={{ padding: '32px', position: 'sticky', top: '24px' }}>
          <div style={{ width: '120px', height: '120px', borderRadius: '50%', background: 'var(--primary-light)', margin: '0 auto 20px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '48px', color: 'var(--primary)', fontWeight: 'bold' }}>
            {(profile?.first_name || profile?.display_name || 'U').charAt(0)}
          </div>
          <h3 style={{ textAlign: 'center', color: 'var(--text)', marginBottom: '8px' }}>
            {profile?.display_name || profile?.first_name || 'User'}
          </h3>
          <p style={{ textAlign: 'center', color: 'var(--muted)', fontSize: '14px', marginBottom: '16px' }}>
            {profile?.role ? profile.role.charAt(0).toUpperCase() + profile.role.slice(1) : 'Student'}
          </p>
          <Badge variant="primary" style={{ marginBottom: '20px', fontSize: '11px' }}>
            Member since {CURRENT_YEAR}
          </Badge>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', background: 'var(--background)', borderRadius: 'var(--radius)' }}>
              <span style={{ fontSize: '20px' }}>📧</span>
              <span style={{ fontSize: '14px', color: 'var(--text)' }}>{profile?.email}</span>
            </div>
            {profile?.student_id && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', background: 'var(--background)', borderRadius: 'var(--radius)' }}>
                <span style={{ fontSize: '20px' }}>🎓</span>
                <span style={{ fontSize: '14px', color: 'var(--text)' }}>{profile.student_id}</span>
              </div>
            )}
            {profile?.department && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', background: 'var(--background)', borderRadius: 'var(--radius)' }}>
                <span style={{ fontSize: '20px' }}>����</span>
                <span style={{ fontSize: '14px', color: 'var(--text)' }}>{profile.department}</span>
              </div>
            )}
            {profile?.course && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', background: 'var(--background)', borderRadius: 'var(--radius)' }}>
                <span style={{ fontSize: '20px' }}>📖</span>
                <span style={{ fontSize: '14px', color: 'var(--text)' }}>{profile.course}</span>
              </div>
            )}
          </div>

          {profile?.bio && (
            <div style={{ marginTop: '20px', padding: '16px', background: 'var(--primary-light)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
              <p style={{ color: 'var(--primary-dark)', fontSize: '14px', lineHeight: '1.6' }}>{profile.bio}</p>
            </div>
          )}
        </div>

        <div>
          <div className="card" style={{ marginBottom: '24px', padding: '24px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>About</h3>
            <p style={{ color: 'var(--muted)', lineHeight: '1.8' }}>
              {profile?.bio || 'No bio available. Edit your profile to add information about yourself.'}
            </p>
          </div>

          <div className="card" style={{ marginBottom: '24px', padding: '24px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Membership</h3>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <p style={{ color: 'var(--text)', fontWeight: '600' }}>{profile?.membership_status || 'inactive'}</p>
                <span style={{ color: 'var(--muted)', fontSize: '13px' }}>Current membership status</span>
              </div>
              <Badge variant={profile?.membership_status === 'active' ? 'success' : 'warning'} style={{ fontSize: '11px' }}>
                {profile?.membership_status || 'inactive'}
              </Badge>
            </div>
          </div>

          <div className="card" style={{ marginBottom: '24px', padding: '24px' }}>
            <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Preferences</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'var(--background)', borderRadius: 'var(--radius)' }}>
                <span style={{ color: 'var(--text)' }}>Email Notifications</span>
                <span style={{ color: 'var(--muted)', fontSize: '13px' }}>Enabled</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'var(--background)', borderRadius: 'var(--radius)' }}>
                <span style={{ color: 'var(--text)' }}>Profile Visibility</span>
                <span style={{ color: 'var(--muted)', fontSize: '13px' }}>Public</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileView;
