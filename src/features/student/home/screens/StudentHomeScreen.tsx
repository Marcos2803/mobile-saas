import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { hasScope } from '../../../../core/auth/scopeHelpers';
import { STUDENT_ROUTES } from '../../../../core/navigation/routes';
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
import { classesService } from '../../classes/services/classesService';
import type { StudentReservation } from '../../classes/types/classes';
import { feedService } from '../services/feedService';
import { mapTimelineItemToPreviewItem } from '../services/timelinePresentation';
import type { StudentTimelineItem } from '../types/feed';
import { resolveStudentContract, getOpenInstallments } from '../../plans/utils/contractPresentation';

function formatDateTime(dateValue: string, timeValue: string) {
  const date = new Date(`${dateValue}T${timeValue}:00`);

  if (Number.isNaN(date.getTime())) {
    return `${dateValue} | ${timeValue}`;
  }

  return `${date.toLocaleDateString('pt-BR')} | ${timeValue}`;
}

function toReservationEndDate(reservation: StudentReservation) {
  return new Date(`${reservation.dataAula}T${reservation.horaFim}:00`);
}

export function StudentHomeScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const session = useAuthStore((state) => state.session);
  const studentAccount = useAuthStore((state) => state.studentAccount);
  const studentContract = useAuthStore((state) => state.studentContract);
  const studentInstallments = useAuthStore((state) => state.studentInstallments);
  const studentEligibility = useAuthStore((state) => state.studentEligibility);
  const authContext = useAuthStore((state) => state.authContext);
  const refreshStudentContext = useAuthStore((state) => state.refreshStudentContext);
  const [reservations, setReservations] = useState<StudentReservation[]>([]);
  const [feedItems, setFeedItems] = useState<StudentTimelineItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const canReadReservations = hasScope(session?.scopes, 'unit.reservas.read');
  const canReadFeed = hasScope(session?.scopes, 'unit.read');
  const displayName = session?.fullName || studentAccount?.nomeCliente || 'Aluno FourFit';
  const unitLabel = studentAccount?.estabelecimentoNomeFantasia || authContext.primaryEstabelecimentoId || 'Sem unidade ativa';
  const contract = useMemo(() => resolveStudentContract(studentContract), [studentContract]);
  const openInstallments = useMemo(() => getOpenInstallments(studentInstallments), [studentInstallments]);

  const loadOverview = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const [reservationsResult, feedResult] = await Promise.allSettled([
        canReadReservations ? classesService.getReservations() : Promise.resolve([]),
        canReadFeed ? feedService.getStudentHome(3) : Promise.resolve([]),
      ]);

      if (reservationsResult.status === 'fulfilled') {
        setReservations(reservationsResult.value);
      } else {
        setReservations([]);
        setErrorMessage(
          reservationsResult.reason instanceof Error
            ? reservationsResult.reason.message
            : 'Nao foi possivel carregar o resumo do aluno.',
        );
      }

      if (feedResult.status === 'fulfilled') {
        setFeedItems(feedResult.value);
      } else {
        setFeedItems([]);
      }
    } finally {
      setIsLoading(false);
    }
  }, [canReadFeed, canReadReservations]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  async function handleRefresh() {
    setIsRefreshing(true);

    try {
      await refreshStudentContext();
      await loadOverview();
    } finally {
      setIsRefreshing(false);
    }
  }

  const nextReservation = useMemo(
    () =>
      [...reservations]
        .filter((item) => item.status !== 'Cancelada' && item.status !== 'NoShow')
        .filter((item) => toReservationEndDate(item) >= new Date())
        .sort((left, right) => left.dataAula.localeCompare(right.dataAula) || left.horaInicio.localeCompare(right.horaInicio))[0] ?? null,
    [reservations],
  );

  const feedPreview = useMemo(() => {
    const item = feedItems[0];

    if (!item) {
      return null;
    }

    return mapTimelineItemToPreviewItem(item, {
      fallbackCompanyLabel: studentAccount?.clienteSistemaNomeFantasia || 'FourFit',
      fallbackUnitLabel: unitLabel,
    });
  }, [feedItems, studentAccount?.clienteSistemaNomeFantasia, unitLabel]);

  return (
    <AppScreen
      activeRoute={STUDENT_ROUTES.HOME}
      showBottomNavigation
      header={{
        title: 'FourFit',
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
              Area do aluno
            </AppText>
            <AppText variant="h2">Ola, {displayName.split(' ')[0] || 'Aluno'}</AppText>
            <AppText variant="body" tone="secondary">
              Resumo rapido de contrato, agenda e comunicados da unidade ativa.
            </AppText>
          </View>
          <View style={[styles.heroIcon, { backgroundColor: theme.colors.primarySoft }]}>
            <MaterialCommunityIcons name="account-circle-outline" size={32} color={theme.colors.primary} />
          </View>
        </View>
      </AppCard>

      {errorMessage ? (
        <FeedbackBanner title="Resumo indisponivel" message={errorMessage} tone="error" />
      ) : null}

      {isLoading ? (
        <AppLoadingState
          title="Carregando seu painel"
          description="Buscando contrato, reservas e destaques da unidade."
        />
      ) : (
        <>
          <View style={styles.summaryGrid}>
            <AppCard tone="soft" padding={16}>
              <AppText variant="caption" tone="secondary" weight="bold">
                Contrato
              </AppText>
              <AppText variant="h3">{contract.planName || 'Sem contrato'}</AppText>
              <AppText variant="caption" tone="secondary">
                {contract.status || 'Aguardando leitura oficial'}
              </AppText>
            </AppCard>

            <AppCard tone="soft" padding={16}>
              <AppText variant="caption" tone="secondary" weight="bold">
                Financeiro
              </AppText>
              <AppText variant="h3">
                {studentEligibility?.possuiPendenciaFinanceira ? 'Pendente' : 'Em dia'}
              </AppText>
              <AppText variant="caption" tone="secondary">
                {openInstallments.length
                  ? `${openInstallments.length} mensalidade(s) em aberto`
                  : 'Sem pendencias abertas'}
              </AppText>
            </AppCard>
          </View>

          {nextReservation ? (
            <AppCard>
              <AppText variant="h3">Proxima reserva</AppText>
              <AppText variant="body">{nextReservation.turmaTitulo}</AppText>
              <AppText variant="caption" tone="secondary">
                {formatDateTime(nextReservation.dataAula, nextReservation.horaInicio)}
              </AppText>
              <AppText variant="caption" tone="secondary">
                {nextReservation.estabelecimentoNomeFantasia} • Coach {nextReservation.coachNome}
              </AppText>
              <AppButton
                label="Ver reservas"
                variant="secondary"
                onPress={() => navigation.navigate(STUDENT_ROUTES.WORKOUT as never)}
              />
            </AppCard>
          ) : (
            <AppEmptyState
              icon="calendar-blank-outline"
              title="Nenhuma reserva futura"
              description="Assim que voce reservar uma aula, ela aparece aqui com horario e unidade."
              actionLabel="Ir para treino"
              onAction={() => navigation.navigate(STUDENT_ROUTES.WORKOUT as never)}
            />
          )}

          <AppCard>
            <AppText variant="h3">Comunicados da unidade</AppText>
            {feedPreview ? (
              <View style={styles.feedBlock}>
                <AppText variant="caption" tone="primary" weight="bold">
                  {feedPreview.categoryLabel}
                </AppText>
                <AppText variant="body" weight="semibold">
                  {feedPreview.title}
                </AppText>
                <AppText variant="caption" tone="secondary">
                  {feedPreview.body}
                </AppText>
              </View>
            ) : (
              <AppText variant="body" tone="secondary">
                Nenhuma publicacao oficial foi retornada para a unidade ativa.
              </AppText>
            )}
          </AppCard>

          <View style={styles.actionsRow}>
            <AppButton
              label="Abrir financeiro"
              variant="secondary"
              onPress={() => navigation.navigate(STUDENT_ROUTES.FINANCIAL as never)}
            />
            <AppButton
              label="Atualizar perfil"
              variant="secondary"
              onPress={() => navigation.navigate(STUDENT_ROUTES.PROFILE as never)}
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
    width: 64,
    height: 64,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryGrid: {
    gap: 12,
  },
  feedBlock: {
    gap: 8,
  },
  actionsRow: {
    gap: 12,
  },
});
