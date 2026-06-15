import { useEffect, useMemo } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { resolveAuthArea } from '../core/auth/resolveAuthArea';
import { ROOT_ROUTES } from '../core/navigation/routes';
import { SignInScreen } from '../features/auth/screens/SignInScreen';
import { AppDrawerNavigator } from './student/AppDrawerNavigator';
import { VisitorDrawerNavigator } from './visitor/VisitorDrawerNavigator';
import { useAuthStore } from '../store/authStore';
import { useAppTheme } from '../theme/ThemeModeContext';

export type RootStackParamList = {
  [ROOT_ROUTES.SIGN_IN]: undefined;
  [ROOT_ROUTES.STUDENT_AREA]: undefined;
  [ROOT_ROUTES.VISITOR_AREA]: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  const colors = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const session = useAuthStore((state) => state.session);
  const authContext = useAuthStore((state) => state.authContext);
  const studentAccount = useAuthStore((state) => state.studentAccount);
  const isLoading = useAuthStore((state) => state.isLoading);
  const hydrateSession = useAuthStore((state) => state.hydrateSession);

  useEffect(() => {
    hydrateSession();
  }, [hydrateSession]);

  const roles = session?.roles ?? [];
  const { isVisitorOnly } = resolveAuthArea({
    roles,
    activeProfile: session?.activeProfile,
    hasStudentAccount: Boolean(studentAccount),
    hasEmpresa: authContext.hasEmpresa,
    hasEstabelecimento: authContext.hasEstabelecimento,
  });

  const navigationTheme = useMemo(
    () => ({
      ...DefaultTheme,
      colors: {
        ...DefaultTheme.colors,
        background: colors.background,
        card: colors.surface,
        text: colors.text,
        border: colors.border,
        primary: colors.primary,
      },
    }),
    [colors],
  );

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.heading,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        {!isAuthenticated ? (
          <Stack.Screen name={ROOT_ROUTES.SIGN_IN} component={SignInScreen} options={{ headerShown: false }} />
        ) : isVisitorOnly ? (
          <Stack.Screen name={ROOT_ROUTES.VISITOR_AREA} component={VisitorDrawerNavigator} options={{ headerShown: false }} />
        ) : (
          <Stack.Screen name={ROOT_ROUTES.STUDENT_AREA} component={AppDrawerNavigator} options={{ headerShown: false }} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const createStyles = (colors: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  });
