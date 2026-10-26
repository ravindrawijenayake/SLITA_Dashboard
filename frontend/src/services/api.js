import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('slita_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  const devUser = localStorage.getItem('slita_dev_user_id');
  if (devUser) {
    config.headers['x-dev-user-id'] = devUser;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.error || error.message || 'An error occurred';
    return Promise.reject(new Error(message));
  }
);

export default api;
