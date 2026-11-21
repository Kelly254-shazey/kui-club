import api from '../../services/api/index';

const eventService = {
  list: async (params = {}) => {
    const response = await api.get('/events', { params });
    return response.data;
  },

  detail: async (id) => {
    const response = await api.get(`/events/${id}`);
    return response.data;
  },

  create: async (eventData) => {
    const response = await api.post('/events', eventData);
    return response.data;
  },

  update: async (id, eventData) => {
    const response = await api.put(`/events/${id}`, eventData);
    return response.data;
  },

  delete: async (id) => {
    const response = await api.delete(`/events/${id}`);
    return response.data;
  },

  register: async (id) => {
    const response = await api.post(`/events/${id}/register`);
    return response.data;
  },

  cancelRegistration: async (id) => {
    const response = await api.delete(`/events/${id}/registration`);
    return response.data;
  },

  registrations: async (id) => {
    const response = await api.get(`/events/${id}/registrations`);
    return response.data;
  },
};

export default eventService;
