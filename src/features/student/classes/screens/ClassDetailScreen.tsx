import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { hasScope } from '../../../../core/auth/scopeHelpers';
import { FeedbackBanner } from '../../../../shared/ui/FeedbackBanner';
import { useAuthStore } from '../../../../store/authStore';
import { AppThemeColors } from '../../../../theme/colors';
import { useAppTheme } from '../../../../theme/ThemeModeContext';
import type { ClassesStackParamList } from '../../../../navigation/student/studentStackTypes';
import { classesService } from '../services/classesService';
import type { StudentClassDetail } from '../types/classes';
import { STUDENT_CLASS_ROUTES } from '../../../../core/navigation/routes';

type Props = NativeStackScreenProps<ClassesStackParamList, typeof STUDENT_CLASS_ROUTES.DETAILS>;

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString('pt-BR');
}

export function ClassDetailScreen({ route }: Props) {
  const colors = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const session = useAuthStore((state) => state.session);
  const { classId } = route.params;
  const [detail, setDetail] = useState<StudentClassDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const canWriteReservations = hasScope(session?.scopes, 'unit.reservas.write');

  const loadDetail = useCallback(async (showLoading = true) => {
    if (showLoading) {
      setIsLoading(true);
    }
    setErrorMessage(null);

    try {
      const response = await classesService.getClassDetail(classId);
      setDetail(response);
    } catch (error) {
      setDetail(null);
      setErrorMessage(error instanceof Error ? error.message : 'Nao foi possivel carregar o detalhe da aula.');
    } finally {
      if (showLoading) {
        setIsLoading(false);
      }
    }
  }, [classId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  async function handleRefresh() {
    setIsRefreshing(true);
    await loadDetail();
    setIsRefreshing(false);
  }

  async function handleReserveClass() {
    if (!detail || !canWriteReservations || isSubmittingAction) {
      return;
    }

    setIsSubmittingAction(true);
    setFeedbackMessage(null);
    setErrorMessage(null);

    try {
      const response = await classesService.reserveClass(detail.id);
      const message =
        (response as { message?: string; data?: { status?: string } } | undefined)?.message ??
        'Reserva atualizada com sucesso.';

      setFeedbackMessage(message);
      await loadDetail(false);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Nao foi possivel reservar a aula.');
    } finally {
      setIsSubmittingAction(false);
    }
  }

  async function handleCancelReservation() {
    if (!detail?.minhaReservaId || !canWriteReservations || isSubmittingAction) {
      return;
    }

    setIsSubmittingAction(true);
    setFeedbackMessage(null);
    setErrorMessage(null);

    try {
      const response = await classesService.cancelReservation(detail.minhaReservaId);
      const message =
        (response as { message?: string; data?: { status?: string } } | undefined)?.message ??
        'Reserva cancelada com sucesso.';

      setFeedbackMessage(message);
      await loadDetail(false);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Nao foi possivel cancelar a reserva.');
    } finally {
      setIsSubmittingAction(false);
    }
  }

  const reservationStatusLabel = detail?.minhaReservaStatus || 'Sem reserva ativa';
  const hasCancelableReservation =
    Boolean(detail?.minhaReservaId) &&
    detail?.minhaReservaStatus !== 'Presente' &&
    detail?.minhaReservaStatus !== 'Cancelada' &&
    detail?.minhaReservaStatus !== 'NoShow';
  const canReserveFromDetail =
    !detail?.minhaReservaId && Boolean(detail?.elegivelParaReserva) && canWriteReservations && !isSubmittingAction;
  const canCancelFromDetail = Boolean(hasCancelableReservation && canWriteReservations && !isSubmittingAction);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.primary} />}
    >
      <View style={styles.heroCard}>
        <Text style={styles.heroEyebrow}>Detalhe da aula</Text>
        <Text style={styles.heroTitle}>{detail?.titulo || route.params.classTitle || 'Carregando aula'}</Text>
        <Text style={styles.heroText}>
          Esta tela reflete vagas, reserva e elegibilidade validadas pelo backend no contexto ativo da sessao.
        </Text>
      </View>

      {feedbackMessage ? <FeedbackBanner title="Aula atualizada" message={feedbackMessage} tone="success" /> : null}
      {errorMessage ? <FeedbackBanner title="Detalhe indisponivel" message={errorMessage} tone="error" /> : null}

      {isLoading ? (
        <View style={styles.loadingCard}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>Carregando dados da aula...</Text>
        </View>
      ) : null}

      {!isLoading && detail ? (
        <>
          {detail.minhaReservaStatus ? (
            <FeedbackBanner
              title="Reserva do aluno"
              message={
                detail.minhaReservaStatus === 'ListaEspera'
                  ? 'Voce esta em lista de espera para esta aula. O backend decide qualquer promocao para vaga.'
                  : `Status atual retornado pela API: ${detail.minhaReservaStatus}.`
              }
              tone={detail.minhaReservaStatus === 'ListaEspera' ? 'info' : 'success'}
            />
          ) : null}

          {!detail.elegivelParaReserva ? (
            <FeedbackBanner
              title="Reserva bloqueada pela API"
              message={detail.mensagemElegibilidadeReserva || 'A reserva nao esta liberada para esta aula.'}
              tone="info"
            />
          ) : null}

          {!detail.elegivelParaCheckin ? (
            <FeedbackBanner
              title="Check-in bloqueado pela API"
              message={detail.mensagemElegibilidadeCheckin || 'O check-in nao esta liberado para esta aula.'}
              tone="info"
            />
          ) : null}

          {!canWriteReservations ? (
            <FeedbackBanner
              title="Reserva em modo consulta"
              message="Sua sessao atual pode consultar o detalhe da aula, mas a API nao liberou criar ou cancelar reservas neste contexto."
              tone="info"
            />
          ) : null}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Acao do aluno</Text>
            <View style={styles.actionCard}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Reserva atual</Text>
                <Text style={styles.infoValue}>{reservationStatusLabel}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Regra da API</Text>
                <Text style={styles.infoValue}>
                  {detail.elegivelParaReserva ? 'Reserva liberada' : 'Reserva bloqueada'}
                </Text>
              </View>

              {detail.minhaReservaStatus === 'ListaEspera' ? (
                <Text style={styles.actionHint}>
                  A fila de espera e controlada no backend. O app apenas reflete o status retornado pela API.
                </Text>
              ) : null}

              {detail.minhaReservaId ? (
                <Pressable
                  disabled={!canCancelFromDetail}
                  onPress={handleCancelReservation}
                  style={[styles.secondaryButton, !canCancelFromDetail && styles.buttonDisabled]}
                >
                  <Text style={styles.secondaryButtonText}>
                    {!canWriteReservations
                      ? 'Sessao sem permissao'
                      : isSubmittingAction
                        ? 'Atualizando...'
                        : hasCancelableReservation
                          ? 'Cancelar reserva'
                          : 'Reserva sem cancelamento'}
                  </Text>
                </Pressable>
              ) : (
                <Pressable
                  disabled={!canReserveFromDetail}
                  onPress={handleReserveClass}
                  style={[styles.primaryButton, !canReserveFromDetail && styles.buttonDisabled]}
                >
                  <Text style={styles.primaryButtonText}>
                    {!canWriteReservations
                      ? 'Sessao sem permissao'
                      : isSubmittingAction
                        ? 'Processando...'
                        : detail.elegivelParaReserva
                          ? 'Reservar aula'
                          : 'Reserva bloqueada pela API'}
                  </Text>
                </Pressable>
              )}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Resumo</Text>
            <View style={styles.infoCard}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Modalidade</Text>
                <Text style={styles.infoValue}>{detail.modalidadeDescricao}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Coach</Text>
                <Text style={styles.infoValue}>{detail.coachNome}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Data</Text>
                <Text style={styles.infoValue}>{formatDate(detail.dataAula)}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Horario</Text>
                <Text style={styles.infoValue}>
                  {detail.horaInicio} - {detail.horaFim}
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Unidade</Text>
                <Text style={styles.infoValue}>{detail.estabelecimentoNomeFantasia}</Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Status operacional</Text>
            <View style={styles.infoCard}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Capacidade</Text>
                <Text style={styles.infoValue}>{detail.capacidadeMaxima} vagas</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Vagas ocupadas</Text>
                <Text style={styles.infoValue}>{detail.vagasOcupadas}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Vagas disponiveis</Text>
                <Text style={styles.infoValue}>{detail.vagasDisponiveis}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Lista de espera</Text>
                <Text style={styles.infoValue}>{detail.permiteListaEspera ? 'Permitida' : 'Nao permitida'}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Lotacao</Text>
                <Text style={styles.infoValue}>{detail.lotada ? 'Turma lotada' : 'Turma com vagas'}</Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Aluno na aula</Text>
            <View style={styles.infoCard}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Reserva atual</Text>
                <Text style={styles.infoValue}>{detail.minhaReservaStatus || 'Sem reserva ativa'}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Elegibilidade para reserva</Text>
                <Text style={styles.infoValue}>{detail.elegivelParaReserva ? 'Liberada' : 'Bloqueada'}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Elegibilidade para check-in</Text>
                <Text style={styles.infoValue}>{detail.elegivelParaCheckin ? 'Liberada' : 'Bloqueada'}</Text>
              </View>
            </View>
          </View>

          {detail.descricao ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Descricao</Text>
              <View style={styles.infoCard}>
                <Text style={styles.descriptionText}>{detail.descricao}</Text>
              </View>
            </View>
          ) : null}
        </>
      ) : null}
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
      gap: 12,
    },
    sectionTitle: {
      color: colors.heading,
      fontSize: 20,
      fontWeight: '800',
    },
    actionCard: {
      backgroundColor: colors.surface,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 18,
      gap: 14,
    },
    infoCard: {
      backgroundColor: colors.surface,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 18,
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
    descriptionText: {
      color: colors.text,
      fontSize: 14,
      lineHeight: 21,
    },
    actionHint: {
      color: colors.textMuted,
      fontSize: 13,
      lineHeight: 19,
    },
    primaryButton: {
      borderRadius: 16,
      paddingVertical: 15,
      paddingHorizontal: 16,
      alignItems: 'center',
      backgroundColor: colors.primary,
    },
    primaryButtonText: {
      color: colors.background,
      fontSize: 14,
      fontWeight: '800',
    },
    secondaryButton: {
      borderRadius: 16,
      paddingVertical: 14,
      paddingHorizontal: 16,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceAlt,
    },
    secondaryButtonText: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '700',
    },
    buttonDisabled: {
      opacity: 0.7,
    },
  });
