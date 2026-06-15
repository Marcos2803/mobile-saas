import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '../../theme/ThemeModeContext';
import { AppButton } from './AppButton';
import { AppCard } from './AppCard';
import { AppText } from './AppText';

type AppErrorStateProps = {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function AppErrorState({
  title,
  description,
  actionLabel = 'Tentar novamente',
  onAction,
}: AppErrorStateProps) {
  const theme = useTheme();

  return (
    <AppCard style={styles.card}>
      <View
        style={[
          styles.iconWrap,
          {
            backgroundColor: 'rgba(239, 68, 68, 0.10)',
            borderColor: 'rgba(239, 68, 68, 0.18)',
          },
        ]}
      >
        <MaterialCommunityIcons name="alert-circle-outline" size={28} color={theme.colors.danger} />
      </View>
      <AppText variant="h3" style={styles.center}>
        {title}
      </AppText>
      <AppText variant="body" tone="secondary" style={styles.center}>
        {description}
      </AppText>
      {onAction ? <AppButton label={actionLabel} onPress={onAction} /> : null}
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    gap: 16,
  },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    textAlign: 'center',
  },
});
