import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const AUTH_TOKEN_KEY = 'fourfit.auth.token';
const AUTH_SESSION_KEY = 'fourfit.auth.session';

async function getStorageItem(key: string) {
  if (Platform.OS === 'web') {
    return window.localStorage.getItem(key);
  }

  return SecureStore.getItemAsync(key);
}

async function setStorageItem(key: string, value: string) {
  if (Platform.OS === 'web') {
    window.localStorage.setItem(key, value);
    return;
  }

  return SecureStore.setItemAsync(key, value);
}

async function removeStorageItem(key: string) {
  if (Platform.OS === 'web') {
    window.localStorage.removeItem(key);
    return;
  }

  return SecureStore.deleteItemAsync(key);
}

export async function getAuthToken() {
  return getStorageItem(AUTH_TOKEN_KEY);
}

export async function setAuthToken(token: string) {
  return setStorageItem(AUTH_TOKEN_KEY, token);
}

export async function clearAuthToken() {
  return removeStorageItem(AUTH_TOKEN_KEY);
}

export async function getStoredAuthSession() {
  return getStorageItem(AUTH_SESSION_KEY);
}

export async function setStoredAuthSession(value: string) {
  return setStorageItem(AUTH_SESSION_KEY, value);
}

export async function clearStoredAuthSession() {
  return removeStorageItem(AUTH_SESSION_KEY);
}
