import api from '../../services/api/index';

const ideaService = {
  list: async (params = {}) => {
    const response = await api.get('/ideas', { params });
    return response.data;
  },

  detail: async (id) => {
    const response = await api.get(`/ideas/${id}`);
    return response.data;
  },

  create: async (ideaData) => {
    const response = await api.post('/ideas', ideaData);
    return response.data;
  },

  update: async (id, ideaData) => {
    const response = await api.put(`/ideas/${id}`, ideaData);
    return response.data;
  },

  delete: async (id) => {
    const response = await api.delete(`/ideas/${id}`);
    return response.data;
  },

  collaborationRequests: {
    list: async (id) => {
      const response = await api.get(`/ideas/${id}/collaboration-requests`);
      return response.data;
    },
    create: async (id, message) => {
      const response = await api.post(`/ideas/${id}/collaboration-requests`, { message });
      return response.data;
    },
    respond: async (requestId, decision) => {
      const response = await api.put(`/collaboration-requests/${requestId}`, { decision });
      return response.data;
    },
    listAll: async () => {
      const response = await api.get('/collaboration-requests');
      return response.data;
    },
  },

  invitations: {
    create: async (id, collaboratorId) => {
      const response = await api.post(`/ideas/${id}/invitations`, { collaborator_id: collaboratorId });
      return response.data;
    },
  },
};

export default ideaService;
