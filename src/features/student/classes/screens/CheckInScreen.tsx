import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { hasScope } from '../../../../core/auth/scopeHelpers';
import { parseNumericId } from '../../../../core/auth/session';
import { FeedbackBanner } from '../../../../shared/ui/FeedbackBanner';
import { useAuthStore } from '../../../../store/authStore';
import { AppThemeColors } from '../../../../theme/colors';
import { useAppTheme } from '../../../../theme/ThemeModeContext';
import { classesService } from '../services/classesService';
import type { StudentCheckin, StudentReservation } from '../types/classes';

function toDate(value: string, hour = '00:00') {
  return new Date(`${value}T${hour}:00`);
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString('pt-BR');
}

export function CheckInScreen() {
  const colors = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const session = useAuthStore((state) => state.session);
  const studentAccount = useAuthStore((state) => state.studentAccount);
  const authContext = useAuthStore((state) => state.authContext);
  const [reservations, setReservations] = useState<StudentReservation[]>([]);
  const [checkins, setCheckins] = useState<StudentCheckin[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const sessionEstabelecimentoId = parseNumericId(authContext.primaryEstabelecimentoId);
  const currentEstabelecimentoId = sessionEstabelecimentoId ?? studentAccount?.estabelecimentoId ?? null;
  const isSessionContextDifferentFromStudent =
    Boolean(sessionEstabelecimentoId && studentAccount?.estabelecimentoId) &&
    sessionEstabelecimentoId !== studentAccount?.estabelecimentoId;
  const contextLabel = isSessionContextDifferentFromStudent
    ? `Unidade ativa da sessao ${authContext.primaryEstabelecimentoId}`
    : studentAccount?.estabelecimentoNomeFantasia ?? authContext.primaryEstabelecimentoId;
  const canReadReservations = hasScope(session?.scopes, 'unit.reservas.read');
  const canReadCheckins = hasScope(session?.scopes, 'unit.checkin.read');
  const canWriteCheckin = hasScope(session?.scopes, 'unit.checkin.write');

  const loadReservations = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const today = new Date().toISOString().split('T')[0];
      const [reservationData, checkinData] = await Promise.all([
        canReadReservations ? classesService.getReservations() : Promise.resolve([]),
        canReadCheckins && currentEstabelecimentoId
          ? classesService.getMyHistory(today)
          : Promise.resolve([]),
      ]);

      setReservations(reservationData);
      setCheckins(checkinData);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Nao foi possivel carregar as reservas.');
    } finally {
      setIsLoading(false);
    }
  }, [canReadCheckins, canReadReservations, currentEstabelecimentoId]);

  useEffect(() => {
    loadReservations();
  }, [loadReservations]);

  async function handleRefresh() {
    setIsRefreshing(true);
    await loadReservations();
    setIsRefreshing(false);
  }

  const activeReservations = useMemo(() => {
    const now = new Date();

    return reservations
      .filter((item) => item.status !== 'Cancelada' && item.status !== 'NoShow')
      .filter((item) => toDate(item.dataAula, item.horaFim) >= now)
      .sort((a, b) => toDate(a.dataAula, a.horaInicio).getTime() - toDate(b.dataAula, b.horaInicio).getTime());
  }, [reservations]);

  const todayReservations = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return activeReservations.filter((item) => item.dataAula?.startsWith(today));
  }, [activeReservations]);

  const checkinMap = useMemo(
    () =>
      new Map(
        checkins
          .filter((item) => item.turmaAulaId != null || item.reservaAulaId != null)
          .map((item) => [`${item.reservaAulaId ?? 'sem-reserva'}:${item.turmaAulaId ?? 'sem-turma'}`, item]),
      ),
    [checkins],
  );

  async function handleRegisterCheckin(reservation: StudentReservation) {
    if (!canWriteCheckin) {
      return;
    }

    setIsSubmitting(reservation.id);
    setFeedbackMessage(null);
    setErrorMessage(null);

    try {
      const response = await classesService.registerCheckin({
        turmaAulaId: reservation.turmaAulaId,
        reservaAulaId: reservation.id,
        origem: 'Aula',
      });

      setFeedbackMessage((response as { message?: string; data?: { observacao?: string } } | undefined)?.data?.observacao
        ?? (response as { message?: string } | undefined)?.message
        ?? 'Presenca registrada com sucesso.');
      await loadReservations();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Nao foi possivel registrar a presenca.');
    } finally {
      setIsSubmitting(null);
    }
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.primary} />}
    >
      <View style={styles.heroCard}>
        <Text style={styles.heroEyebrow}>Check-in FourFit</Text>
        <Text style={styles.heroTitle}>Use a reserva do dia como base da sua presenca.</Text>
        <Text style={styles.heroText}>
          O app mostra as reservas da unidade ativa e envia o pedido de check-in. A API decide se o resultado fica liberado, pendente ou bloqueado.
        </Text>
      </View>

      {contextLabel ? (
        <Text style={styles.contextText}>Unidade: {contextLabel}</Text>
      ) : null}

      {!currentEstabelecimentoId ? (
        <FeedbackBanner
          title="Sem unidade ativa"
          message="O check-in depende da unidade ativa da sessao. Sem esse contexto, a API nao valida elegibilidade nem presenca."
          tone="info"
        />
      ) : null}

      {isSessionContextDifferentFromStudent ? (
        <FeedbackBanner
          title="Sessao com outra unidade ativa"
          message="O check-in segue a unidade ativa da sessao autenticada. Se o aluno estiver vinculado a outra unidade, o backend pode bloquear a operacao."
          tone="info"
        />
      ) : null}

      {!canReadReservations ? (
        <FeedbackBanner
          title="Reserva indisponivel"
          message="A sessao atual nao possui leitura de reservas. Sem isso, o app nao consegue montar a base do check-in."
          tone="info"
        />
      ) : null}

      {!canReadCheckins ? (
        <FeedbackBanner
          title="Historico parcial"
          message="A sessao atual nao possui leitura de check-ins. O app mostra reservas, mas o status de presenca pode ficar incompleto."
          tone="info"
        />
      ) : null}

      {!canWriteCheckin ? (
        <FeedbackBanner
          title="Check-in bloqueado"
          message="Sua sessao atual ainda nao permite registrar presenca nesta unidade."
          tone="info"
        />
      ) : null}

      {feedbackMessage ? (
        <View style={[styles.feedbackCard, styles.successCard]}>
          <Text style={styles.feedbackTitle}>Check-in atualizado</Text>
          <Text style={styles.successText}>{feedbackMessage}</Text>
        </View>
      ) : null}
      {errorMessage ? (
        <View style={[styles.feedbackCard, styles.errorCard]}>
          <Text style={styles.feedbackTitle}>Nao foi possivel concluir</Text>
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      ) : null}

        {isLoading ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.loadingText}>Carregando reservas e status de check-in...</Text>
          </View>
        ) : null}

      {!isLoading ? (
        <>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Reservas de hoje</Text>
            {!todayReservations.length ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>{currentEstabelecimentoId ? 'Nenhuma reserva para hoje' : 'Check-in indisponivel sem unidade ativa'}</Text>
                <Text style={styles.emptyText}>
                  {currentEstabelecimentoId
                    ? 'Quando o aluno reservar uma aula para o dia atual, ela aparece aqui como base do check-in.'
                    : 'Defina a unidade correta para carregar reservas e liberar o check-in.'}
                </Text>
              </View>
            ) : (
              todayReservations.map((item) => (
                (() => {
                  const checkin = checkinMap.get(`${item.id}:${item.turmaAulaId}`);
                  const isBusy = isSubmitting === item.id;

                  return (
                    <View key={item.id} style={styles.reservationCard}>
                      <Text style={styles.cardTitle}>{item.turmaTitulo}</Text>
                      <Text style={styles.cardMeta}>{item.modalidadeDescricao}</Text>
                      <Text style={styles.cardTime}>
                        {formatDate(item.dataAula)} | {item.horaInicio} - {item.horaFim}
                      </Text>
                      <Text style={styles.cardCoach}>Coach {item.coachNome}</Text>
                      <View style={styles.actionRow}>
                        <View style={[styles.statusPill, checkin && styles.checkinPill]}>
                          <Text style={[styles.statusText, checkin && styles.checkinText]}>
                            {checkin ? checkin.status : item.status}
                          </Text>
                        </View>

                        {checkin ? (
                          <Text style={styles.registeredText}>Presenca registrada</Text>
                        ) : (
                          <Pressable
                            disabled={isBusy || !canWriteCheckin}
                            onPress={() => handleRegisterCheckin(item)}
                            style={[
                              styles.primaryButton,
                              (isBusy || !canWriteCheckin) && styles.buttonDisabled,
                              styles.inlineButton,
                            ]}
                          >
                            <Text style={styles.primaryButtonText}>
                              {!canWriteCheckin ? 'Sessao sem permissao' : isBusy ? 'Registrando...' : 'Registrar presenca'}
                            </Text>
                          </Pressable>
                        )}
                      </View>
                    </View>
                  );
                })()
              ))
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Proximas reservas</Text>
            {!activeReservations.length ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>Nenhuma reserva ativa</Text>
                <Text style={styles.emptyText}>Use a agenda para reservar as proximas aulas do aluno.</Text>
              </View>
            ) : (
              activeReservations.map((item) => (
                <View key={`future-${item.id}`} style={styles.reservationCard}>
                  <Text style={styles.cardTitle}>{item.turmaTitulo}</Text>
                  <Text style={styles.cardMeta}>{item.estabelecimentoNomeFantasia}</Text>
                  <Text style={styles.cardTime}>
                    {formatDate(item.dataAula)} | {item.horaInicio} - {item.horaFim}
                  </Text>
                  <Text style={styles.cardCoach}>Coach {item.coachNome}</Text>
                </View>
              ))
            )}
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}

const createStyles = (colors: AppThemeColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 20,
    gap: 18,
  },
  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    gap: 8,
  },
  heroEyebrow: {
    color: colors.secondary,
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  heroTitle: {
    color: colors.heading,
    fontSize: 28,
    fontWeight: '800',
    lineHeight: 34,
  },
  heroText: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  contextText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  feedbackCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 4,
  },
  successCard: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderColor: 'rgba(16, 185, 129, 0.28)',
  },
  errorCard: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderColor: 'rgba(239, 68, 68, 0.28)',
  },
  feedbackTitle: {
    color: colors.heading,
    fontSize: 13,
    fontWeight: '800',
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
    lineHeight: 19,
  },
  successText: {
    color: colors.success,
    fontSize: 13,
    lineHeight: 19,
  },
  loadingCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    gap: 12,
    alignItems: 'center',
  },
  loadingText: {
    color: colors.textMuted,
    fontSize: 14,
  },
  section: {
    gap: 14,
  },
  sectionTitle: {
    color: colors.heading,
    fontSize: 20,
    fontWeight: '800',
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    gap: 8,
  },
  emptyTitle: {
    color: colors.heading,
    fontSize: 18,
    fontWeight: '800',
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  reservationCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    gap: 8,
  },
  cardTitle: {
    color: colors.heading,
    fontSize: 18,
    fontWeight: '800',
  },
  cardMeta: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  cardTime: {
    color: colors.secondary,
    fontSize: 14,
    fontWeight: '700',
  },
  cardCoach: {
    color: colors.textMuted,
    fontSize: 14,
  },
  statusPill: {
    marginTop: 4,
    alignSelf: 'flex-start',
    borderRadius: 999,
    backgroundColor: 'rgba(37, 99, 235, 0.12)',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  statusText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
  },
  checkinPill: {
    backgroundColor: 'rgba(16, 185, 129, 0.18)',
  },
  checkinText: {
    color: colors.success,
  },
  registeredText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  primaryButton: {
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    backgroundColor: colors.primary,
  },
  inlineButton: {
    minWidth: 170,
  },
  primaryButtonText: {
    color: colors.background,
    fontSize: 14,
    fontWeight: '800',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
});
