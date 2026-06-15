import { StyleSheet, View } from 'react-native';

import { useTheme } from '../../theme/ThemeModeContext';
import { AppText } from './AppText';

type FeedbackBannerProps = {
  title: string;
  message: string;
  tone?: 'success' | 'error' | 'info' | 'warning';
};

export function FeedbackBanner({ title, message, tone = 'info' }: FeedbackBannerProps) {
  const theme = useTheme();
  const colors = theme.colors;
  const backgroundColor =
    tone === 'success'
      ? 'rgba(34, 197, 94, 0.10)'
      : tone === 'error'
        ? 'rgba(239, 68, 68, 0.10)'
        : tone === 'warning'
          ? 'rgba(245, 158, 11, 0.12)'
          : colors.primarySoft;
  const borderColor =
    tone === 'success'
      ? 'rgba(34, 197, 94, 0.18)'
      : tone === 'error'
        ? 'rgba(239, 68, 68, 0.18)'
        : tone === 'warning'
          ? 'rgba(245, 158, 11, 0.22)'
          : 'rgba(37, 99, 235, 0.14)';
  const messageTone =
    tone === 'success'
      ? 'success'
      : tone === 'error'
        ? 'danger'
        : tone === 'warning'
          ? 'warning'
          : 'primary';

  return (
    <View style={[styles.card, { backgroundColor, borderColor }]}>
      <AppText variant="caption" weight="bold">
        {title}
      </AppText>
      <AppText variant="caption" tone={messageTone}>
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 8,
  },
});
