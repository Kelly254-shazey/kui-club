import api from '../../services/api/index';

const DEV_BYPASS = import.meta.env.VITE_DEV_BYPASS_AUTH === 'true' && import.meta.env.DEV;

const mockResponse = (data) => ({ data: { data, success: true } });

const mockAdmin = {
  dashboard: async () => mockResponse({
    total_users: 0,
    new_users_today: 0,
    active_members: 0,
    membership_rate: 0,
    total_resources: 0,
    pending_resources: 0,
    total_events: 0,
    upcoming_events: 0,
    total_reports: 0,
    pending_reports: 0,
    total_groups: 0,
    total_group_members: 0,
    recent_users: [],
  }),
  users: async () => mockResponse([]),
  userDetail: async () => mockResponse({}),
  assignRole: async () => mockResponse({ success: true }),
  revokeRole: async () => mockResponse({ success: true }),
  roles: async () => mockResponse([]),
  permissions: async () => mockResponse([]),
  settings: async () => mockResponse({}),
  updateSettings: async () => mockResponse({ success: true }),
  featureFlags: async () => mockResponse([]),
  updateFeatureFlag: async () => mockResponse({ success: true }),
  reports: async () => mockResponse([]),
  reviewReport: async () => mockResponse({ success: true }),
  moderateContent: async () => mockResponse({ success: true }),
};

const adminService = DEV_BYPASS ? mockAdmin : {
  dashboard: async () => api.get('/admin/dashboard'),
  users: async (params = {}) => api.get('/admin/users', { params }),
  userDetail: async (id) => api.get(`/admin/users/${id}`),
  assignRole: async (userId, roleId) => api.post(`/admin/users/${userId}/roles`, { role_id: roleId }),
  revokeRole: async (userId, roleId) => api.delete(`/admin/users/${userId}/roles/${roleId}`),
  roles: async () => api.get('/admin/roles'),
  permissions: async () => api.get('/admin/permissions'),
  settings: async () => api.get('/admin/settings'),
  updateSettings: async (settings) => api.put('/admin/settings', settings),
  featureFlags: async () => api.get('/admin/feature-flags'),
  updateFeatureFlag: async (id, enabled) => api.patch(`/admin/feature-flags/${id}`, { enabled }),
  reports: async (params = {}) => api.get('/admin/reports', { params }),
  reviewReport: async (id, decision) => api.post(`/admin/reports/${id}/review`, { decision }),
  moderateContent: async (id, action) => api.post(`/admin/content/${id}/moderate`, { action }),
};

export default adminService;