import api from './api.js';

export const fetchReadings = async (params = {}) => {
  const response = await api.get('/readings', { params });
  return response.data;
};

export const createReading = async ({ date, slot, value }) => {
  const response = await api.post('/readings', { date, slot, value });
  return response.data;
};

export const updateReading = async (id, { date, slot, value }) => {
  const response = await api.put(`/readings/${id}`, { date, slot, value });
  return response.data;
};

export const deleteReading = async (id) => {
  const response = await api.delete(`/readings/${id}`);
  return response.data;
};
