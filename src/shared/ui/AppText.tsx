import type { ReactNode } from 'react';
import { StyleSheet, Text, type StyleProp, type TextProps, type TextStyle } from 'react-native';

import { useTheme } from '../../theme/ThemeModeContext';

type AppTextVariant = 'h1' | 'h2' | 'h3' | 'body' | 'caption' | 'label';
type AppTextTone = 'primary' | 'secondary' | 'muted' | 'success' | 'warning' | 'danger' | 'inverse';
type AppTextWeight = 'regular' | 'semibold' | 'bold';

type AppTextProps = TextProps & {
  children: ReactNode;
  variant?: AppTextVariant;
  tone?: AppTextTone;
  weight?: AppTextWeight;
  style?: StyleProp<TextStyle>;
};

const weightMap: Record<AppTextWeight, TextStyle['fontWeight']> = {
  regular: '400',
  semibold: '600',
  bold: '700',
};

export function AppText({
  children,
  variant = 'body',
  tone = 'primary',
  weight,
  style,
  ...props
}: AppTextProps) {
  const theme = useTheme();
  const variantStyle = theme.typography[variant];
  const color =
    tone === 'secondary'
      ? theme.colors.textSecondary
      : tone === 'muted'
        ? theme.colors.textSecondary
        : tone === 'success'
          ? theme.colors.success
          : tone === 'warning'
            ? theme.colors.warning
            : tone === 'danger'
              ? theme.colors.danger
              : tone === 'inverse'
                ? theme.colors.white
                : theme.colors.textPrimary;

  return (
    <Text
      {...props}
      style={[
        styles.base,
        variantStyle,
        { color },
        weight ? { fontWeight: weightMap[weight] } : null,
        style,
      ]}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  base: {
    includeFontPadding: false,
  },
});
