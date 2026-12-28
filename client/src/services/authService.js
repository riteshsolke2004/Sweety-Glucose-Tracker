import api from './api.js';

export const registerUser = async ({ name, email, password, role = 'PATIENT' }) => {
  const response = await api.post('/auth/register', {
    name,
    email,
    password,
    role,
  });
  return response.data;
};

export const loginUser = async ({ email, password }) => {
  const response = await api.post('/auth/login', { email, password });
  return response.data;
};

export const logoutUser = async () => {
  const response = await api.post('/auth/logout');
  return response.data;
};

export const fetchCurrentUser = async () => {
  const response = await api.get('/auth/me');
  return response.data;
};
