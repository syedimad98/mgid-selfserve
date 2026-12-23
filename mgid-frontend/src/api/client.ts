import axios, { AxiosError } from 'axios';
import type { ApiErrorPayload } from '../types/mgid';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5003/api';
const TOKEN_KEY = 'adbliss_mgid_jwt';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearStoredToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

export class AppApiError extends Error {
  status: number;
  code: string;
  details: Record<string, string[]>;

  constructor(status: number, message: string, code = 'API_ERROR', details: Record<string, string[]> = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json'
  }
});

apiClient.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorPayload>) => {
    if (error.response) {
      const { status, data } = error.response;
      if (status === 401) {
        clearStoredToken();
        const pathname = window.location.pathname;
        const isAuthPage =
          pathname === '/login' ||
          pathname === '/register' ||
          pathname.endsWith('/login') ||
          pathname.endsWith('/register');

        if (!isAuthPage) {
          window.dispatchEvent(new CustomEvent('auth:unauthorized'));
        }
      }
      const message = data?.message || `Request failed with status ${status}`;
      const code = data?.code || `HTTP_${status}`;
      const details = data?.details || {};
      return Promise.reject(new AppApiError(status, message, code, details));
    }
    return Promise.reject(new AppApiError(0, 'Network error. Please check if the backend server is running.', 'NETWORK_ERROR'));
  }
);
