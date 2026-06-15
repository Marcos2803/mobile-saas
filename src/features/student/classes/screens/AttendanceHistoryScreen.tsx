import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { hasScope } from '../../../../core/auth/scopeHelpers';
import { parseNumericId } from '../../../../core/auth/session';
import { FeedbackBanner } from '../../../../shared/ui/FeedbackBanner';
import { useAuthStore } from '../../../../store/authStore';
import { AppThemeColors } from '../../../../theme/colors';
import { useAppTheme } from '../../../../theme/ThemeModeContext';
import { classesService } from '../services/classesService';
import type { StudentCheckin } from '../types/classes';

const months = ['JAN.', 'FEV.', 'MAR.', 'ABR.', 'MAI.', 'JUN.', 'JUL.', 'AGO.', 'SET.', 'OUT.', 'NOV.', 'DEZ.'];

function getMonthName(index: number) {
  return months[index] ?? '--';
}

function formatDateTime(value?: string) {
  if (!value) {
    return '--';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return `${date.toLocaleDateString('pt-BR')} ${date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
}

function buildMonthSummary(checkins: StudentCheckin[]) {
  return months.map((month, index) => {
    const items = checkins.filter((item) => {
      const date = new Date(item.dataHoraCheckin);
      return !Number.isNaN(date.getTime()) && date.getMonth() === index;
    });

    return {
      month,
      total: items.length,
    };
  });
}

export function AttendanceHistoryScreen() {
  const colors = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const session = useAuthStore((state) => state.session);
  const studentAccount = useAuthStore((state) => state.studentAccount);
  const authContext = useAuthStore((state) => state.authContext);
  const [checkins, setCheckins] = useState<StudentCheckin[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const currentEstabelecimentoId = studentAccount?.estabelecimentoId ?? parseNumericId(authContext.primaryEstabelecimentoId);
  const contextLabel = studentAccount?.estabelecimentoNomeFantasia ?? authContext.primaryEstabelecimentoId;
  const canReadCheckins = hasScope(session?.scopes, 'unit.checkin.read');

  const loadHistory = useCallback(async () => {
    if (!currentEstabelecimentoId || !canReadCheckins) {
      setCheckins([]);
      setErrorMessage(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const yearStart = new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0];
      const data = await classesService.getMyHistory(yearStart);
      setCheckins(data);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Nao foi possivel carregar o historico.');
    } finally {
      setIsLoading(false);
    }
  }, [canReadCheckins, currentEstabelecimentoId]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  async function handleRefresh() {
    setIsRefreshing(true);
    await loadHistory();
    setIsRefreshing(false);
  }

  const monthSummary = useMemo(() => buildMonthSummary(checkins), [checkins]);
  const latestCheckins = useMemo(
    () =>
      [...checkins]
        .sort((a, b) => new Date(b.dataHoraCheckin).getTime() - new Date(a.dataHoraCheckin).getTime())
        .slice(0, 5),
    [checkins],
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.primary} />}
    >
      <View style={styles.heroCard}>
        <Text style={styles.heroEyebrow}>Historico FourFit</Text>
        <Text style={styles.title}>Treinos no ano</Text>
        <Text style={styles.year}>{new Date().getFullYear()}</Text>
      </View>

      {contextLabel ? (
        <Text style={styles.contextText}>Unidade: {contextLabel}</Text>
      ) : null}

      {!currentEstabelecimentoId ? (
        <FeedbackBanner
          title="Sem unidade ativa"
          message="Historico depende da unidade ativa para consultar os check-ins corretos."
          tone="info"
        />
      ) : null}

      {!canReadCheckins ? (
        <FeedbackBanner
          title="Historico bloqueado"
          message="Sua sessao atual ainda nao possui permissao para consultar check-ins nesta unidade."
          tone="info"
        />
      ) : null}

      {errorMessage ? (
        <View style={[styles.feedbackCard, styles.errorCard]}>
          <Text style={styles.feedbackTitle}>Historico indisponivel</Text>
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      ) : null}

      {isLoading ? (
        <View style={styles.loadingCard}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>Carregando historico de presencas...</Text>
        </View>
      ) : (
        <>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Check-ins registrados</Text>
            <Text style={styles.summaryValue}>{checkins.length}</Text>
            <Text style={styles.summaryText}>Total de presencas registradas no ano atual para o aluno.</Text>
          </View>

          <View style={styles.monthGrid}>
            {monthSummary.map((item, index) => (
              <View key={item.month} style={styles.monthCard}>
                <View style={styles.monthHeader}>
                  <Text style={styles.monthLabel}>{getMonthName(index)}</Text>
                  <View style={[styles.monthBadge, item.total > 0 && styles.monthBadgeActive]}>
                    <Text style={styles.monthBadgeText}>{item.total}</Text>
                  </View>
                </View>
                <Text style={styles.monthText}>
                  {item.total > 0 ? `${item.total} presenca(s) registradas` : 'Sem presencas registradas'}
                </Text>
              </View>
            ))}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Ultimos check-ins</Text>
            {!latestCheckins.length ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>{currentEstabelecimentoId ? 'Nenhuma presenca registrada ainda' : 'Historico indisponivel sem unidade ativa'}</Text>
                <Text style={styles.emptyText}>
                  {currentEstabelecimentoId
                    ? 'Assim que o aluno registrar check-in em uma aula, o historico aparece aqui.'
                    : 'Defina a unidade operacional para consultar o historico correto.'}
                </Text>
              </View>
            ) : (
              latestCheckins.map((item) => (
                <View key={item.id} style={styles.checkinCard}>
                  <Text style={styles.checkinTitle}>{item.turmaTitulo || 'Check-in da unidade'}</Text>
                  <Text style={styles.checkinMeta}>{item.modalidadeDescricao || item.origem}</Text>
                  <Text style={styles.checkinTime}>{formatDateTime(item.dataHoraCheckin)}</Text>
                  <Text style={styles.checkinStatus}>{item.status}</Text>
                </View>
              ))
            )}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const createStyles = (colors: AppThemeColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 18,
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
  title: {
    color: colors.heading,
    fontSize: 28,
    fontWeight: '800',
  },
  year: {
    color: colors.textMuted,
    fontSize: 18,
    fontWeight: '700',
  },
  contextText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
    lineHeight: 19,
  },
  feedbackCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 4,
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
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    gap: 8,
  },
  summaryLabel: {
    color: colors.secondary,
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  summaryValue: {
    color: colors.heading,
    fontSize: 32,
    fontWeight: '900',
  },
  summaryText: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 22,
  },
  monthGrid: {
    gap: 14,
  },
  monthCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 10,
  },
  monthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  monthLabel: {
    color: colors.heading,
    fontSize: 14,
    fontWeight: '800',
  },
  monthBadge: {
    minWidth: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  monthBadgeActive: {
    backgroundColor: colors.primary,
  },
  monthBadgeText: {
    color: colors.heading,
    fontSize: 12,
    fontWeight: '800',
  },
  monthText: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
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
  checkinCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    gap: 6,
  },
  checkinTitle: {
    color: colors.heading,
    fontSize: 17,
    fontWeight: '800',
  },
  checkinMeta: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  checkinTime: {
    color: colors.secondary,
    fontSize: 13,
    fontWeight: '700',
  },
  checkinStatus: {
    color: colors.success,
    fontSize: 13,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
});
