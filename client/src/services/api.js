import axios from 'axios';

const AUTH_SKIP_INTERCEPT_PATHS = [
  '/auth/me',
  '/auth/login',
  '/auth/register',
  '/auth/logout',
];

let onUnauthorized = null;

export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';
    const shouldSkip = AUTH_SKIP_INTERCEPT_PATHS.some((path) =>
      requestUrl.includes(path)
    );

    if (status === 401 && !shouldSkip && typeof onUnauthorized === 'function') {
      onUnauthorized();
    }

    return Promise.reject(error);
  }
);

export default api;
