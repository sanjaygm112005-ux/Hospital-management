import axios from 'axios';

function normalizeApiBaseUrl(raw?: string): string {
  const trimmed = (raw || '').trim().replace(/\/+$/, '');
  if (!trimmed) return '/api';
  if (/^https?:\/\//i.test(trimmed) && !trimmed.endsWith('/api')) {
    return `${trimmed}/api`;
  }
  return trimmed;
}

const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL);

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('medicare_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    const contentType = String(response.headers?.['content-type'] || '');
    if (contentType.includes('text/html') || typeof response.data === 'string') {
      return Promise.reject(
        new Error(
          'Backend API is not connected. Set VITE_API_BASE_URL to your live Render backend URL (ending with /api) and redeploy.'
        )
      );
    }
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      const currentPath = window.location.pathname;
      if (currentPath !== '/login' && currentPath !== '/register') {
        localStorage.removeItem('medicare_token');
        localStorage.removeItem('medicare_user');
      }
    }
    return Promise.reject(error);
  }
);

export function getApiErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError(err)) {
    const detail = err.response?.data?.detail;
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail) && detail.length > 0 && detail[0]?.msg) {
      return String(detail[0].msg).replace(/^Value error,\s*/i, '');
    }
    if (!err.response) {
      return 'Cannot reach the backend API server. Verify Render is running and CORS_ORIGINS includes this frontend URL.';
    }
  }
  if (err instanceof Error && err.message.includes('Backend API is not connected')) {
    return err.message;
  }
  return fallback;
}
