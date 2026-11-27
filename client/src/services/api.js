import axios from 'axios';

export const AUTH_TOKEN_KEY = 'campusconnect_token';

function normalizeApiBaseUrl(rawValue) {
  if (!rawValue) return '/api';
  const trimmed = rawValue.trim().replace(/\/+$/, '');
  if (/^https?:\/\//i.test(trimmed) && !/\/api$/i.test(trimmed)) {
    return `${trimmed}/api`;
  }
  return trimmed;
}

const baseURL = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL);

export const api = axios.create({
  baseURL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const url = error.config?.url || '';
      if (!url.includes('/auth/login') && !url.includes('/auth/register')) {
        localStorage.removeItem(AUTH_TOKEN_KEY);
        window.dispatchEvent(new Event('campusconnect:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export function resolveUploadUrl(imageUrl) {
  if (!imageUrl) return '';
  if (/^https?:\/\//i.test(imageUrl)) return imageUrl;
  const apiBase = import.meta.env.VITE_API_BASE_URL;
  if (apiBase && /^https?:\/\//i.test(apiBase)) {
    const origin = apiBase.replace(/\/api\/?$/, '');
    return `${origin}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
  }
  return imageUrl;
}

export function extractApiError(error) {
  const details = error.response?.data?.details;
  if (details && typeof details === 'object') {
    const firstDetail = Object.values(details)[0];
    if (typeof firstDetail === 'string') {
      return `${error.response?.data?.message || 'Validation error'}: ${firstDetail}`;
    }
  }
  if (error.response?.status === 405 && !import.meta.env.VITE_API_BASE_URL) {
    return 'Backend API URL is not configured for this deployment. Set VITE_API_BASE_URL to your Express backend /api URL and redeploy.';
  }
  if (error.response?.data?.message) {
    return error.response.data.message;
  }
  if (error.code === 'ECONNABORTED') {
    return 'Request timed out while contacting the server.';
  }
  if (error.message === 'Network Error') {
    return 'Unable to reach the CampusConnect AI backend. Ensure the server is running.';
  }
  return error.message || 'An unexpected error occurred.';
}

export async function fetchHealthStatus() {
  const { data } = await api.get('/health');
  return data;
}
