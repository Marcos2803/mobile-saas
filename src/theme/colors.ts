export type ThemeMode = 'light' | 'dark';

export type AppThemeColors = {
  background: string;
  surface: string;
  surfaceSoft: string;
  surfaceAlt: string;
  surfaceRaised: string;
  card: string;
  primary: string;
  primaryDark: string;
  primarySoft: string;
  secondary: string;
  accent: string;
  textPrimary: string;
  textSecondary: string;
  text: string;
  textMuted: string;
  heading: string;
  border: string;
  success: string;
  warning: string;
  danger: string;
  overlay: string;
  shadow: string;
  inputBackground: string;
  inputText: string;
  white: string;
  black: string;
};

export const darkColors: AppThemeColors = {
  background: '#0F172A',
  surface: '#1E293B',
  surfaceSoft: '#334155',
  surfaceAlt: '#172033',
  surfaceRaised: '#243247',
  card: '#1E293B',
  primary: '#3B82F6',
  primaryDark: '#2563EB',
  primarySoft: 'rgba(59, 130, 246, 0.18)',
  secondary: '#CBD5E1',
  accent: '#60A5FA',
  textPrimary: '#FFFFFF',
  textSecondary: '#CBD5E1',
  text: '#FFFFFF',
  textMuted: '#CBD5E1',
  heading: '#FFFFFF',
  border: '#334155',
  success: '#22C55E',
  warning: '#FBBF24',
  danger: '#EF4444',
  overlay: 'rgba(15, 23, 42, 0.68)',
  shadow: 'rgba(2, 6, 23, 0.28)',
  inputBackground: '#172033',
  inputText: '#FFFFFF',
  white: '#FFFFFF',
  black: '#000000',
};

export const lightColors: AppThemeColors = {
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceSoft: '#EEF4FF',
  surfaceAlt: '#F1F5F9',
  surfaceRaised: '#FFFFFF',
  card: '#FFFFFF',
  primary: '#2563EB',
  primaryDark: '#1D4ED8',
  primarySoft: 'rgba(37, 99, 235, 0.12)',
  secondary: '#6B7280',
  accent: '#2563EB',
  textPrimary: '#111827',
  textSecondary: '#6B7280',
  text: '#111827',
  textMuted: '#6B7280',
  heading: '#111827',
  border: '#E5E7EB',
  success: '#16A34A',
  warning: '#F59E0B',
  danger: '#DC2626',
  overlay: 'rgba(15, 23, 42, 0.22)',
  shadow: 'rgba(15, 23, 42, 0.10)',
  inputBackground: '#FFFFFF',
  inputText: '#111827',
  white: '#FFFFFF',
  black: '#000000',
};

export const colors = darkColors;
