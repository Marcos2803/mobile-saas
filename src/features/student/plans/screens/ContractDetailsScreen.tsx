import { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { FeedbackBanner } from '../../../../shared/ui/FeedbackBanner';
import { useAuthStore } from '../../../../store/authStore';
import { AppThemeColors } from '../../../../theme/colors';
import { useAppTheme } from '../../../../theme/ThemeModeContext';
import {
  getBlockingInstallment,
  getOpenInstallments,
  getPrimaryBlockingReason,
  resolveStudentContract,
} from '../utils/contractPresentation';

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

function formatWeekRange(start?: string | null, end?: string | null) {
  if (!start && !end) {
    return '--';
  }

  return `${formatDate(start)} a ${formatDate(end)}`;
}

export function ContractDetailsScreen() {
  const colors = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const studentContract = useAuthStore((state) => state.studentContract);
  const studentInstallments = useAuthStore((state) => state.studentInstallments);
  const studentEligibility = useAuthStore((state) => state.studentEligibility);
  const studentContextError = useAuthStore((state) => state.studentContextError);
  const studentAccount = useAuthStore((state) => state.studentAccount);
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
  const blockingInstallment = useMemo(
    () => getBlockingInstallment(studentInstallments, studentEligibility),
    [studentEligibility, studentInstallments],
  );

  if (contract.source === 'none' && !studentEligibility) {
    return (
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.primary} />}
      >
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Nenhum contrato disponivel</Text>
          <Text style={styles.emptyText}>
            Assim que o backend resolver um contrato oficial para esta sessao, os detalhes aparecem aqui.
          </Text>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.primary} />}
    >
      <View style={styles.hero}>
        <View
          style={[
            styles.activeBadge,
            studentEligibility && !studentEligibility.permitido ? styles.activeBadgeDanger : null,
          ]}
        >
          <Text style={styles.activeBadgeText}>{contract.status || studentEligibility?.status || 'SEM STATUS'}</Text>
        </View>
        <Text style={styles.contractName}>{contract.planName || studentEligibility?.planoNome || 'Contrato do aluno'}</Text>
        <Text style={styles.period}>
          {formatDate(contract.startDate || studentEligibility?.dataInicioVigencia)} -{' '}
          {formatDate(contract.endDate || studentEligibility?.dataFimVigencia)}
        </Text>
        <View style={styles.valueBox}>
          <Text style={styles.valueText}>{formatMoney(contract.valuePlan)}</Text>
        </View>
        <Text style={styles.summary}>Fonte oficial: {contract.sourceLabel}</Text>
      </View>

      {studentEligibility && !studentEligibility.permitido ? (
        <FeedbackBanner
          title={primaryBlockingReason?.titulo || 'Bloqueio oficial do aluno'}
          message={primaryBlockingReason?.mensagem || studentEligibility.mensagem}
          tone="error"
        />
      ) : studentEligibility ? (
        <FeedbackBanner
          title="Elegibilidade oficial"
          message={studentEligibility.mensagem}
          tone="success"
        />
      ) : null}

      {studentEligibility?.possuiPendenciaFinanceira ? (
        <FeedbackBanner
          title="Pendencia financeira oficial"
          message={
            blockingInstallment
              ? `A mensalidade ${blockingInstallment.sequenciaCompetencia} esta vinculada ao bloqueio atual com vencimento em ${formatDate(blockingInstallment.dataVencimento)}.`
              : 'O backend sinalizou pendencia financeira para esta sessao.'
          }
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

      <View style={styles.infoCard}>
        <Text style={styles.sectionTitle}>Detalhes do contrato</Text>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Status contratual</Text>
          <Text style={styles.infoValue}>{contract.status || studentEligibility?.statusContrato || '--'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Tipo de cobranca</Text>
          <Text style={styles.infoValue}>{contract.billingType || '--'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Limite semanal</Text>
          <Text style={styles.infoValue}>
            {contract.accessFree ? 'Acesso livre' : `${contract.weeklyLimit} aula(s)`}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Unidade</Text>
          <Text style={styles.infoValue}>
            {studentAccount?.estabelecimentoNomeFantasia || authContext.primaryEstabelecimentoId || '--'}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Empresa</Text>
          <Text style={styles.infoValue}>
            {studentAccount?.clienteSistemaNomeFantasia || authContext.primaryEmpresaId || '--'}
          </Text>
        </View>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.sectionTitle}>Minha elegibilidade</Text>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Status</Text>
          <Text style={styles.infoValue}>{studentEligibility?.status || '--'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Codigo oficial</Text>
          <Text style={styles.infoValue}>{studentEligibility?.codigo || '--'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Pendencia financeira</Text>
          <Text style={styles.infoValue}>
            {studentEligibility?.possuiPendenciaFinanceira ? 'Existe pendencia' : 'Sem pendencia oficial'}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Uso semanal</Text>
          <Text style={styles.infoValue}>
            {studentEligibility?.usosSemanaAtual ?? 0} / {studentEligibility?.acessoLivre ? 'Livre' : studentEligibility?.limiteAulasSemana ?? 0}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Semana de referencia</Text>
          <Text style={styles.infoValue}>
            {formatWeekRange(studentEligibility?.inicioSemanaReferencia, studentEligibility?.fimSemanaReferencia)}
          </Text>
        </View>
        <Text style={styles.helperText}>{studentEligibility?.mensagem || 'Sem mensagem oficial retornada no momento.'}</Text>
      </View>

      {studentEligibility?.motivosBloqueio.length ? (
        <View style={styles.infoCard}>
          <Text style={styles.sectionTitle}>Motivos de bloqueio</Text>
          <View style={styles.reasonList}>
            {studentEligibility.motivosBloqueio.map((reason) => (
              <View key={`${reason.codigo}-${reason.motivo}`} style={styles.reasonItem}>
                <View style={styles.reasonTop}>
                  <Text style={styles.reasonTitle}>{reason.titulo}</Text>
                  <Text style={styles.reasonMeta}>{reason.severidade}</Text>
                </View>
                <Text style={styles.reasonCode}>{reason.codigo}</Text>
                <Text style={styles.reasonMessage}>{reason.mensagem}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.infoCard}>
        <Text style={styles.sectionTitle}>Minhas mensalidades</Text>
        {!studentInstallments.length ? (
          <Text style={styles.helperText}>
            Nenhuma mensalidade materializada foi retornada pelo backend para o contexto atual.
          </Text>
        ) : (
          <View style={styles.installmentList}>
            {studentInstallments.map((item) => (
              <View key={item.mensalidadeContratoId} style={styles.installmentItem}>
                <View style={styles.installmentTop}>
                  <View style={styles.installmentTextBlock}>
                    <Text style={styles.installmentTitle}>Competencia {item.sequenciaCompetencia}</Text>
                    <Text style={styles.installmentMeta}>
                      {formatDate(item.competencia)} | vencimento {formatDate(item.dataVencimento)}
                    </Text>
                  </View>
                  <View style={styles.installmentBadge}>
                    <Text style={styles.installmentBadgeText}>{item.statusMensalidade}</Text>
                  </View>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Valor original</Text>
                  <Text style={styles.infoValue}>{formatMoney(item.valorOriginal)}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Recebido</Text>
                  <Text style={styles.infoValue}>{formatMoney(item.valorRecebido)}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Em aberto</Text>
                  <Text style={styles.infoValue}>{formatMoney(item.valorAberto)}</Text>
                </View>
                {item.pagamentos.length ? (
                  <Text style={styles.helperText}>
                    Ultimo pagamento: {item.pagamentos[0].metodoPagamento} em {formatDate(item.pagamentos[0].dataPagamento)}.
                  </Text>
                ) : null}
              </View>
            ))}
          </View>
        )}
      </View>

      {blockingInstallment ? (
        <View style={styles.paymentCard}>
          <View style={styles.paidBadge}>
            <Text style={styles.paidBadgeText}>MENSALIDADE BLOQUEANTE</Text>
          </View>
          <Text style={styles.paymentValue}>{formatMoney(blockingInstallment.valorAberto)}</Text>
          <Text style={styles.paymentDate}>
            Competencia {blockingInstallment.sequenciaCompetencia} com vencimento em {formatDate(blockingInstallment.dataVencimento)}
          </Text>
        </View>
      ) : null}

      {openInstallments.length && !studentEligibility?.possuiPendenciaFinanceira ? (
        <View style={styles.paymentCard}>
          <View style={styles.paidBadge}>
            <Text style={styles.paidBadgeText}>RESUMO FINANCEIRO</Text>
          </View>
          <Text style={styles.paymentValue}>{formatMoney(openInstallments[0].valorAberto)}</Text>
          <Text style={styles.paymentDate}>
            Existem {openInstallments.length} mensalidade(s) com saldo em aberto na leitura oficial do aluno.
          </Text>
        </View>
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
    emptyCard: {
      backgroundColor: colors.surface,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 24,
      gap: 8,
    },
    emptyTitle: {
      color: colors.heading,
      fontSize: 22,
      fontWeight: '800',
    },
    emptyText: {
      color: colors.textMuted,
      fontSize: 14,
      lineHeight: 22,
    },
    hero: {
      backgroundColor: colors.surface,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 24,
      alignItems: 'center',
      gap: 14,
    },
    activeBadge: {
      backgroundColor: colors.success,
      borderRadius: 999,
      paddingHorizontal: 16,
      paddingVertical: 7,
    },
    activeBadgeDanger: {
      backgroundColor: colors.danger,
    },
    activeBadgeText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '800',
    },
    contractName: {
      color: colors.heading,
      fontSize: 32,
      fontWeight: '800',
      textAlign: 'center',
    },
    period: {
      color: colors.textMuted,
      fontSize: 15,
      fontWeight: '600',
      textAlign: 'center',
    },
    valueBox: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 16,
      paddingHorizontal: 28,
      paddingVertical: 16,
      backgroundColor: colors.surfaceAlt,
    },
    valueText: {
      color: colors.heading,
      fontSize: 28,
      fontWeight: '800',
    },
    summary: {
      color: colors.secondary,
      fontSize: 15,
      fontWeight: '700',
      textAlign: 'center',
    },
    infoCard: {
      backgroundColor: colors.surface,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 20,
      gap: 14,
    },
    sectionTitle: {
      color: colors.heading,
      fontSize: 20,
      fontWeight: '800',
    },
    infoRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 12,
    },
    infoLabel: {
      color: colors.textMuted,
      fontSize: 14,
      fontWeight: '600',
      flex: 1,
    },
    infoValue: {
      flex: 1,
      color: colors.text,
      fontSize: 14,
      fontWeight: '700',
      textAlign: 'right',
    },
    helperText: {
      color: colors.textMuted,
      fontSize: 13,
      lineHeight: 19,
    },
    reasonList: {
      gap: 12,
    },
    reasonItem: {
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceAlt,
      padding: 14,
      gap: 6,
    },
    reasonTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 10,
    },
    reasonTitle: {
      color: colors.heading,
      fontSize: 15,
      fontWeight: '800',
      flex: 1,
    },
    reasonMeta: {
      color: colors.textMuted,
      fontSize: 12,
      fontWeight: '700',
      textTransform: 'uppercase',
    },
    reasonCode: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: '800',
    },
    reasonMessage: {
      color: colors.text,
      fontSize: 13,
      lineHeight: 19,
    },
    installmentList: {
      gap: 12,
    },
    installmentItem: {
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceAlt,
      padding: 14,
      gap: 10,
    },
    installmentTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: 10,
    },
    installmentTextBlock: {
      flex: 1,
      gap: 4,
    },
    installmentTitle: {
      color: colors.heading,
      fontSize: 15,
      fontWeight: '800',
    },
    installmentMeta: {
      color: colors.textMuted,
      fontSize: 12,
      lineHeight: 18,
      fontWeight: '600',
    },
    installmentBadge: {
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 6,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    installmentBadgeText: {
      color: colors.heading,
      fontSize: 11,
      fontWeight: '800',
      textTransform: 'uppercase',
    },
    paymentCard: {
      backgroundColor: colors.surface,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 24,
      alignItems: 'center',
      gap: 12,
    },
    paidBadge: {
      backgroundColor: colors.surfaceAlt,
      borderRadius: 999,
      paddingHorizontal: 16,
      paddingVertical: 7,
    },
    paidBadgeText: {
      color: colors.heading,
      fontSize: 13,
      fontWeight: '800',
    },
    paymentValue: {
      color: colors.heading,
      fontSize: 30,
      fontWeight: '800',
      textAlign: 'center',
    },
    paymentDate: {
      color: colors.textMuted,
      fontSize: 15,
      textAlign: 'center',
      lineHeight: 22,
    },
  });
