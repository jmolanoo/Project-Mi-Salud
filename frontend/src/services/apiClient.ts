import axios, { type AxiosRequestConfig } from 'axios';
import type { ApiErrorResponse } from '../types/common';

export const TOKEN_STORAGE_KEY = 'mi_salud_token';
export const LANGUAGE_STORAGE_KEY = 'mi_salud_lang';

const apiClient = axios.create({
  baseURL: '/api/v1',
  withCredentials: true,
});

interface RetryableConfig extends AxiosRequestConfig {
  _retry?: boolean;
}

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = axios
      .post<{ token: string }>('/api/v1/auth/refresh', null, { withCredentials: true })
      .then((res) => {
        const nextToken = res.data?.token ?? null;
        if (nextToken) {
          localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
        }
        return nextToken;
      })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  const lang = localStorage.getItem(LANGUAGE_STORAGE_KEY) || 'es';
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  config.headers['Accept-Language'] = lang;
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = (error.config || {}) as RetryableConfig;
    const requestUrl = originalRequest.url || '';

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !requestUrl.includes('/auth/login') &&
      !requestUrl.includes('/auth/refresh') &&
      !requestUrl.includes('/auth/logout')
    ) {
      originalRequest._retry = true;
      const newToken = await refreshAccessToken();
      if (newToken) {
        originalRequest.headers = {
          ...(originalRequest.headers || {}),
          Authorization: `Bearer ${newToken}`,
        };
        return apiClient(originalRequest);
      }
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      window.dispatchEvent(new Event('mi-salud-unauthorized'));
    } else if (error.response?.status === 401 && !requestUrl.includes('/auth/login')) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      window.dispatchEvent(new Event('mi-salud-unauthorized'));
    }

    return Promise.reject(error);
  }
);

export function extractErrorCode(error: unknown): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const code = error.response?.data?.code;
    if (code) {
      return code;
    }
  }
  return 'auth.somethingWentWrong';
}

export default apiClient;
