import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { hasScope } from '../../../../core/auth/scopeHelpers';
import { AppSurfaceCard } from '../../../../shared/ui/AppSurfaceCard';
import { FeedbackBanner } from '../../../../shared/ui/FeedbackBanner';
import { useAuthStore } from '../../../../store/authStore';
import { AppThemeColors } from '../../../../theme/colors';
import { useAppTheme } from '../../../../theme/ThemeModeContext';
import { classesService } from '../../classes/services/classesService';
import type { StudentReservation } from '../../classes/types/classes';
import {
  getBlockingInstallment,
  getOpenInstallments,
  getPrimaryBlockingReason,
  resolveStudentContract,
} from '../../plans/utils/contractPresentation';
import { feedService } from '../services/feedService';
import { mapTimelineItemToPreviewItem } from '../services/timelinePresentation';
import type { StudentTimelineItem } from '../types/feed';

function formatDate(value?: string | null) {
  if (!value) {
    return '--';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString('pt-BR');
}

function formatMoney(value?: number | null) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value ?? 0);
}

function formatDateTime(dateValue: string, timeValue: string) {
  const date = new Date(`${dateValue}T${timeValue}:00`);

  if (Number.isNaN(date.getTime())) {
    return `${dateValue} | ${timeValue}`;
  }

  return `${date.toLocaleDateString('pt-BR')} | ${timeValue}`;
}

function toReservationStartDate(reservation: StudentReservation) {
  return new Date(`${reservation.dataAula}T${reservation.horaInicio}:00`);
}

function toReservationEndDate(reservation: StudentReservation) {
  return new Date(`${reservation.dataAula}T${reservation.horaFim}:00`);
}

function getUpcomingReservations(reservations: StudentReservation[]) {
  const now = new Date();

  return [...reservations]
    .filter((item) => item.status !== 'Cancelada' && item.status !== 'NoShow')
    .filter((item) => toReservationEndDate(item) >= now)
    .sort((a, b) => toReservationStartDate(a).getTime() - toReservationStartDate(b).getTime());
}

function buildLimitedAccessMessage(canWriteReservations: boolean, canWriteCheckin: boolean) {
  if (!canWriteReservations && !canWriteCheckin) {
    return 'Sua sessao atual pode consultar dados, mas reserva e check-in ainda nao estao liberados neste contexto.';
  }

  if (!canWriteReservations) {
    return 'Sua sessao atual consegue consultar a agenda, mas ainda nao permite criar ou cancelar reservas.';
  }

  return 'Sua sessao atual consegue consultar o aluno, mas o registro de check-in ainda nao esta liberado.';
}

export function StudentAreaScreen() {
  const colors = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const session = useAuthStore((state) => state.session);
  const studentAccount = useAuthStore((state) => state.studentAccount);
  const studentContract = useAuthStore((state) => state.studentContract);
  const studentInstallments = useAuthStore((state) => state.studentInstallments);
  const studentEligibility = useAuthStore((state) => state.studentEligibility);
  const studentContextError = useAuthStore((state) => state.studentContextError);
  const authContext = useAuthStore((state) => state.authContext);
  const refreshStudentContext = useAuthStore((state) => state.refreshStudentContext);
  const [reservations, setReservations] = useState<StudentReservation[]>([]);
  const [feedItems, setFeedItems] = useState<StudentTimelineItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [feedErrorMessage, setFeedErrorMessage] = useState<string | null>(null);

  const canReadReservations = hasScope(session?.scopes, 'unit.reservas.read');
  const canReadFeed = hasScope(session?.scopes, 'unit.read');
  const canWriteReservations = hasScope(session?.scopes, 'unit.reservas.write');
  const canWriteCheckin = hasScope(session?.scopes, 'unit.checkin.write');
  const profileName = session?.fullName || studentAccount?.nomeCliente || session?.email || 'Aluno FourFit';
  const companyLabel = studentAccount?.clienteSistemaNomeFantasia || authContext.primaryEmpresaId || 'Sem empresa ativa';
  const unitLabel =
    studentAccount?.estabelecimentoNomeFantasia || authContext.primaryEstabelecimentoId || 'Sem unidade ativa';
  const activeProfileLabel = session?.activeProfile || 'ALUNO';
  const activeCargoLabel = session?.activeCargoNome || 'Autoatendimento';

  const loadOverview = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    setFeedErrorMessage(null);

    try {
      const reservationRequest =
        canReadReservations
          ? classesService.getReservations()
          : Promise.resolve<StudentReservation[]>([]);
      const feedRequest = canReadFeed
        ? feedService.getStudentHome(5)
        : Promise.resolve<StudentTimelineItem[]>([]);

      const [reservationsResult, feedResult] = await Promise.allSettled([reservationRequest, feedRequest]);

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
        setFeedErrorMessage(
          feedResult.reason instanceof Error
            ? feedResult.reason.message
            : 'Nao foi possivel carregar a timeline do aluno.',
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, [canReadFeed, canReadReservations]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  async function handleRefresh() {
    setIsRefreshing(true);
    setErrorMessage(null);
    setFeedErrorMessage(null);

    try {
      const result = await refreshStudentContext();

      if (result.status === 'success' || result.status === 'degraded') {
        await loadOverview();
      } else if (result.status === 'error') {
        setErrorMessage(result.message ?? 'Nao foi possivel atualizar os dados do aluno no momento.');
      }
    } finally {
      setIsRefreshing(false);
    }
  }

  const upcomingReservations = useMemo(() => getUpcomingReservations(reservations), [reservations]);
  const nextReservations = useMemo(() => upcomingReservations.slice(0, 3), [upcomingReservations]);
  const nextReservation = nextReservations[0] ?? null;
  const latestFeedItem = feedItems[0] ?? null;
  const latestFeedPreview = useMemo(
    () =>
      latestFeedItem
        ? mapTimelineItemToPreviewItem(latestFeedItem, {
            fallbackUnitLabel: unitLabel,
            fallbackCompanyLabel: companyLabel,
          })
        : null,
    [companyLabel, latestFeedItem, unitLabel],
  );
  const contract = useMemo(() => resolveStudentContract(studentContract), [studentContract]);
  const primaryBlockingReason = useMemo(
    () => getPrimaryBlockingReason(studentEligibility),
    [studentEligibility],
  );
  const openInstallments = useMemo(
    () => getOpenInstallments(studentInstallments),
    [studentInstallments],
  );
  const blockingInstallment = useMemo(
    () => getBlockingInstallment(studentInstallments, studentEligibility),
    [studentEligibility, studentInstallments],
  );
  const limitedAccessMessage = useMemo(() => {
    if (canWriteReservations && canWriteCheckin) {
      return null;
    }

    return buildLimitedAccessMessage(canWriteReservations, canWriteCheckin);
  }, [canWriteCheckin, canWriteReservations]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.primary} />}
    >
      <AppSurfaceCard style={styles.heroCard}>
        <View style={styles.heroTop}>
          <View style={styles.heroBadge}>
            <Text style={styles.heroBadgeText}>Aluno</Text>
          </View>
          <View style={styles.scopeBadge}>
            <MaterialCommunityIcons name="shield-check-outline" size={16} color={colors.primary} />
            <Text style={styles.scopeBadgeText}>{session?.scopes.length ?? 0} escopos</Text>
          </View>
        </View>

        <Text style={styles.heroTitle}>{profileName}</Text>
        <Text style={styles.heroSubtitle}>
          O app agora prioriza contexto, plano e autoatendimento com dados reais da API FourFit.
        </Text>

        <View style={styles.contextGrid}>
          <View style={styles.contextCard}>
            <Text style={styles.contextLabel}>Empresa ativa</Text>
            <Text style={styles.contextValue}>{companyLabel}</Text>
          </View>
          <View style={styles.contextCard}>
            <Text style={styles.contextLabel}>Unidade ativa</Text>
            <Text style={styles.contextValue}>{unitLabel}</Text>
          </View>
        </View>
      </AppSurfaceCard>

      {!authContext.hasEmpresa || !authContext.hasEstabelecimento ? (
        <FeedbackBanner
          title="Contexto incompleto"
          message="Empresa e unidade ativas sao obrigatorias para refletir corretamente contrato, agenda e presenca."
          tone="info"
        />
      ) : null}

      {limitedAccessMessage ? (
        <FeedbackBanner title="Autoatendimento parcial" message={limitedAccessMessage} tone="info" />
      ) : null}

      {studentEligibility && !studentEligibility.permitido ? (
        <FeedbackBanner
          title={primaryBlockingReason?.titulo || 'Bloqueio oficial do aluno'}
          message={primaryBlockingReason?.mensagem || studentEligibility.mensagem}
          tone="error"
        />
      ) : null}

      {studentContextError ? (
        <FeedbackBanner
          title="Atualizacao parcial do aluno"
          message={studentContextError}
          tone="error"
        />
      ) : null}

      {errorMessage ? <FeedbackBanner title="Resumo indisponivel" message={errorMessage} tone="error" /> : null}
      {feedErrorMessage ? <FeedbackBanner title="Feed indisponivel" message={feedErrorMessage} tone="error" /> : null}

      <AppSurfaceCard style={styles.feedHighlightCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Timeline em destaque</Text>
          <Text style={styles.sectionHint}>{feedItems.length ? 'Atualizacoes da unidade' : 'Sem publicacoes'}</Text>
        </View>

        {!canReadFeed ? (
          <Text style={styles.emptyText}>
            Esta sessao ainda nao possui permissao para consultar a timeline oficial do estabelecimento.
          </Text>
        ) : isLoading && !latestFeedPreview ? (
          <View style={styles.loadingBlock}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.loadingText}>Carregando comunicados da unidade...</Text>
          </View>
        ) : !latestFeedPreview ? (
          <Text style={styles.emptyText}>
            Nenhum item oficial foi encontrado para a unidade ativa. Assim que o backend devolver novos eventos, eles aparecem aqui.
          </Text>
        ) : (
          <View style={styles.feedItem}>
            <View style={styles.feedTop}>
              <View style={styles.feedBadge}>
                <Text style={styles.feedBadgeText}>{latestFeedPreview.categoryLabel}</Text>
              </View>
              <Text style={styles.feedMeta}>{latestFeedPreview.publishedAt}</Text>
            </View>

            <Text style={styles.feedTitle}>{latestFeedPreview.title}</Text>
            <Text style={styles.feedContent}>{latestFeedPreview.body}</Text>
            <Text style={styles.feedFooter}>
              {latestFeedPreview.author} - {latestFeedPreview.unitLabel}
            </Text>

            {feedItems.length > 1 ? (
              <Text style={styles.highlightNote}>
                Abra a Timeline para acompanhar os outros {feedItems.length - 1} itens desta unidade.
              </Text>
            ) : null}
          </View>
        )}
      </AppSurfaceCard>

      <View style={styles.summaryGrid}>
        <AppSurfaceCard style={styles.summaryCard} tone="alt">
          <Text style={styles.summaryLabel}>Contrato</Text>
          <Text style={styles.summaryValue}>{contract.planName || 'Sem contrato'}</Text>
          <Text style={styles.summaryHint}>{contract.status || 'Aguardando leitura oficial'}</Text>
        </AppSurfaceCard>

        <AppSurfaceCard style={styles.summaryCard} tone="alt">
          <Text style={styles.summaryLabel}>Vigencia</Text>
          <Text style={styles.summaryValue}>{formatDate(contract.endDate || studentEligibility?.dataFimVigencia)}</Text>
          <Text style={styles.summaryHint}>
            {contract.source !== 'none' ? 'Data final do contrato oficial' : 'Sem data para exibir'}
          </Text>
        </AppSurfaceCard>

        <AppSurfaceCard style={styles.summaryCard} tone="alt">
          <Text style={styles.summaryLabel}>Financeiro</Text>
          <Text style={styles.summaryValue}>
            {studentEligibility
              ? studentEligibility.possuiPendenciaFinanceira
                ? 'Pendente'
                : 'Em dia'
              : 'Indisponivel'}
          </Text>
          <Text style={styles.summaryHint}>
            {studentEligibility?.possuiPendenciaFinanceira
              ? primaryBlockingReason?.titulo || 'Existe pendencia oficial'
              : openInstallments.length
                ? `${openInstallments.length} mensalidade(s) com saldo em aberto`
                : 'Sem pendencia oficial retornada'}
          </Text>
        </AppSurfaceCard>

        <AppSurfaceCard style={styles.summaryCard} tone="alt">
          <Text style={styles.summaryLabel}>Elegibilidade</Text>
          <Text style={styles.summaryValue}>
            {studentEligibility ? (studentEligibility.permitido ? 'Liberada' : 'Bloqueada') : 'Indisponivel'}
          </Text>
          <Text style={styles.summaryHint}>
            {studentEligibility?.mensagem ||
              (canWriteCheckin ? 'Regra final validada no backend' : 'Sessao ainda sem permissao de check-in')}
          </Text>
        </AppSurfaceCard>
      </View>

      <AppSurfaceCard style={styles.planCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Contrato do aluno</Text>
          <View
            style={[
              styles.statusBadge,
              studentEligibility && !studentEligibility.permitido
                ? styles.statusDanger
                : contract.source !== 'none'
                  ? styles.statusSuccess
                  : styles.statusMuted,
            ]}
          >
            <Text style={styles.statusBadgeText}>{contract.status || studentEligibility?.status || 'Sem contrato'}</Text>
          </View>
        </View>

        {contract.source === 'none' ? (
          <Text style={styles.emptyText}>
            Nenhum contrato oficial foi retornado para esta sessao. O dashboard aguarda a leitura oficial do backend para mostrar vigencia e cobranca.
          </Text>
        ) : (
          <View style={styles.planDetails}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Plano</Text>
              <Text style={styles.infoValue}>{contract.planName}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Inicio</Text>
              <Text style={styles.infoValue}>{formatDate(contract.startDate || studentEligibility?.dataInicioVigencia)}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Vencimento</Text>
              <Text style={styles.infoValue}>{formatDate(contract.endDate || studentEligibility?.dataFimVigencia)}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Cobranca</Text>
              <Text style={styles.infoValue}>{contract.billingType || 'Nao informado'}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Limite semanal</Text>
              <Text style={styles.infoValue}>
                {contract.accessFree ? 'Acesso livre' : `${contract.weeklyLimit} aula(s)`}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Fonte</Text>
              <Text style={styles.infoValue}>{contract.sourceLabel}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Mensagem oficial</Text>
              <Text style={styles.infoValue}>{studentEligibility?.mensagem || 'Sem mensagem oficial no momento'}</Text>
            </View>
          </View>
        )}
      </AppSurfaceCard>

      <AppSurfaceCard style={styles.planCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Situacao financeira</Text>
          <Text style={styles.sectionHint}>
            {studentEligibility?.possuiPendenciaFinanceira ? 'Pendencia oficial' : 'Sem pendencia oficial'}
          </Text>
        </View>

        {!studentInstallments.length ? (
          <Text style={styles.emptyText}>
            Nenhuma mensalidade materializada foi retornada pelo backend para o contexto atual do aluno.
          </Text>
        ) : (
          <View style={styles.planDetails}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Mensalidades oficiais</Text>
              <Text style={styles.infoValue}>{studentInstallments.length}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Mensalidades abertas</Text>
              <Text style={styles.infoValue}>{openInstallments.length}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Mensalidade bloqueante</Text>
              <Text style={styles.infoValue}>
                {blockingInstallment
                  ? `Competencia ${blockingInstallment.sequenciaCompetencia}`
                  : 'Nenhuma mensalidade bloqueante oficial'}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Vencimento bloqueante</Text>
              <Text style={styles.infoValue}>{formatDate(blockingInstallment?.dataVencimento)}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Valor em aberto</Text>
              <Text style={styles.infoValue}>
                {formatMoney(
                  blockingInstallment?.valorAberto ?? studentEligibility?.valorAbertoFinanceiro ?? null,
                )}
              </Text>
            </View>
          </View>
        )}
      </AppSurfaceCard>

      <AppSurfaceCard style={styles.reservationCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Proximas reservas</Text>
          <Text style={styles.sectionHint}>{nextReservation ? 'Agenda futura do aluno' : 'Nenhuma aula marcada'}</Text>
        </View>

        {!canReadReservations ? (
          <Text style={styles.emptyText}>
            Esta sessao ainda nao possui permissao para consultar reservas. O app respeita o escopo liberado pelo backend.
          </Text>
        ) : isLoading ? (
          <View style={styles.loadingBlock}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.loadingText}>Carregando reservas do aluno...</Text>
          </View>
        ) : !nextReservations.length ? (
          <Text style={styles.emptyText}>
            Nenhuma reserva futura encontrada para a unidade ativa. Use a agenda para consultar novas aulas.
          </Text>
        ) : (
          <View style={styles.reservationList}>
            {nextReservations.map((item) => (
              <View key={item.id} style={styles.reservationItem}>
                <View style={styles.reservationTop}>
                  <View style={styles.reservationTextBlock}>
                    <Text style={styles.reservationTitle}>{item.turmaTitulo}</Text>
                    <Text style={styles.reservationMeta}>{item.modalidadeDescricao}</Text>
                  </View>
                  <View
                    style={[
                      styles.reservationStatus,
                      item.status === 'ListaEspera' ? styles.waitingStatus : styles.confirmedStatus,
                    ]}
                  >
                    <Text style={styles.reservationStatusText}>{item.status}</Text>
                  </View>
                </View>

                <Text style={styles.reservationInfo}>{formatDateTime(item.dataAula, item.horaInicio)}</Text>
                <Text style={styles.reservationInfo}>Coach {item.coachNome}</Text>
                <Text style={styles.reservationInfo}>{item.estabelecimentoNomeFantasia}</Text>
              </View>
            ))}
          </View>
        )}
      </AppSurfaceCard>

      <AppSurfaceCard style={styles.sessionCard} tone="alt">
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Sessao do aluno</Text>
          <Text style={styles.sectionHint}>Escopos e contexto ativos</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Perfil ativo</Text>
          <Text style={styles.infoValue}>{activeProfileLabel}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Cargo ativo</Text>
          <Text style={styles.infoValue}>{activeCargoLabel}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>E-mail</Text>
          <Text style={styles.infoValue}>{session?.email || '--'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Reservas</Text>
          <Text style={styles.infoValue}>{canWriteReservations ? 'Pode reservar' : 'Somente consulta'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Check-in</Text>
          <Text style={styles.infoValue}>{canWriteCheckin ? 'Pode registrar' : 'Aguardando permissao'}</Text>
        </View>
      </AppSurfaceCard>
    </ScrollView>
  );
}

const createStyles = (colors: AppThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: 20,
      gap: 18,
    },
    heroCard: {
      gap: 18,
      backgroundColor: colors.surface,
    },
    heroTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 12,
    },
    heroBadge: {
      borderRadius: 999,
      backgroundColor: 'rgba(37, 99, 235, 0.12)',
      borderWidth: 1,
      borderColor: 'rgba(37, 99, 235, 0.18)',
      paddingHorizontal: 12,
      paddingVertical: 6,
    },
    heroBadgeText: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: '800',
      textTransform: 'uppercase',
    },
    scopeBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      borderRadius: 999,
      backgroundColor: colors.surfaceAlt,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    scopeBadgeText: {
      color: colors.text,
      fontSize: 12,
      fontWeight: '700',
    },
    heroTitle: {
      color: colors.heading,
      fontSize: 28,
      fontWeight: '900',
      lineHeight: 34,
    },
    heroSubtitle: {
      color: colors.textMuted,
      fontSize: 14,
      lineHeight: 21,
    },
    contextGrid: {
      gap: 12,
    },
    contextCard: {
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceAlt,
      padding: 16,
      gap: 6,
    },
    contextLabel: {
      color: colors.secondary,
      fontSize: 12,
      fontWeight: '800',
      textTransform: 'uppercase',
      letterSpacing: 1.1,
    },
    contextValue: {
      color: colors.heading,
      fontSize: 16,
      fontWeight: '700',
      lineHeight: 22,
    },
    summaryGrid: {
      gap: 12,
    },
    summaryCard: {
      gap: 8,
    },
    summaryLabel: {
      color: colors.secondary,
      fontSize: 12,
      fontWeight: '800',
      textTransform: 'uppercase',
      letterSpacing: 1.1,
    },
    summaryValue: {
      color: colors.heading,
      fontSize: 24,
      fontWeight: '900',
      lineHeight: 30,
    },
    summaryHint: {
      color: colors.textMuted,
      fontSize: 13,
      lineHeight: 19,
    },
    planCard: {
      gap: 16,
    },
    feedHighlightCard: {
      gap: 16,
    },
    sessionCard: {
      gap: 14,
    },
    reservationCard: {
      gap: 16,
    },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 12,
      flexWrap: 'wrap',
    },
    sectionTitle: {
      color: colors.heading,
      fontSize: 20,
      fontWeight: '800',
    },
    sectionHint: {
      color: colors.textMuted,
      fontSize: 12,
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: 0.8,
    },
    statusBadge: {
      borderRadius: 999,
      paddingHorizontal: 12,
      paddingVertical: 7,
    },
    statusSuccess: {
      backgroundColor: 'rgba(16, 185, 129, 0.18)',
    },
    statusDanger: {
      backgroundColor: 'rgba(239, 68, 68, 0.16)',
    },
    statusMuted: {
      backgroundColor: colors.surfaceAlt,
    },
    statusBadgeText: {
      color: colors.heading,
      fontSize: 12,
      fontWeight: '800',
      textTransform: 'uppercase',
    },
    planDetails: {
      gap: 12,
    },
    infoRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 14,
    },
    infoLabel: {
      color: colors.textMuted,
      fontSize: 14,
      fontWeight: '600',
      flex: 1,
    },
    infoValue: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '700',
      flex: 1,
      textAlign: 'right',
    },
    emptyText: {
      color: colors.textMuted,
      fontSize: 14,
      lineHeight: 21,
    },
    loadingBlock: {
      alignItems: 'center',
      justifyContent: 'center',
      gap: 12,
      paddingVertical: 20,
    },
    loadingText: {
      color: colors.textMuted,
      fontSize: 14,
    },
    reservationList: {
      gap: 12,
    },
    reservationItem: {
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceAlt,
      padding: 16,
      gap: 8,
    },
    reservationTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 12,
      alignItems: 'flex-start',
    },
    reservationTextBlock: {
      flex: 1,
      gap: 4,
    },
    reservationTitle: {
      color: colors.heading,
      fontSize: 16,
      fontWeight: '800',
    },
    reservationMeta: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '600',
    },
    reservationStatus: {
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 6,
    },
    confirmedStatus: {
      backgroundColor: 'rgba(37, 99, 235, 0.12)',
    },
    waitingStatus: {
      backgroundColor: 'rgba(249, 115, 22, 0.18)',
    },
    reservationStatusText: {
      color: colors.heading,
      fontSize: 11,
      fontWeight: '800',
      textTransform: 'uppercase',
    },
    reservationInfo: {
      color: colors.textMuted,
      fontSize: 13,
      lineHeight: 19,
      fontWeight: '600',
    },
    feedItem: {
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceAlt,
      padding: 16,
      gap: 10,
    },
    feedTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 12,
      flexWrap: 'wrap',
    },
    feedBadge: {
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 6,
      backgroundColor: 'rgba(37, 99, 235, 0.12)',
    },
    feedBadgeText: {
      color: colors.primary,
      fontSize: 11,
      fontWeight: '800',
      textTransform: 'uppercase',
    },
    feedMeta: {
      color: colors.textMuted,
      fontSize: 12,
      fontWeight: '600',
    },
    feedTitle: {
      color: colors.heading,
      fontSize: 16,
      fontWeight: '800',
      lineHeight: 22,
    },
    feedContent: {
      color: colors.text,
      fontSize: 14,
      lineHeight: 21,
    },
    feedFooter: {
      color: colors.textMuted,
      fontSize: 12,
      fontWeight: '600',
    },
    highlightNote: {
      color: colors.textMuted,
      fontSize: 12,
      lineHeight: 18,
      fontWeight: '700',
    },
  });
