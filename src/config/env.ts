import Constants from 'expo-constants';

type ExtraConfig = {
  apiBaseUrl?: string;
  mobileCurrentPlanHydrationEnabled?: boolean | string;
  legacyCompatibility?: {
    mobileCurrentPlanHydrationEnabled?: boolean | string;
  };
};

const extra = (Constants.expoConfig?.extra ?? {}) as ExtraConfig;

function resolveApiBaseUrl() {
  const publicBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL;

  if (publicBaseUrl) {
    return publicBaseUrl;
  }

  if (typeof window !== 'undefined' && window.location?.hostname) {
    return `http://${window.location.hostname}:5000/api/v1`;
  }

  if (extra.apiBaseUrl) {
    return extra.apiBaseUrl;
  }

  return 'http://localhost:5000/api/v1';
}

function parseBooleanFlag(value: unknown, fallbackValue: boolean) {
  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'string') {
    const normalizedValue = value.trim().toLowerCase();

    if (['1', 'true', 'yes', 'on'].includes(normalizedValue)) {
      return true;
    }

    if (['0', 'false', 'no', 'off'].includes(normalizedValue)) {
      return false;
    }
  }

  return fallbackValue;
}

function resolveMobileCurrentPlanHydrationEnabled() {
  const publicFlag = process.env.EXPO_PUBLIC_LEGACY_COMPATIBILITY_MOBILE_CURRENT_PLAN_HYDRATION_ENABLED;

  if (publicFlag !== undefined) {
    return parseBooleanFlag(publicFlag, true);
  }

  if (extra.legacyCompatibility?.mobileCurrentPlanHydrationEnabled !== undefined) {
    return parseBooleanFlag(extra.legacyCompatibility.mobileCurrentPlanHydrationEnabled, true);
  }

  if (extra.mobileCurrentPlanHydrationEnabled !== undefined) {
    return parseBooleanFlag(extra.mobileCurrentPlanHydrationEnabled, true);
  }

  return true;
}

export const env = {
  apiBaseUrl: resolveApiBaseUrl(),
  legacyCompatibility: {
    mobileCurrentPlanHydrationEnabled: resolveMobileCurrentPlanHydrationEnabled(),
  },
};
