import axios from 'axios';
import { API_CONFIG } from '../../app/config/apiConfig';

const DEV_BYPASS = import.meta.env.VITE_DEV_BYPASS_AUTH === 'true' && import.meta.env.DEV;

const api = axios.create({
  baseURL: `${API_CONFIG.BASE_URL}${API_CONFIG.API_PREFIX}`,
  timeout: API_CONFIG.TIMEOUT,
  headers: API_CONFIG.HEADERS,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('kui_auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (DEV_BYPASS) {
      // In dev-bypass mode the backend is not running; swallow API errors
      // and let components handle missing data gracefully.
      return Promise.reject(error);
    }
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('kui_auth_token');
      localStorage.removeItem('kui_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
