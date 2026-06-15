import { useMemo, useState } from 'react';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RefreshControl, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { STUDENT_CONTRACT_ROUTES } from '../../../../core/navigation/routes';
import { FeedbackBanner } from '../../../../shared/ui/FeedbackBanner';
import { ContractsStackParamList } from '../../../../navigation/student/AppDrawerNavigator';
import { useAuthStore } from '../../../../store/authStore';
import { AppThemeColors } from '../../../../theme/colors';
import { useAppTheme } from '../../../../theme/ThemeModeContext';
import {
  getOpenInstallments,
  getPrimaryBlockingReason,
  resolveStudentContract,
} from '../utils/contractPresentation';

type Props = NativeStackScreenProps<ContractsStackParamList, typeof STUDENT_CONTRACT_ROUTES.LIST>;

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

export function ContractsScreen({ navigation }: Props) {
  const colors = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const studentContract = useAuthStore((state) => state.studentContract);
  const studentInstallments = useAuthStore((state) => state.studentInstallments);
  const studentEligibility = useAuthStore((state) => state.studentEligibility);
  const studentContextError = useAuthStore((state) => state.studentContextError);
  const authContext = useAuthStore((state) => state.authContext);
  const refreshStudentContext = useAuthStore((state) => state.refreshStudentContext);
  const [isRefreshing, setIsRefreshing] = useState(false);

  async function handleRefresh() {
    setIsRefreshing(true);

    try {
      await refreshStudentContext();
    } finally {
      setIsRefreshing(false);
    }
  }

  const contract = useMemo(() => resolveStudentContract(studentContract), [studentContract]);
  const primaryBlockingReason = useMemo(
    () => getPrimaryBlockingReason(studentEligibility),
    [studentEligibility],
  );
  const openInstallments = useMemo(
    () => getOpenInstallments(studentInstallments),
    [studentInstallments],
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.primary} />}
    >
      <View style={styles.heroCard}>
        <Text style={styles.heroEyebrow}>Financeiro FourFit</Text>
        <Text style={styles.heroTitle}>Contrato e mensalidades</Text>
        <Text style={styles.heroText}>
          Esta area agora prioriza o contrato oficial, as mensalidades materializadas e a elegibilidade retornada pelo backend.
        </Text>
      </View>

      {!authContext.hasEstabelecimento ? (
        <FeedbackBanner
          title="Sem unidade ativa"
          message="Defina uma unidade para refletir corretamente contrato, mensalidades e bloqueios do aluno."
          tone="info"
        />
      ) : null}

      {studentEligibility && !studentEligibility.permitido ? (
        <FeedbackBanner
          title={primaryBlockingReason?.titulo || 'Aluno com bloqueio oficial'}
          message={primaryBlockingReason?.mensagem || studentEligibility.mensagem}
          tone="error"
        />
      ) : null}

      {studentContextError ? (
        <FeedbackBanner
          title="Atualizacao parcial do contrato"
          message={studentContextError}
          tone="error"
        />
      ) : null}

      <View style={styles.summaryGrid}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Contrato</Text>
          <Text style={styles.summaryValue}>{contract.status || 'Sem contrato'}</Text>
          <Text style={styles.summaryHint}>{contract.planName || 'Aguardando leitura oficial'}</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Mensalidades abertas</Text>
          <Text style={styles.summaryValue}>{openInstallments.length}</Text>
          <Text style={styles.summaryHint}>
            {studentEligibility?.possuiPendenciaFinanceira
              ? 'Existem pendencias oficiais no backend'
              : 'Sem pendencia financeira oficial'}
          </Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Elegibilidade</Text>
          <Text style={styles.summaryValue}>
            {studentEligibility ? (studentEligibility.permitido ? 'Liberada' : 'Bloqueada') : 'Indisponivel'}
          </Text>
          <Text style={styles.summaryHint}>{studentEligibility?.status || 'Sem status oficial retornado'}</Text>
        </View>
      </View>

      {contract.source === 'none' ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Nenhum contrato disponivel</Text>
          <Text style={styles.emptyText}>
            Assim que o backend resolver o contrato vigente do aluno no contexto ativo, ele aparece aqui com vigencia, cobranca e situacao financeira.
          </Text>
        </View>
      ) : (
        <Pressable
          onPress={() => navigation.navigate(STUDENT_CONTRACT_ROUTES.DETAILS)}
          style={styles.card}
        >
          <View style={styles.headerRow}>
            <Text style={styles.status}>{contract.status || 'Sem status'}</Text>
            <Text style={styles.chevron}>{'>'}</Text>
          </View>
          <Text style={styles.name}>{contract.planName || 'Contrato oficial do aluno'}</Text>
          <View style={styles.periodRow}>
            <Text style={styles.periodLabel}>Vigencia:</Text>
            <Text style={styles.periodValue}>
              {formatDate(contract.startDate)} a {formatDate(contract.endDate)}
            </Text>
          </View>
          <View style={styles.periodRow}>
            <Text style={styles.periodLabel}>Cobranca:</Text>
            <Text style={styles.periodValue}>{contract.billingType || 'Nao informada'}</Text>
          </View>
          <View style={styles.periodRow}>
            <Text style={styles.periodLabel}>Fonte:</Text>
            <Text style={styles.periodValue}>{contract.sourceLabel}</Text>
          </View>
          <View style={styles.footer}>
            <View style={styles.footerTextBlock}>
              <Text style={styles.footerLabel}>Valor oficial do contrato</Text>
              <Text style={styles.footerSubLabel}>
                {openInstallments.length
                  ? `${openInstallments.length} mensalidade(s) com saldo em aberto`
                  : 'Sem saldo aberto nas mensalidades oficiais'}
              </Text>
            </View>
            <Text style={styles.footerValue}>{formatMoney(contract.valuePlan)}</Text>
          </View>
        </Pressable>
      )}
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
      gap: 16,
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
    },
    heroText: {
      color: colors.textMuted,
      fontSize: 14,
      lineHeight: 21,
    },
    summaryGrid: {
      gap: 12,
    },
    summaryCard: {
      backgroundColor: colors.surface,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 18,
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
    },
    summaryHint: {
      color: colors.textMuted,
      fontSize: 13,
      lineHeight: 19,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: 24,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: colors.border,
    },
    emptyCard: {
      backgroundColor: colors.surface,
      borderRadius: 24,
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
    headerRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingTop: 18,
      paddingBottom: 10,
      backgroundColor: colors.surfaceAlt,
    },
    status: {
      color: colors.heading,
      fontSize: 14,
      fontWeight: '800',
    },
    chevron: {
      color: colors.textMuted,
      fontSize: 28,
      lineHeight: 28,
    },
    name: {
      color: colors.heading,
      fontSize: 24,
      fontWeight: '800',
      paddingHorizontal: 20,
      paddingTop: 14,
      paddingBottom: 10,
    },
    periodRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 14,
      paddingHorizontal: 20,
      paddingVertical: 16,
      backgroundColor: colors.surfaceAlt,
    },
    periodLabel: {
      color: colors.textMuted,
      fontSize: 14,
      fontWeight: '600',
    },
    periodValue: {
      flex: 1,
      color: colors.text,
      fontSize: 14,
      textAlign: 'right',
      fontWeight: '700',
    },
    footer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 16,
      paddingHorizontal: 20,
      paddingVertical: 20,
    },
    footerTextBlock: {
      flex: 1,
      gap: 4,
    },
    footerLabel: {
      color: colors.textMuted,
      fontSize: 14,
    },
    footerSubLabel: {
      color: colors.textMuted,
      fontSize: 12,
      lineHeight: 18,
      fontWeight: '600',
    },
    footerValue: {
      color: colors.heading,
      fontSize: 22,
      fontWeight: '800',
    },
  });
