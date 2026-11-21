import api from '../../services/api/index';

const adminService = {
  dashboard: async () => {
    const response = await api.get('/admin/dashboard');
    return response.data;
  },

  users: async (params = {}) => {
    const response = await api.get('/admin/users', { params });
    return response.data;
  },

  userDetail: async (id) => {
    const response = await api.get(`/admin/users/${id}`);
    return response.data;
  },

  assignRole: async (userId, roleId) => {
    const response = await api.post(`/admin/users/${userId}/roles`, { role_id: roleId });
    return response.data;
  },

  revokeRole: async (userId, roleId) => {
    const response = await api.delete(`/admin/users/${userId}/roles/${roleId}`);
    return response.data;
  },

  roles: async () => {
    const response = await api.get('/admin/roles');
    return response.data;
  },

  permissions: async () => {
    const response = await api.get('/admin/permissions');
    return response.data;
  },

  settings: async () => {
    const response = await api.get('/admin/settings');
    return response.data;
  },

  updateSettings: async (settings) => {
    const response = await api.put('/admin/settings', settings);
    return response.data;
  },

  featureFlags: async () => {
    const response = await api.get('/admin/feature-flags');
    return response.data;
  },

  updateFeatureFlag: async (id, enabled) => {
    const response = await api.patch(`/admin/feature-flags/${id}`, { enabled });
    return response.data;
  },

  reports: async (params = {}) => {
    const response = await api.get('/admin/reports', { params });
    return response.data;
  },

  reviewReport: async (id, decision) => {
    const response = await api.post(`/admin/reports/${id}/review`, { decision });
    return response.data;
  },

  moderateContent: async (id, action) => {
    const response = await api.post(`/admin/content/${id}/moderate`, { action });
    return response.data;
  },
};

export default adminService;
