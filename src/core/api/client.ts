import axios from 'axios';
import { Platform } from 'react-native';

import { env } from '../../config/env';
import { API_ENDPOINTS } from './endpoints';
import { useAuthStore } from '../../store/authStore';

export const COOKIE_SESSION_TOKEN = 'cookie-session';

export const api = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 30000,
  withCredentials: Platform.OS === 'web',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  const requestUrl = String(config.url ?? '');
  const isAuthHandshakeRequest =
    requestUrl.includes('/Auth/Token') ||
    requestUrl.includes('/Auth/SignIn') ||
    requestUrl.includes(API_ENDPOINTS.auth.signIn) ||
    requestUrl.includes(API_ENDPOINTS.auth.whoami) ||
    requestUrl.includes(API_ENDPOINTS.auth.forgotPassword) ||
    requestUrl.includes(API_ENDPOINTS.auth.logout);

  if (token && token !== COOKIE_SESSION_TOKEN && !isAuthHandshakeRequest) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status;
    const requestUrl = String(error?.config?.url ?? '');
    const isAuthBootstrapRequest =
      requestUrl.includes('/Auth/Token') ||
      requestUrl.includes('/Auth/SignIn') ||
      requestUrl.includes(API_ENDPOINTS.auth.signIn) ||
      requestUrl.includes(API_ENDPOINTS.auth.forgotPassword) ||
      requestUrl.includes(API_ENDPOINTS.auth.logout);

    if (status === 401 && !isAuthBootstrapRequest && useAuthStore.getState().isAuthenticated) {
      await useAuthStore.getState().handleUnauthorized();
    }

    return Promise.reject(error);
  },
);
