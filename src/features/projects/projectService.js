import api from '../../services/api/index';

const projectService = {
  list: async (params = {}) => {
    const response = await api.get('/projects', { params });
    return response.data;
  },

  detail: async (id) => {
    const response = await api.get(`/projects/${id}`);
    return response.data;
  },

  create: async (projectData, onProgress) => {
    const formData = new FormData();
    formData.append('title', projectData.title);
    formData.append('description', projectData.description);
    formData.append('source_code_link', projectData.source_code_link || '');
    formData.append('demo_link', projectData.demo_link || '');
    formData.append('collaboration_available', projectData.collaboration_available ? 'true' : 'false');

    if (projectData.technologies) {
      formData.append('technologies', JSON.stringify(projectData.technologies));
    }

    if (projectData.screenshots) {
      projectData.screenshots.forEach((file) => {
        formData.append('screenshots', file);
      });
    }

    const response = await api.post('/projects', formData, {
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

  update: async (id, projectData, onProgress) => {
    const formData = new FormData();
    formData.append('_method', 'PUT');
    formData.append('title', projectData.title);
    formData.append('description', projectData.description);
    formData.append('source_code_link', projectData.source_code_link || '');
    formData.append('demo_link', projectData.demo_link || '');
    formData.append('collaboration_available', projectData.collaboration_available ? 'true' : 'false');

    if (projectData.technologies) {
      formData.append('technologies', JSON.stringify(projectData.technologies));
    }

    if (projectData.screenshots) {
      projectData.screenshots.forEach((file) => {
        formData.append('screenshots', file);
      });
    }

    const response = await api.post(`/projects/${id}`, formData, {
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

  delete: async (id) => {
    const response = await api.delete(`/projects/${id}`);
    return response.data;
  },

  comments: {
    list: async (id) => {
      const response = await api.get(`/projects/${id}/comments`);
      return response.data;
    },
    create: async (id, content) => {
      const response = await api.post(`/projects/${id}/comments`, { content });
      return response.data;
    },
  },

  ratings: {
    list: async (id) => {
      const response = await api.get(`/projects/${id}/ratings`);
      return response.data;
    },
    create: async (id, rating) => {
      const response = await api.post(`/projects/${id}/ratings`, { rating });
      return response.data;
    },
  },
};

export default projectService;
