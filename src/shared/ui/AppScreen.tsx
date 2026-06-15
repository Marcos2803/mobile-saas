import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { RefreshControlProps } from 'react-native';

import { useTheme } from '../../theme/ThemeModeContext';
import { AppBottomNavigation } from './AppBottomNavigation';
import { AppHeader } from './AppHeader';

type AppHeaderConfig = {
  title: string;
  subtitle?: string;
  leftAction?: 'menu' | 'back' | 'none';
  rightAction?: ReactNode;
};

type AppScreenProps = {
  children: ReactNode;
  header?: AppHeaderConfig;
  scroll?: boolean;
  activeRoute?: string;
  showBottomNavigation?: boolean;
  contentContainerStyle?: StyleProp<ViewStyle>;
  refreshControl?: React.ReactElement<RefreshControlProps>;
};

export function AppScreen({
  children,
  header,
  scroll = true,
  activeRoute,
  showBottomNavigation = false,
  contentContainerStyle,
  refreshControl,
}: AppScreenProps) {
  const theme = useTheme();
  const paddingBottom = showBottomNavigation ? theme.spacing[48] + theme.spacing[24] : theme.spacing[32];
  const sharedContentStyle = [
    styles.content,
    {
      paddingHorizontal: theme.layout.screenPaddingHorizontal,
      paddingBottom,
      gap: theme.spacing[16],
    },
    contentContainerStyle,
  ];

  return (
    <View style={[styles.screen, { backgroundColor: theme.colors.background }]}>
      {header ? (
        <AppHeader
          title={header.title}
          subtitle={header.subtitle}
          leftAction={header.leftAction}
          rightAction={header.rightAction}
        />
      ) : null}

      {scroll ? (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={sharedContentStyle}
          refreshControl={refreshControl}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.flex, sharedContentStyle]}>{children}</View>
      )}

      {showBottomNavigation && activeRoute ? <AppBottomNavigation activeRoute={activeRoute} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  content: {
    paddingTop: 16,
  },
});
