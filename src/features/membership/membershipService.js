import api from '../../services/api/index';

const membershipService = {
  plans: async () => {
    const response = await api.get('/membership/plans');
    return response.data;
  },

  subscribe: async (planData) => {
    const response = await api.post('/membership/subscribe', planData);
    return response.data;
  },

  status: async () => {
    const response = await api.get('/membership/status');
    return response.data;
  },

  payments: async (params = {}) => {
    const response = await api.get('/membership/payments', { params });
    return response.data;
  },

  initiatePayment: async (paymentData) => {
    const response = await api.post('/payments/initiate', paymentData);
    return response.data;
  },

  paymentCallback: async (callbackData) => {
    const response = await api.post('/payments/callback', callbackData);
    return response.data;
  },

  entitlements: async () => {
    const response = await api.get('/membership/entitlements');
    return response.data;
  },
};

export default membershipService;
