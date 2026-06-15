import type { TextStyle, ViewStyle } from 'react-native';

export const spacing = {
  4: 4,
  8: 8,
  12: 12,
  16: 16,
  24: 24,
  32: 32,
  40: 40,
  48: 48,
  64: 64,
} as const;

export const radius = {
  8: 8,
  12: 12,
  16: 16,
  24: 24,
  full: 999,
} as const;

export const typography = {
  h1: {
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '700',
  } satisfies TextStyle,
  h2: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '600',
  } satisfies TextStyle,
  h3: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '600',
  } satisfies TextStyle,
  body: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400',
  } satisfies TextStyle,
  caption: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
  } satisfies TextStyle,
  button: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700',
  } satisfies TextStyle,
  label: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  } satisfies TextStyle,
} as const;

export const layout = {
  screenPaddingHorizontal: spacing[24],
  screenPaddingBottom: spacing[32],
  buttonMinHeight: 48,
  cardBorderWidth: 1,
} as const satisfies Record<string, number>;

export const subtleShadow: ViewStyle = {
  shadowOffset: { width: 0, height: 8 },
  shadowOpacity: 0.08,
  shadowRadius: 18,
  elevation: 3,
};
