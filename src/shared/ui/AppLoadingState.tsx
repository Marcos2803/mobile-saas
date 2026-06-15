import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useTheme } from '../../theme/ThemeModeContext';
import { AppCard } from './AppCard';
import { AppText } from './AppText';

type AppLoadingStateProps = {
  title: string;
  description?: string;
};

export function AppLoadingState({ title, description }: AppLoadingStateProps) {
  const theme = useTheme();

  return (
    <AppCard style={styles.card}>
      <ActivityIndicator color={theme.colors.primary} />
      <View style={styles.copy}>
        <AppText variant="h3" style={styles.center}>
          {title}
        </AppText>
        {description ? (
          <AppText variant="body" tone="secondary" style={styles.center}>
            {description}
          </AppText>
        ) : null}
      </View>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    gap: 16,
  },
  copy: {
    gap: 8,
  },
  center: {
    textAlign: 'center',
  },
});
