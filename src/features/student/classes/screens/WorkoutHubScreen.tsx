import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { hasScope } from '../../../../core/auth/scopeHelpers';
import { STUDENT_CLASS_ROUTES, STUDENT_ROUTES, STUDENT_WORKOUT_ROUTES } from '../../../../core/navigation/routes';
import { AppButton } from '../../../../shared/ui/AppButton';
import { AppCard } from '../../../../shared/ui/AppCard';
import { AppEmptyState } from '../../../../shared/ui/AppEmptyState';
import { AppLoadingState } from '../../../../shared/ui/AppLoadingState';
import { AppScreen } from '../../../../shared/ui/AppScreen';
import { AppText } from '../../../../shared/ui/AppText';
import { FeedbackBanner } from '../../../../shared/ui/FeedbackBanner';
import { ThemeToggleButton } from '../../../../shared/ui/ThemeToggleButton';
import { useAuthStore } from '../../../../store/authStore';
import { useTheme } from '../../../../theme/ThemeModeContext';
import { classesService } from '../services/classesService';
import type { StudentCheckin, StudentReservation } from '../types/classes';
import type { WorkoutStackParamList } from '../../../../navigation/student/studentStackTypes';

export function WorkoutHubScreen() {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<WorkoutStackParamList>>();
  const session = useAuthStore((state) => state.session);
  const studentAccount = useAuthStore((state) => state.studentAccount);
  const authContext = useAuthStore((state) => state.authContext);
  const refreshStudentContext = useAuthStore((state) => state.refreshStudentContext);
  const [reservations, setReservations] = useState<StudentReservation[]>([]);
  const [checkins, setCheckins] = useState<StudentCheckin[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const canReadReservations = hasScope(session?.scopes, 'unit.reservas.read');
  const canReadCheckins = hasScope(session?.scopes, 'unit.checkin.read');
  const unitLabel = studentAccount?.estabelecimentoNomeFantasia || authContext.primaryEstabelecimentoId || 'Sem unidade ativa';

  const loadWorkout = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const yearStart = new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0];
      const [reservationsResult, checkinsResult] = await Promise.allSettled([
        canReadReservations ? classesService.getReservations() : Promise.resolve([]),
        canReadCheckins ? classesService.getMyHistory(yearStart) : Promise.resolve([]),
      ]);

      if (reservationsResult.status === 'fulfilled') {
        setReservations(reservationsResult.value);
      } else {
        setReservations([]);
        setErrorMessage(
          reservationsResult.reason instanceof Error
            ? reservationsResult.reason.message
            : 'Nao foi possivel carregar seu treino agora.',
        );
      }

      if (checkinsResult.status === 'fulfilled') {
        setCheckins(checkinsResult.value);
      } else {
        setCheckins([]);
      }
    } finally {
      setIsLoading(false);
    }
  }, [canReadCheckins, canReadReservations]);

  useEffect(() => {
    void loadWorkout();
  }, [loadWorkout]);

  async function handleRefresh() {
    setIsRefreshing(true);

    try {
      await refreshStudentContext();
      await loadWorkout();
    } finally {
      setIsRefreshing(false);
    }
  }

  const futureReservations = useMemo(
    () =>
      reservations.filter((item) => {
        const endDate = new Date(`${item.dataAula}T${item.horaFim}:00`);
        return item.status !== 'Cancelada' && item.status !== 'NoShow' && endDate >= new Date();
      }),
    [reservations],
  );
  const todayReservations = useMemo(
    () => futureReservations.filter((item) => item.dataAula === new Date().toISOString().split('T')[0]),
    [futureReservations],
  );

  return (
    <AppScreen
      activeRoute={STUDENT_ROUTES.WORKOUT}
      showBottomNavigation
      header={{
        title: 'Meu treino',
        subtitle: unitLabel,
        leftAction: 'menu',
        rightAction: <ThemeToggleButton />,
      }}
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={theme.colors.primary} />}
    >
      <AppCard>
        <View style={styles.heroRow}>
          <View style={styles.heroCopy}>
            <AppText variant="caption" tone="primary" weight="bold">
              Centro de treino
            </AppText>
            <AppText variant="h2">Rotina, reservas e evolucao</AppText>
            <AppText variant="body" tone="secondary">
              Organize as aulas reservadas, acompanhe seus treinos do ano e revise o PAR-Q quando precisar.
            </AppText>
          </View>
          <View style={[styles.heroIcon, { backgroundColor: theme.colors.primarySoft }]}>
            <MaterialCommunityIcons name="dumbbell" size={28} color={theme.colors.primary} />
          </View>
        </View>
      </AppCard>

      {errorMessage ? <FeedbackBanner title="Treino indisponivel" message={errorMessage} tone="error" /> : null}

      {isLoading ? (
        <AppLoadingState title="Carregando seu treino" description="Buscando reservas e historico anual." />
      ) : (
        <>
          <View style={styles.metricGrid}>
            <AppCard tone="soft" padding={16}>
              <AppText variant="caption" tone="secondary" weight="bold">
                Hoje
              </AppText>
              <AppText variant="h3">{todayReservations.length}</AppText>
              <AppText variant="caption" tone="secondary">
                reserva(s) para o dia
              </AppText>
            </AppCard>

            <AppCard tone="soft" padding={16}>
              <AppText variant="caption" tone="secondary" weight="bold">
                No ano
              </AppText>
              <AppText variant="h3">{checkins.length}</AppText>
              <AppText variant="caption" tone="secondary">
                check-in(s) registrados
              </AppText>
            </AppCard>
          </View>

          <AppCard>
            <AppText variant="h3">Ficha de treino</AppText>
            <AppText variant="body" tone="secondary">
              A ficha personalizada ainda nao tem endpoint oficial no app do aluno. O espaco ja esta preparado para conectar o treino assim que a API estiver disponivel.
            </AppText>
            <AppButton
              label="Abrir reservas"
              variant="secondary"
              onPress={() => navigation.navigate(STUDENT_CLASS_ROUTES.LIST)}
            />
          </AppCard>

          {!futureReservations.length ? (
            <AppEmptyState
              icon="calendar-blank-outline"
              title="Sem reservas futuras"
              description="Agende aulas para montar sua semana de treino dentro da unidade ativa."
              actionLabel="Ver reservas"
              onAction={() => navigation.navigate(STUDENT_CLASS_ROUTES.LIST)}
            />
          ) : (
            <AppCard>
              <AppText variant="h3">Proximas reservas</AppText>
              <View style={styles.list}>
                {futureReservations.slice(0, 3).map((item) => (
                  <View key={item.id} style={styles.listItem}>
                    <AppText variant="body" weight="semibold">
                      {item.turmaTitulo}
                    </AppText>
                    <AppText variant="caption" tone="secondary">
                      {item.dataAula} • {item.horaInicio} • {item.status}
                    </AppText>
                  </View>
                ))}
              </View>
            </AppCard>
          )}

          <View style={styles.actionsStack}>
            <AppButton label="Reservas" icon="calendar-month-outline" onPress={() => navigation.navigate(STUDENT_CLASS_ROUTES.LIST)} />
            <AppButton
              label="Treinos no ano"
              variant="secondary"
              icon="chart-line"
              onPress={() => navigation.navigate(STUDENT_WORKOUT_ROUTES.ATTENDANCE_HISTORY)}
            />
            <AppButton
              label="Questionario PAR-Q"
              variant="secondary"
              icon="clipboard-text-outline"
              onPress={() => navigation.navigate(STUDENT_WORKOUT_ROUTES.PAR_Q)}
            />
          </View>
        </>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  heroCopy: {
    flex: 1,
    gap: 8,
  },
  heroIcon: {
    width: 56,
    height: 56,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricGrid: {
    gap: 12,
  },
  list: {
    gap: 12,
  },
  listItem: {
    gap: 4,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(148, 163, 184, 0.25)',
  },
  actionsStack: {
    gap: 12,
  },
});
