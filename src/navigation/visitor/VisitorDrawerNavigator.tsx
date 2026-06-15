import { useMemo } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  DrawerContentComponentProps,
  DrawerContentScrollView,
  DrawerItemList,
  createDrawerNavigator,
} from '@react-navigation/drawer';

import { VISITOR_ROUTES } from '../../core/navigation/routes';
import { VisitorHomeScreen } from '../../features/visitor/screens/VisitorHomeScreen';
import { VisitorPlansScreen } from '../../features/visitor/screens/VisitorPlansScreen';
import { AboutScreen } from '../../screens/AboutScreen';
import { ThemeToggleButton } from '../../shared/ui/ThemeToggleButton';
import { useAuthStore } from '../../store/authStore';
import { AppThemeColors } from '../../theme/colors';
import { useAppTheme } from '../../theme/ThemeModeContext';

export type VisitorDrawerParamList = {
  [VISITOR_ROUTES.HOME]: undefined;
  [VISITOR_ROUTES.PLANS]: undefined;
  [VISITOR_ROUTES.ABOUT]: undefined;
};

const Drawer = createDrawerNavigator<VisitorDrawerParamList>();

function getInitials(value: string) {
  const parts = value
    .split(/[.\s@_-]+/)
    .filter(Boolean)
    .slice(0, 2);

  if (!parts.length) {
    return '4F';
  }

  return parts.map((part) => part[0]?.toUpperCase() ?? '').join('');
}

function VisitorDrawerContent(props: DrawerContentComponentProps) {
  const colors = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const signOut = useAuthStore((state) => state.signOut);
  const session = useAuthStore((state) => state.session);
  const authContext = useAuthStore((state) => state.authContext);
  const displayName = session?.email || 'Visitante FourFit';
  const initials = getInitials(displayName);
  const unidadeLabel = authContext.primaryEstabelecimentoId || 'Selecione uma unidade para continuar';

  return (
    <DrawerContentScrollView {...props} contentContainerStyle={styles.drawerContent}>
      <View style={styles.profileCard}>
        <Image source={require('../../../assets/LogoHorizontal.png')} style={styles.brandLogo} resizeMode="contain" />
        <View style={styles.profileTop}>
          <View style={styles.profileTopLeft}>
            <View style={styles.pointsBadge}>
              <Text style={styles.pointsText}>VISITANTE</Text>
            </View>
            <Text style={styles.statusText}>JORNADA DE ENTRADA</Text>
          </View>
          <ThemeToggleButton />
        </View>
        <View style={styles.identityRow}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarBadge}>{initials}</Text>
          </View>
          <View style={styles.identityText}>
            <Text style={styles.profileName}>{displayName}</Text>
            <Text style={styles.profilePlan}>Escolha uma unidade e um plano para liberar agenda, check-in, historico e perfil.</Text>
          </View>
        </View>
        <View style={styles.contextCard}>
          <Text style={styles.contextLabel}>Unidade alvo</Text>
          <Text style={styles.contextValue}>{unidadeLabel}</Text>
        </View>
      </View>

      <View style={styles.drawerList}>
        <DrawerItemList {...props} />
      </View>

      <Pressable onPress={signOut} style={styles.signOutButton}>
        <MaterialCommunityIcons name="logout" size={18} color={colors.danger} />
        <Text style={styles.signOutText}>Sair</Text>
      </Pressable>
    </DrawerContentScrollView>
  );
}

export function VisitorDrawerNavigator() {
  const colors = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <Drawer.Navigator
      drawerContent={(props) => <VisitorDrawerContent {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.heading,
        headerTitleStyle: { fontWeight: '700' },
        sceneStyle: { backgroundColor: colors.background },
        drawerStyle: { backgroundColor: colors.surface, width: 320 },
        drawerActiveTintColor: colors.heading,
        drawerInactiveTintColor: colors.textMuted,
        drawerActiveBackgroundColor: colors.surfaceSoft,
        drawerInactiveBackgroundColor: 'transparent',
        drawerItemStyle: {
          marginHorizontal: 12,
          marginVertical: 4,
          borderRadius: 18,
          minHeight: 52,
          justifyContent: 'center',
          paddingHorizontal: 8,
        },
        drawerLabelStyle: {
          marginLeft: 0,
          fontSize: 15,
          fontWeight: '700',
          lineHeight: 20,
        },
      }}
    >
      <Drawer.Screen name={VISITOR_ROUTES.HOME} component={VisitorHomeScreen} options={{ title: 'Inicio' }} />
      <Drawer.Screen
        name={VISITOR_ROUTES.PLANS}
        component={VisitorPlansScreen}
        options={{ title: 'Nossos planos' }}
      />
      <Drawer.Screen name={VISITOR_ROUTES.ABOUT} component={AboutScreen} options={{ title: 'Sobre' }} />
    </Drawer.Navigator>
  );
}

const createStyles = (colors: AppThemeColors) => StyleSheet.create({
  drawerContent: {
    flexGrow: 1,
    backgroundColor: colors.surface,
  },
  profileCard: {
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 22,
    backgroundColor: colors.surfaceAlt,
    gap: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  brandLogo: {
    width: 124,
    height: 38,
    marginBottom: 4,
  },
  profileTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  profileTopLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pointsBadge: {
    backgroundColor: 'rgba(37, 99, 235, 0.12)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(37, 99, 235, 0.18)',
  },
  pointsText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  statusText: {
    color: colors.secondary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityText: {
    flex: 1,
    gap: 4,
  },
  profileName: {
    color: colors.heading,
    fontSize: 21,
    fontWeight: '800',
    lineHeight: 28,
  },
  avatarBadge: {
    color: colors.background,
    fontSize: 18,
    fontWeight: '900',
  },
  profilePlan: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20,
  },
  contextCard: {
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 4,
  },
  contextLabel: {
    color: colors.secondary,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  contextValue: {
    color: colors.heading,
    fontSize: 14,
    fontWeight: '700',
  },
  drawerList: {
    flex: 1,
    paddingTop: 14,
    paddingHorizontal: 2,
  },
  signOutButton: {
    marginLeft: 12,
    marginRight: 12,
    marginBottom: 18,
    minHeight: 52,
    borderRadius: 18,
    paddingHorizontal: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  signOutText: {
    color: colors.danger,
    fontSize: 15,
    fontWeight: '700',
  },
});
