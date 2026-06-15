import { useMemo } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  DrawerContentComponentProps,
  DrawerContentScrollView,
  DrawerItemList,
  createDrawerNavigator,
} from '@react-navigation/drawer';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { resolveAuthArea } from '../../core/auth/resolveAuthArea';
import {
  STUDENT_CLASS_ROUTES,
  STUDENT_CONTRACT_ROUTES,
  STUDENT_ROUTES,
  STUDENT_WORKOUT_ROUTES,
} from '../../core/navigation/routes';
import { AboutScreen } from '../../screens/AboutScreen';
import { CheckInScreen } from '../../features/student/classes/screens/CheckInScreen';
import { ClassDetailScreen } from '../../features/student/classes/screens/ClassDetailScreen';
import { ClassScheduleScreen } from '../../features/student/classes/screens/ClassScheduleScreen';
import { AttendanceHistoryScreen } from '../../features/student/classes/screens/AttendanceHistoryScreen';
import { ParQScreen } from '../../features/student/classes/screens/ParQScreen';
import { WorkoutHubScreen } from '../../features/student/classes/screens/WorkoutHubScreen';
import { StudentHomeScreen } from '../../features/student/home/screens/StudentHomeScreen';
import { FinancialOverviewScreen } from '../../features/student/plans/screens/FinancialOverviewScreen';
import { ContractDetailsScreen } from '../../features/student/plans/screens/ContractDetailsScreen';
import { StudentProfileScreen } from '../../features/student/profile/screens/StudentProfileScreen';
import { AppBadge } from '../../shared/ui/AppBadge';
import { AppText } from '../../shared/ui/AppText';
import { ThemeToggleButton } from '../../shared/ui/ThemeToggleButton';
import { useAuthStore } from '../../store/authStore';
import { AppThemeColors } from '../../theme/colors';
import { useAppTheme } from '../../theme/ThemeModeContext';
import type { FinancialStackParamList, WorkoutStackParamList } from './studentStackTypes';

export type StudentDrawerParamList = {
  [STUDENT_ROUTES.HOME]: undefined;
  [STUDENT_ROUTES.CHECK_IN]: undefined;
  [STUDENT_ROUTES.WORKOUT]: undefined;
  [STUDENT_ROUTES.FINANCIAL]: undefined;
  [STUDENT_ROUTES.PROFILE]: undefined;
  [STUDENT_ROUTES.ABOUT]: undefined;
};

export type ClassesStackParamList = WorkoutStackParamList;
export type ContractsStackParamList = FinancialStackParamList;

const Drawer = createDrawerNavigator<StudentDrawerParamList>();
const WorkoutStack = createNativeStackNavigator<WorkoutStackParamList>();
const FinancialStack = createNativeStackNavigator<FinancialStackParamList>();

function getPrimaryDisplayName(value: string) {
  const parts = value.trim().split(/\s+/).filter(Boolean);

  if (parts.length >= 2) {
    return `${parts[0]} ${parts[1]}`;
  }

  return parts[0] ?? 'Aluno';
}

function WorkoutNavigator() {
  const colors = useAppTheme();

  return (
    <WorkoutStack.Navigator
      initialRouteName={STUDENT_WORKOUT_ROUTES.HOME}
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <WorkoutStack.Screen name={STUDENT_WORKOUT_ROUTES.HOME} component={WorkoutHubScreen} />
      <WorkoutStack.Screen name={STUDENT_CLASS_ROUTES.LIST} component={ClassScheduleScreen} />
      <WorkoutStack.Screen name={STUDENT_CLASS_ROUTES.DETAILS} component={ClassDetailScreen} />
      <WorkoutStack.Screen
        name={STUDENT_WORKOUT_ROUTES.ATTENDANCE_HISTORY}
        component={AttendanceHistoryScreen}
      />
      <WorkoutStack.Screen name={STUDENT_WORKOUT_ROUTES.PAR_Q} component={ParQScreen} />
    </WorkoutStack.Navigator>
  );
}

function FinancialNavigator() {
  const colors = useAppTheme();

  return (
    <FinancialStack.Navigator
      initialRouteName={STUDENT_CONTRACT_ROUTES.LIST}
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <FinancialStack.Screen name={STUDENT_CONTRACT_ROUTES.LIST} component={FinancialOverviewScreen} />
      <FinancialStack.Screen name={STUDENT_CONTRACT_ROUTES.DETAILS} component={ContractDetailsScreen} />
    </FinancialStack.Navigator>
  );
}

function CustomDrawerContent(props: DrawerContentComponentProps) {
  const colors = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const signOut = useAuthStore((state) => state.signOut);
  const session = useAuthStore((state) => state.session);
  const studentAccount = useAuthStore((state) => state.studentAccount);
  const authContext = useAuthStore((state) => state.authContext);
  const { persona } = resolveAuthArea({
    roles: session?.roles ?? [],
    activeProfile: session?.activeProfile,
    hasStudentAccount: Boolean(studentAccount),
    hasEmpresa: authContext.hasEmpresa,
    hasEstabelecimento: authContext.hasEstabelecimento,
  });

  const displayName = studentAccount?.nomeCliente || 'Aluno FourFit';
  const profileDisplayName = getPrimaryDisplayName(displayName);
  const unitLabel = studentAccount?.estabelecimentoNomeFantasia || authContext.primaryEstabelecimentoId || 'Sem unidade ativa';

  return (
    <DrawerContentScrollView {...props} contentContainerStyle={styles.drawerContent}>
      <View style={styles.profileCard}>
        <View style={styles.topRow}>
          <AppBadge label={persona === 'manager' ? 'Gestor' : 'Aluno'} tone="primary" />
          <ThemeToggleButton />
        </View>

        <View style={styles.identityRow}>
          <Pressable
            onPress={() => props.navigation.navigate(STUDENT_ROUTES.PROFILE)}
            style={styles.avatarCircle}
          >
            {studentAccount?.photoUrl ? (
              <Image source={{ uri: studentAccount.photoUrl }} style={styles.avatarImage} />
            ) : (
              <MaterialCommunityIcons name="account-outline" size={26} color={colors.primary} />
            )}
          </Pressable>

          <View style={styles.identityCopy}>
            <AppText variant="h3">{profileDisplayName}</AppText>
            <AppText variant="caption" tone="secondary">
              {unitLabel}
            </AppText>
          </View>
        </View>
      </View>

      <View style={styles.drawerList}>
        <DrawerItemList {...props} />
      </View>

      <Pressable onPress={signOut} style={styles.signOutButton}>
        <MaterialCommunityIcons name="logout" size={18} color={colors.danger} />
        <AppText variant="caption" tone="danger" weight="bold">
          Sair
        </AppText>
      </Pressable>
    </DrawerContentScrollView>
  );
}

export function AppDrawerNavigator() {
  const colors = useAppTheme();

  return (
    <Drawer.Navigator
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
        drawerStyle: { backgroundColor: colors.surface, width: 320 },
        drawerActiveTintColor: colors.primary,
        drawerInactiveTintColor: colors.textSecondary,
        drawerActiveBackgroundColor: colors.primarySoft,
        drawerItemStyle: {
          minHeight: 52,
          borderRadius: 16,
          marginHorizontal: 12,
          marginVertical: 4,
          justifyContent: 'center',
        },
        drawerLabelStyle: {
          marginLeft: -12,
          fontSize: 15,
          fontWeight: '700',
        },
      }}
    >
      <Drawer.Screen
        name={STUDENT_ROUTES.HOME}
        component={StudentHomeScreen}
        options={{
          title: 'Inicio',
          drawerIcon: ({ color, size }) => <MaterialCommunityIcons name="home-outline" size={size} color={color} />,
        }}
      />
      <Drawer.Screen
        name={STUDENT_ROUTES.CHECK_IN}
        component={CheckInScreen}
        options={{
          title: 'Check-in',
          drawerIcon: ({ color, size }) => <MaterialCommunityIcons name="qrcode-scan" size={size} color={color} />,
        }}
      />
      <Drawer.Screen
        name={STUDENT_ROUTES.WORKOUT}
        component={WorkoutNavigator}
        options={{
          title: 'Treino',
          drawerIcon: ({ color, size }) => <MaterialCommunityIcons name="dumbbell" size={size} color={color} />,
        }}
      />
      <Drawer.Screen
        name={STUDENT_ROUTES.FINANCIAL}
        component={FinancialNavigator}
        options={{
          title: 'Financeiro',
          drawerIcon: ({ color, size }) => <MaterialCommunityIcons name="wallet-outline" size={size} color={color} />,
        }}
      />
      <Drawer.Screen
        name={STUDENT_ROUTES.PROFILE}
        component={StudentProfileScreen}
        options={{
          title: 'Perfil',
          drawerIcon: ({ color, size }) => <MaterialCommunityIcons name="account-outline" size={size} color={color} />,
        }}
      />
      <Drawer.Screen
        name={STUDENT_ROUTES.ABOUT}
        component={AboutScreen}
        options={{
          title: 'Sobre',
          drawerItemStyle: { display: 'none' },
        }}
      />
    </Drawer.Navigator>
  );
}

const createStyles = (colors: AppThemeColors) =>
  StyleSheet.create({
    drawerContent: {
      flexGrow: 1,
      backgroundColor: colors.surface,
    },
    profileCard: {
      paddingHorizontal: 24,
      paddingTop: 24,
      paddingBottom: 20,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      gap: 16,
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    identityRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
    },
    avatarCircle: {
      width: 56,
      height: 56,
      borderRadius: 20,
      backgroundColor: colors.surfaceSoft,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    avatarImage: {
      width: '100%',
      height: '100%',
    },
    identityCopy: {
      flex: 1,
      gap: 4,
    },
    drawerList: {
      flex: 1,
      paddingTop: 16,
    },
    signOutButton: {
      minHeight: 48,
      marginHorizontal: 24,
      marginBottom: 20,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 16,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      gap: 8,
    },
  });
