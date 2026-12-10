import axios, { AxiosError } from 'axios';
import { clearSession, getToken, isTokenExpired, notifyUnauthorized } from './tokenStorage';

export const TOKEN_PATH = '/wp-json/jwt-auth/v1/token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token && config.url !== TOKEN_PATH) {
    if (isTokenExpired(token)) {
      clearSession();
      notifyUnauthorized();
      return Promise.reject(new axios.Cancel('Token scaduto'));
    }
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const status = error.response?.status;
    if ((status === 401 || status === 403) && error.config?.url !== TOKEN_PATH) {
      clearSession();
      notifyUnauthorized();
    }
    return Promise.reject(error);
  },
);

export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string } | undefined;
    return (data?.message ?? error.message).replace(/<[^>]+>/g, '');
  }
  return error instanceof Error ? error.message : 'Errore sconosciuto';
}

export default api;
