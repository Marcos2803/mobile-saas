import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { type VisitorPlan, type VisitorUnit } from '../types/visitor';
import { visitorService } from '../services/visitorService';
import { env } from '../../../config/env';
import { FeedbackBanner } from '../../../shared/ui/FeedbackBanner';
import { useAuthStore } from '../../../store/authStore';
import { AppThemeColors } from '../../../theme/colors';
import { useAppTheme } from '../../../theme/ThemeModeContext';

function formatMoney(value: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function VisitorPlansScreen() {
  const colors = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const session = useAuthStore((state) => state.session);
  const studentAccount = useAuthStore((state) => state.studentAccount);
  const legacyCurrentPlan = useAuthStore((state) => state.currentPlan);
  const authContext = useAuthStore((state) => state.authContext);
  const refreshStudentContext = useAuthStore((state) => state.refreshStudentContext);
  const legacyCurrentPlanHydrationEnabled = env.legacyCompatibility.mobileCurrentPlanHydrationEnabled;

  const [units, setUnits] = useState<VisitorUnit[]>([]);
  const [plans, setPlans] = useState<VisitorPlan[]>([]);
  const [selectedUnitId, setSelectedUnitId] = useState<number | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUnlockingAccess, setIsUnlockingAccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadPlans = useCallback(async () => {
    setErrorMessage(null);

    try {
      const [unitData, planData] = await Promise.all([visitorService.getUnits(), visitorService.getPlans()]);
      setUnits(unitData);
      setPlans(planData);
      setSelectedUnitId((current) => current ?? unitData[0]?.id ?? null);
      setSelectedPlanId((current) => current ?? planData[0]?.id ?? null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Nao foi possivel carregar os planos.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  useEffect(() => {
    if (studentAccount || legacyCurrentPlan) {
      setIsUnlockingAccess(true);
    }
  }, [legacyCurrentPlan, studentAccount]);

  async function handleRefresh() {
    setIsRefreshing(true);

    try {
      await loadPlans();
    } finally {
      setIsRefreshing(false);
    }
  }

  const selectedPlan = useMemo(
    () => plans.find((item) => item.id === selectedPlanId) ?? null,
    [plans, selectedPlanId],
  );
  const selectedUnit = useMemo(
    () => units.find((item) => item.id === selectedUnitId) ?? null,
    [selectedUnitId, units],
  );

  async function handleAcquirePlan() {
    if (!session?.userId || !session.email || !selectedPlan || !selectedUnitId) {
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      await visitorService.adhereToPlan({
        userId: session.userId,
        email: session.email,
        estabelecimentoId: selectedUnitId,
        planoId: selectedPlan.id,
        valorPlano: selectedPlan.valorBase,
        duracaoMeses: selectedPlan.duracaoMeses,
      });

      await refreshStudentContext();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Nao foi possivel concluir a adesao.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.primary} />}
    >
      <View style={styles.heroCard}>
        <Text style={styles.heroEyebrow}>Unidade e plano</Text>
        <Text style={styles.heroTitle}>Ative o contexto certo antes de entrar na operacao</Text>
        <Text style={styles.heroText}>
          As unidades e os planos agora sao lidos da API real. A contratacao passa a obedecer a mesma logica contextual do web.
        </Text>
      </View>

      {!authContext.hasEstabelecimento ? (
        <FeedbackBanner
          title="Sem unidade ativa"
          message="A unidade selecionada nesta etapa passa a conduzir o contexto ativo da jornada de aluno."
          tone="info"
        />
      ) : null}

      {!legacyCurrentPlanHydrationEnabled ? (
        <FeedbackBanner
          title="Compatibilidade legada desativada"
          message="Este build nao hidrata currentPlan via PlanoAluno. O desbloqueio automatico do visitante depende apenas da promocao oficial do aluno no backend."
          tone="info"
        />
      ) : null}

      {isUnlockingAccess ? (
        <View style={styles.successCard}>
          <Text style={styles.successTitle}>Acesso de aluno liberado</Text>
          <Text style={styles.successText}>
            Seu plano ja foi vinculado. Estamos preparando sua area do aluno com agenda, reservas e check-in.
          </Text>
          <View style={styles.successRow}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.successHint}>Redirecionando automaticamente...</Text>
          </View>
        </View>
      ) : null}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Selecione a unidade</Text>
        {!isLoading && !errorMessage && !units.length ? (
          <View style={styles.stateCard}>
            <Text style={styles.errorTitle}>Nenhuma unidade ativa encontrada</Text>
            <Text style={styles.stateText}>Assim que a academia liberar uma unidade, ela aparece aqui para adesao.</Text>
          </View>
        ) : null}

        <View style={styles.unitGrid}>
          {units.map((unit) => {
            const isActive = unit.id === selectedUnitId;

            return (
              <Pressable
                key={unit.id}
                style={[styles.unitCard, isActive && styles.unitCardActive]}
                onPress={() => setSelectedUnitId(unit.id)}
              >
                <Text style={[styles.unitName, isActive && styles.unitNameActive]}>{unit.nome}</Text>
                <Text style={[styles.unitDescription, isActive && styles.unitDescriptionActive]}>{unit.descricao}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Planos disponiveis</Text>

        {isLoading ? (
          <View style={styles.stateCard}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.stateText}>Carregando planos da API...</Text>
          </View>
        ) : null}

        {!isLoading && errorMessage ? (
          <View style={styles.stateCard}>
            <Text style={styles.errorTitle}>Nao foi possivel carregar os planos</Text>
            <Text style={styles.stateText}>{errorMessage}</Text>
          </View>
        ) : null}

        {!isLoading && !errorMessage && !plans.length ? (
          <View style={styles.stateCard}>
            <Text style={styles.errorTitle}>Nenhum plano ativo encontrado</Text>
            <Text style={styles.stateText}>Assim que a academia publicar os planos, eles aparecem aqui para adesao.</Text>
          </View>
        ) : null}

        {!isLoading && !errorMessage && plans.length ? (
          <View style={styles.planGrid}>
            {plans.map((plan) => {
              const isActive = plan.id === selectedPlanId;

              return (
                <Pressable
                  key={plan.id}
                  style={[styles.planCard, isActive && styles.planCardActive]}
                  onPress={() => setSelectedPlanId(plan.id)}
                >
                  <Text style={[styles.planDuration, isActive && styles.planDurationActive]}>
                    {plan.duracaoMeses} mes{plan.duracaoMeses > 1 ? 'es' : ''}
                  </Text>
                  <Text style={styles.planName}>{plan.nome}</Text>
                  <Text style={styles.planDescription}>{plan.descricao || 'Plano ideal para destravar sua rotina no box.'}</Text>
                  <Text style={styles.planPrice}>{formatMoney(plan.valorBase)}</Text>
                  <Text style={styles.planMeta}>
                    {plan.limiteAulasSemana > 0 ? `${plan.limiteAulasSemana} aulas/semana` : 'Sem limite semanal'}
                  </Text>
                  <Text style={styles.planMeta}>{plan.acessoLivre ? 'Check-in livre habilitado' : 'Acesso por reservas'}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>

      {selectedPlan ? (
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Resumo da adesao</Text>
          <Text style={styles.summaryText}>Unidade: {selectedUnit?.nome ?? '--'}</Text>
          <Text style={styles.summaryText}>Plano: {selectedPlan.nome}</Text>
          <Text style={styles.summaryText}>Valor: {formatMoney(selectedPlan.valorBase)}</Text>
          <Text style={styles.summaryText}>
            Beneficio principal: {selectedPlan.acessoLivre ? 'entrada livre para check-in' : 'reserva controlada por agenda'}
          </Text>

          <Pressable
            onPress={handleAcquirePlan}
            disabled={isSubmitting || !selectedUnitId || isUnlockingAccess}
            style={[styles.primaryButton, (isSubmitting || !selectedUnitId || isUnlockingAccess) && styles.primaryButtonDisabled]}
          >
            <Text style={styles.primaryButtonText}>
              {isSubmitting ? 'Processando...' : isUnlockingAccess ? 'Acesso liberado' : 'Adquirir plano'}
            </Text>
          </Pressable>
        </View>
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
    padding: 24,
    gap: 20,
  },
  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 24,
    gap: 10,
  },
  heroEyebrow: {
    color: colors.secondary,
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.1,
  },
  heroTitle: {
    color: colors.heading,
    fontSize: 26,
    fontWeight: '800',
    lineHeight: 32,
  },
  heroText: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 22,
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    color: colors.heading,
    fontSize: 18,
    fontWeight: '800',
  },
  unitGrid: {
    gap: 12,
  },
  unitCard: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 4,
  },
  unitCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceSoft,
  },
  unitName: {
    color: colors.heading,
    fontSize: 16,
    fontWeight: '800',
  },
  unitNameActive: {
    color: colors.primary,
  },
  unitDescription: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  unitDescriptionActive: {
    color: colors.text,
  },
  stateCard: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    gap: 10,
    alignItems: 'flex-start',
  },
  stateText: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  errorTitle: {
    color: colors.heading,
    fontSize: 17,
    fontWeight: '800',
  },
  planGrid: {
    gap: 14,
  },
  planCard: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    gap: 8,
  },
  planCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceSoft,
  },
  planDuration: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(34, 211, 238, 0.12)',
    color: colors.secondary,
    fontSize: 12,
    fontWeight: '800',
  },
  planDurationActive: {
    backgroundColor: 'rgba(37, 99, 235, 0.12)',
    color: colors.primary,
  },
  planName: {
    color: colors.heading,
    fontSize: 20,
    fontWeight: '800',
  },
  planDescription: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  planPrice: {
    color: colors.heading,
    fontSize: 28,
    fontWeight: '900',
    marginTop: 4,
  },
  planMeta: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    gap: 10,
  },
  successCard: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.primary,
    padding: 18,
    gap: 10,
  },
  successTitle: {
    color: colors.heading,
    fontSize: 18,
    fontWeight: '800',
  },
  successText: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 21,
  },
  successRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  successHint: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '800',
  },
  summaryTitle: {
    color: colors.heading,
    fontSize: 20,
    fontWeight: '800',
  },
  summaryText: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  primaryButton: {
    marginTop: 6,
    backgroundColor: colors.primary,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonDisabled: {
    opacity: 0.65,
  },
  primaryButtonText: {
    color: colors.background,
    fontSize: 16,
    fontWeight: '900',
  },
});
