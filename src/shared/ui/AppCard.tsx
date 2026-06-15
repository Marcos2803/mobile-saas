import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '../../theme/ThemeModeContext';

type AppCardProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  tone?: 'surface' | 'soft' | 'raised' | 'alt';
  padding?: 8 | 12 | 16 | 24 | 32;
  radius?: 12 | 16 | 24;
};

export function AppCard({
  children,
  style,
  tone = 'surface',
  padding = 24,
  radius = 16,
}: AppCardProps) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.base,
        {
          backgroundColor:
            tone === 'soft' || tone === 'alt'
              ? theme.colors.surfaceAlt
              : tone === 'raised'
                ? theme.colors.surfaceRaised
                : theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: radius,
          padding,
          shadowColor: theme.colors.shadow,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 2,
  },
});
