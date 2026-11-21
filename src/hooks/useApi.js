import { useState, useCallback } from 'react';
import api from '../../services/api';

export function useApi() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const request = useCallback(async (method, url, data = null, config = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api[method](url, data, config);
      setLoading(false);
      return response.data;
    } catch (err) {
      setLoading(false);
      const message =
        err.response?.data?.message ||
        err.message ||
        'An unexpected error occurred.';
      setError(message);
      throw err;
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return { loading, error, request, clearError };
}
