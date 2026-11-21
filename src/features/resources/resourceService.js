import api from '../../services/api/index';

const resourceService = {
  list: async (params = {}) => {
    const response = await api.get('/resources', { params });
    return response.data;
  },

  detail: async (id) => {
    const response = await api.get(`/resources/${id}`);
    return response.data;
  },

  upload: async (file, metadata, onProgress) => {
    const formData = new FormData();
    formData.append('file', file);
    if (metadata.title) formData.append('title', metadata.title);
    if (metadata.category) formData.append('category', metadata.category);
    if (metadata.course_unit) formData.append('course_unit', metadata.course_unit);
    if (metadata.academic_year) formData.append('academic_year', metadata.academic_year);
    if (metadata.description) formData.append('description', metadata.description);

    const response = await api.post('/resources', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (progressEvent) => {
        if (onProgress) {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          onProgress(percentCompleted);
        }
      },
    });
    return response.data;
  },

  update: async (id, metadata) => {
    const response = await api.put(`/resources/${id}`, metadata);
    return response.data;
  },

  delete: async (id) => {
    const response = await api.delete(`/resources/${id}`);
    return response.data;
  },

  categories: async () => {
    const response = await api.get('/resources/categories');
    return response.data;
  },

  search: async (query, params = {}) => {
    const response = await api.get('/resources/search', {
      params: { q: query, ...params },
    });
    return response.data;
  },

  versions: async (id) => {
    const response = await api.get(`/resources/${id}/versions`);
    return response.data;
  },

  uploadVersion: async (id, file, onProgress) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post(`/resources/${id}/versions`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (progressEvent) => {
        if (onProgress) {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          onProgress(percentCompleted);
        }
      },
    });
    return response.data;
  },

  download: async (id) => {
    const response = await api.get(`/resources/${id}/download`, {
      responseType: 'blob',
    });
    return response.data;
  },
};

export default resourceService;
