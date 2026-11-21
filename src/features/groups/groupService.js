import api from '../../services/api/index';

const groupService = {
  list: async (params = {}) => {
    const response = await api.get('/groups', { params });
    return response.data;
  },

  detail: async (id) => {
    const response = await api.get(`/groups/${id}`);
    return response.data;
  },

  create: async (groupData) => {
    const response = await api.post('/groups', groupData);
    return response.data;
  },

  update: async (id, groupData) => {
    const response = await api.put(`/groups/${id}`, groupData);
    return response.data;
  },

  delete: async (id) => {
    const response = await api.delete(`/groups/${id}`);
    return response.data;
  },

  join: async (id) => {
    const response = await api.post(`/groups/${id}/join`);
    return response.data;
  },

  leave: async (id) => {
    const response = await api.delete(`/groups/${id}/join`);
    return response.data;
  },

  members: async (id) => {
    const response = await api.get(`/groups/${id}/members`);
    return response.data;
  },
};

export default groupService;
