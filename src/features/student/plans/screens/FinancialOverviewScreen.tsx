import { useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { STUDENT_CONTRACT_ROUTES, STUDENT_ROUTES } from '../../../../core/navigation/routes';
import { AppButton } from '../../../../shared/ui/AppButton';
import { AppCard } from '../../../../shared/ui/AppCard';
import { AppEmptyState } from '../../../../shared/ui/AppEmptyState';
import { AppScreen } from '../../../../shared/ui/AppScreen';
import { AppText } from '../../../../shared/ui/AppText';
import { FeedbackBanner } from '../../../../shared/ui/FeedbackBanner';
import { ThemeToggleButton } from '../../../../shared/ui/ThemeToggleButton';
import { useAuthStore } from '../../../../store/authStore';
import { useTheme } from '../../../../theme/ThemeModeContext';
import type { FinancialStackParamList } from '../../../../navigation/student/studentStackTypes';
import { getOpenInstallments, getPrimaryBlockingReason, resolveStudentContract } from '../utils/contractPresentation';

function formatMoney(value?: number | null) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value ?? 0);
}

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

export function FinancialOverviewScreen() {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<FinancialStackParamList>>();
  const studentContract = useAuthStore((state) => state.studentContract);
  const studentInstallments = useAuthStore((state) => state.studentInstallments);
  const studentEligibility = useAuthStore((state) => state.studentEligibility);
  const authContext = useAuthStore((state) => state.authContext);
  const refreshStudentContext = useAuthStore((state) => state.refreshStudentContext);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const contract = resolveStudentContract(studentContract);
  const openInstallments = getOpenInstallments(studentInstallments);
  const primaryBlockingReason = getPrimaryBlockingReason(studentEligibility);

  async function handleRefresh() {
    setIsRefreshing(true);

    try {
      await refreshStudentContext();
    } finally {
      setIsRefreshing(false);
    }
  }

  return (
    <AppScreen
      activeRoute={STUDENT_ROUTES.FINANCIAL}
      showBottomNavigation
      header={{
        title: 'Financeiro',
        subtitle: authContext.primaryEstabelecimentoId || 'Unidade ativa',
        leftAction: 'menu',
        rightAction: <ThemeToggleButton />,
      }}
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={theme.colors.primary} />}
    >
      <AppCard>
        <AppText variant="caption" tone="primary" weight="bold">
          FourFit financeiro
        </AppText>
        <AppText variant="h2">Contrato e mensalidades</AppText>
        <AppText variant="body" tone="secondary">
          Veja a situacao contratual do aluno, pendencias oficiais e os proximos detalhes financeiros.
        </AppText>
      </AppCard>

      {studentEligibility && !studentEligibility.permitido ? (
        <FeedbackBanner
          title={primaryBlockingReason?.titulo || 'Bloqueio financeiro'}
          message={primaryBlockingReason?.mensagem || studentEligibility.mensagem}
          tone="error"
        />
      ) : null}

      <View style={styles.summaryGrid}>
        <AppCard tone="soft" padding={16}>
          <AppText variant="caption" tone="secondary" weight="bold">
            Contrato
          </AppText>
          <AppText variant="h3">{contract.planName || 'Sem contrato'}</AppText>
          <AppText variant="caption" tone="secondary">
            {contract.status || 'Sem status oficial'}
          </AppText>
        </AppCard>

        <AppCard tone="soft" padding={16}>
          <AppText variant="caption" tone="secondary" weight="bold">
            Mensalidades abertas
          </AppText>
          <AppText variant="h3">{openInstallments.length}</AppText>
          <AppText variant="caption" tone="secondary">
            {studentEligibility?.possuiPendenciaFinanceira ? 'Existem pendencias oficiais' : 'Sem pendencias'}
          </AppText>
        </AppCard>
      </View>

      {contract.source === 'none' ? (
        <AppEmptyState
          icon="file-document-outline"
          title="Contrato ainda indisponivel"
          description="Assim que o backend confirmar o contrato do aluno, os detalhes aparecem nesta area."
        />
      ) : (
        <AppCard>
          <AppText variant="h3">Resumo do contrato</AppText>
          <View style={styles.infoList}>
            <View style={styles.infoRow}>
              <AppText variant="caption" tone="secondary">
                Vigencia
              </AppText>
              <AppText variant="caption">{formatDate(contract.startDate)} a {formatDate(contract.endDate)}</AppText>
            </View>
            <View style={styles.infoRow}>
              <AppText variant="caption" tone="secondary">
                Cobranca
              </AppText>
              <AppText variant="caption">{contract.billingType || 'Nao informada'}</AppText>
            </View>
            <View style={styles.infoRow}>
              <AppText variant="caption" tone="secondary">
                Valor
              </AppText>
              <AppText variant="caption">{formatMoney(contract.valuePlan)}</AppText>
            </View>
          </View>
          <AppButton label="Abrir contrato" onPress={() => navigation.navigate(STUDENT_CONTRACT_ROUTES.DETAILS)} />
        </AppCard>
      )}

      <AppCard>
        <AppText variant="h3">Mensalidades</AppText>
        {!studentInstallments.length ? (
          <AppText variant="body" tone="secondary">
            Nenhuma mensalidade foi retornada para o contexto atual.
          </AppText>
        ) : (
          <View style={styles.installmentList}>
            {studentInstallments.slice(0, 3).map((item) => (
              <View key={item.mensalidadeContratoId} style={styles.installmentItem}>
                <AppText variant="body" weight="semibold">
                  Competencia {item.sequenciaCompetencia}
                </AppText>
                <AppText variant="caption" tone="secondary">
                  Vencimento {formatDate(item.dataVencimento)}
                </AppText>
                <AppText variant="caption">{formatMoney(item.valorAberto)} em aberto</AppText>
              </View>
            ))}
          </View>
        )}
      </AppCard>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  summaryGrid: {
    gap: 12,
  },
  infoList: {
    gap: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  installmentList: {
    gap: 12,
  },
  installmentItem: {
    gap: 4,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(148, 163, 184, 0.25)',
  },
});
