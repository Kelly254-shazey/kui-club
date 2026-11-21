import api from '../../services/api/index';

const notificationService = {
  list: async (params = {}) => {
    const response = await api.get('/notifications', { params });
    return response.data;
  },

  markRead: async (id) => {
    const response = await api.post(`/notifications/${id}/read`);
    return response.data;
  },

  readAll: async () => {
    const response = await api.post('/notifications/read-all');
    return response.data;
  },

  preferences: async () => {
    const response = await api.get('/notifications/preferences');
    return response.data;
  },

  updatePreferences: async (preferences) => {
    const response = await api.put('/notifications/preferences', preferences);
    return response.data;
  },
};

export default notificationService;
