import api from '../../services/api/index';

const questionService = {
  list: async (params = {}) => {
    const response = await api.get('/questions', { params });
    return response.data;
  },

  detail: async (id) => {
    const response = await api.get(`/questions/${id}`);
    return response.data;
  },

  create: async (questionData) => {
    const response = await api.post('/questions', questionData);
    return response.data;
  },

  update: async (id, questionData) => {
    const response = await api.put(`/questions/${id}`, questionData);
    return response.data;
  },

  delete: async (id) => {
    const response = await api.delete(`/questions/${id}`);
    return response.data;
  },

  answers: {
    list: async (id) => {
      const response = await api.get(`/questions/${id}/answers`);
      return response.data;
    },
    create: async (id, content) => {
      const response = await api.post(`/questions/${id}/answers`, { content });
      return response.data;
    },
    update: async (questionId, answerId, content) => {
      const response = await api.put(`/answers/${answerId}`, { content });
      return response.data;
    },
    delete: async (questionId, answerId) => {
      const response = await api.delete(`/answers/${answerId}`);
      return response.data;
    },
    accept: async (questionId, answerId) => {
      const response = await api.post(`/questions/${questionId}/answers/${answerId}/accept`);
      return response.data;
    },
  },

  categories: async () => {
    const response = await api.get('/questions/categories');
    return response.data;
  },

  search: async (query, params = {}) => {
    const response = await api.get('/questions/search', {
      params: { q: query, ...params },
    });
    return response.data;
  },
};

export default questionService;
