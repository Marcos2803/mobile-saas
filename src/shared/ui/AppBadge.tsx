import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from './AppText';
import { useTheme } from '../../theme/ThemeModeContext';

type AppBadgeProps = {
  label: string;
  tone?: 'primary' | 'neutral' | 'success' | 'warning' | 'danger';
  style?: StyleProp<ViewStyle>;
};

export function AppBadge({ label, tone = 'neutral', style }: AppBadgeProps) {
  const theme = useTheme();
  const backgroundColor =
    tone === 'primary'
      ? theme.colors.primarySoft
      : tone === 'success'
        ? 'rgba(34, 197, 94, 0.14)'
        : tone === 'warning'
          ? 'rgba(245, 158, 11, 0.16)'
          : tone === 'danger'
            ? 'rgba(239, 68, 68, 0.14)'
            : theme.colors.surfaceSoft;
  const textTone =
    tone === 'success'
      ? 'success'
      : tone === 'warning'
        ? 'warning'
        : tone === 'danger'
          ? 'danger'
          : tone === 'primary'
            ? 'primary'
            : 'secondary';

  return (
    <View style={[styles.base, { backgroundColor }, style]}>
      <AppText variant="label" tone={textTone}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
});
