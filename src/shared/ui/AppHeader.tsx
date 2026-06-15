import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '../../theme/ThemeModeContext';
import { AppIconButton } from './AppIconButton';
import { AppText } from './AppText';

type AppHeaderProps = {
  title: string;
  subtitle?: string;
  leftAction?: 'menu' | 'back' | 'none';
  rightAction?: ReactNode;
};

export function AppHeader({
  title,
  subtitle,
  leftAction = 'menu',
  rightAction,
}: AppHeaderProps) {
  const theme = useTheme();
  const navigation = useNavigation();

  function handleLeftAction() {
    if (leftAction === 'back') {
      navigation.goBack();
      return;
    }

    if (leftAction === 'menu') {
      navigation.dispatch(DrawerActions.openDrawer());
    }
  }

  return (
    <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.container, { borderBottomColor: theme.colors.border }]}>
        <View style={styles.side}>
          {leftAction === 'none' ? null : (
            <AppIconButton icon={leftAction === 'back' ? 'arrow-left' : 'menu'} onPress={handleLeftAction} />
          )}
        </View>

        <View style={styles.center}>
          <AppText variant="h3" numberOfLines={1} style={styles.title}>
            {title}
          </AppText>
          {subtitle ? (
            <AppText variant="caption" tone="secondary" numberOfLines={1}>
              {subtitle}
            </AppText>
          ) : null}
        </View>

        <View style={[styles.side, styles.sideRight]}>{rightAction}</View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    zIndex: 10,
  },
  container: {
    minHeight: 72,
    paddingHorizontal: 24,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    gap: 12,
  },
  side: {
    width: 44,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  sideRight: {
    alignItems: 'flex-end',
  },
  center: {
    flex: 1,
    gap: 2,
  },
  title: {
    textAlign: 'center',
  },
});
