import { Pressable, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { STUDENT_ROUTES } from '../../core/navigation/routes';
import { useTheme } from '../../theme/ThemeModeContext';
import { AppText } from './AppText';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

type AppBottomNavigationProps = {
  activeRoute: string;
};

const ITEMS: Array<{ route: string; label: string; icon: IconName }> = [
  { route: STUDENT_ROUTES.HOME, label: 'Inicio', icon: 'home-outline' },
  { route: STUDENT_ROUTES.CHECK_IN, label: 'Check-in', icon: 'qrcode-scan' },
  { route: STUDENT_ROUTES.WORKOUT, label: 'Treino', icon: 'dumbbell' },
  { route: STUDENT_ROUTES.FINANCIAL, label: 'Financeiro', icon: 'wallet-outline' },
  { route: STUDENT_ROUTES.PROFILE, label: 'Perfil', icon: 'account-outline' },
];

export function AppBottomNavigation({ activeRoute }: AppBottomNavigationProps) {
  const theme = useTheme();
  const navigation = useNavigation();

  return (
    <SafeAreaView edges={['bottom']} style={[styles.safeArea, { backgroundColor: theme.colors.surface }]}>
      <View
        style={[
          styles.container,
          {
            backgroundColor: theme.colors.surface,
            borderTopColor: theme.colors.border,
          },
        ]}
      >
        {ITEMS.map((item) => {
          const isActive = item.route === activeRoute;
          const iconColor = isActive ? theme.colors.primary : theme.colors.textSecondary;

          return (
            <Pressable
              key={item.route}
              onPress={() => navigation.navigate(item.route as never)}
              style={styles.item}
            >
              <View
                style={[
                  styles.iconWrap,
                  isActive ? { backgroundColor: theme.colors.primarySoft } : null,
                ]}
              >
                <MaterialCommunityIcons name={item.icon} size={20} color={iconColor} />
              </View>
              <AppText
                variant="caption"
                weight={isActive ? 'bold' : 'regular'}
                style={{ color: iconColor }}
              >
                {item.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    borderTopWidth: 0,
  },
  container: {
    borderTopWidth: 1,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  iconWrap: {
    width: 44,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
