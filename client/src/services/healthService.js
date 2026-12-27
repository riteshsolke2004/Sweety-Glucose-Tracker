import api from './api.js';

export const checkApiHealth = async () => {
  const response = await api.get('/health');
  return response.data;
};
