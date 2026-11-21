import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import adminService from './adminService';
import Loading from '../../components/common/Loading';

const AdminSettings = () => {
  const [settings, setSettings] = useState({});
  const [featureFlags, setFeatureFlags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [settingsRes, flagsRes] = await Promise.all([
          adminService.settings(),
          adminService.featureFlags(),
        ]);
        setSettings(settingsRes.data.data || settingsRes.data);
        setFeatureFlags(flagsRes.data.data || flagsRes.data);
      } catch {
        setError('Failed to load settings.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const handleToggleFlag = async (id, current) => {
    try {
      await adminService.updateFeatureFlag(id, !current);
      setFeatureFlags((prev) => prev.map((f) => f.id === id ? { ...f, enabled: !current } : f));
    } catch {
      setError('Failed to update feature flag.');
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminService.updateSettings(settings);
      setError('');
    } catch {
      setError('Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading text="Loading settings..." />;

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <span className="section-label">Admin</span>
            <h1>Platform Settings</h1>
            <p>Configure system settings and feature flags.</p>
          </div>
          <Link to="/admin/dashboard" className="btn btn-outline btn-sm">Back to Dashboard</Link>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px', marginTop: '24px' }}>
        <div className="card" style={{ padding: '24px' }}>
          <h3 style={{ color: 'var(--text)', marginBottom: '24px' }}>System Settings</h3>
          <form onSubmit={handleSaveSettings} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="input-group">
              <label className="input-label">Site Name</label>
              <input
                type="text"
                className="input"
                value={settings.site_name || 'KUI Computing Club'}
                onChange={(e) => setSettings({ ...settings, site_name: e.target.value })}
              />
            </div>
            <div className="input-group">
              <label className="input-label">Support Email</label>
              <input
                type="email"
                className="input"
                value={settings.support_email || 'computing@kibabii.ac.ke'}
                onChange={(e) => setSettings({ ...settings, support_email: e.target.value })}
              />
            </div>
            <div className="input-group">
              <label className="input-label">Registration Open</label>
              <select
                className="input"
                value={settings.registration_open !== false ? 'true' : 'false'}
                onChange={(e) => setSettings({ ...settings, registration_open: e.target.value === 'true' })}
              >
                <option value="true">Open</option>
                <option value="false">Closed</option>
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">Email Notifications</label>
              <select
                className="input"
                value={settings.email_notifications !== false ? 'true' : 'false'}
                onChange={(e) => setSettings({ ...settings, email_notifications: e.target.value === 'true' })}
              >
                <option value="true">Enabled</option>
                <option value="false">Disabled</option>
              </select>
            </div>
            <button
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={saving}
              style={{ alignSelf: 'flex-start' }}
            >
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </form>
        </div>

        <div className="card" style={{ padding: '24px' }}>
          <h3 style={{ color: 'var(--text)', marginBottom: '24px' }}>Feature Flags</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {featureFlags.length > 0 ? (
              featureFlags.map((f) => (
                <div key={f.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'var(--background)', borderRadius: 'var(--radius)' }}>
                  <span style={{ color: 'var(--text)', fontSize: '14px' }}>{f.name || f.flag}</span>
                  <button
                    onClick={() => handleToggleFlag(f.id, f.enabled)}
                    className={`btn btn-ghost btn-sm ${f.enabled ? 'btn-success' : 'btn-outline'}`}
                    style={{ padding: '4px 12px', fontSize: '12px' }}
                  >
                    {f.enabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>
              ))
            ) : (
              <p style={{ color: 'var(--muted)', textAlign: 'center', padding: '24px 0' }}>No feature flags found.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminSettings;
