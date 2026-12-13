import axios from 'axios';

export const TOKEN_KEY = 'scpp_token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 20000,
});

// Attach the login token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the token has expired or the account was blocked, log the user out everywhere
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const hadToken = Boolean(localStorage.getItem(TOKEN_KEY));
    const isAuthCall = error.config?.url?.startsWith('/auth/login');
    if (hadToken && !isAuthCall && (status === 401 || (status === 403 && /blocked/i.test(error.response?.data?.message)))) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event('auth:logout'));
    }
    return Promise.reject(error);
  }
);

export function errorMessage(error) {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.code === 'ECONNABORTED') return 'The server is taking too long. Please try again.';
  if (!error.response) return 'Cannot reach the server. Please check your connection.';
  return 'Something went wrong';
}

export default api;
