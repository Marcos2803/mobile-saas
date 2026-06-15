import { DrawerScreenProps } from '@react-navigation/drawer';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { VISITOR_ROUTES } from '../../../core/navigation/routes';
import { VisitorDrawerParamList } from '../../../navigation/visitor/VisitorDrawerNavigator';
import { AppSurfaceCard } from '../../../shared/ui/AppSurfaceCard';
import { FeedbackBanner } from '../../../shared/ui/FeedbackBanner';
import { useAuthStore } from '../../../store/authStore';
import { AppThemeColors } from '../../../theme/colors';
import { useAppTheme } from '../../../theme/ThemeModeContext';

type Props = DrawerScreenProps<VisitorDrawerParamList, typeof VISITOR_ROUTES.HOME>;

export function VisitorHomeScreen({ navigation }: Props) {
  const colors = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const session = useAuthStore((state) => state.session);
  const authContext = useAuthStore((state) => state.authContext);

  const contextItems = [
    {
      label: 'Papel ativo',
      value: session?.activeProfile || 'VISITANTE',
    },
    {
      label: 'Empresa ativa',
      value: authContext.primaryEmpresaId || 'Sem empresa ativa',
    },
    {
      label: 'Unidade ativa',
      value: authContext.primaryEstabelecimentoId || 'Sem unidade selecionada',
    },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <AppSurfaceCard style={styles.heroCard}>
        <View style={styles.heroTop}>
          <View style={styles.heroBadge}>
            <Text style={styles.heroBadgeText}>VISITANTE</Text>
          </View>
          <Text style={styles.heroHint}>FOURFIT</Text>
        </View>
        <Text style={styles.heroEyebrow}>Entrada na plataforma</Text>
        <Text style={styles.heroTitle}>Primeiro defina unidade, depois plano</Text>
        <Text style={styles.heroText}>
          {session?.email
            ? `Conta autenticada como ${session.email}. A mesma logica de contexto do web comeca aqui: escolha a unidade certa, ative o plano e o restante do produto e liberado.`
            : 'Escolha a unidade certa, ative o plano e o restante do produto e liberado.'}
        </Text>
      </AppSurfaceCard>

      <View style={styles.contextGrid}>
        {contextItems.map((item) => (
          <AppSurfaceCard key={item.label} style={styles.contextCard} tone="alt">
            <Text style={styles.contextLabel}>{item.label}</Text>
            <Text style={styles.contextValue}>{item.value}</Text>
          </AppSurfaceCard>
        ))}
      </View>

      {!authContext.hasEstabelecimento ? (
        <FeedbackBanner
          title="Sem unidade ativa"
          message="Enquanto nenhuma unidade estiver ativa, o mobile prioriza descoberta e contratacao. Agenda, check-in e historico ficam para a jornada de aluno."
          tone="info"
        />
      ) : null}

      <AppSurfaceCard style={styles.stepCard} tone="alt">
        <Text style={styles.stepIndex}>01</Text>
        <View style={styles.stepContent}>
          <Text style={styles.stepTitle}>Escolha a unidade operacional</Text>
          <Text style={styles.stepText}>O contexto ativo precisa apontar para a empresa e unidade corretas antes da contratacao.</Text>
        </View>
      </AppSurfaceCard>

      <AppSurfaceCard style={styles.stepCard} tone="alt">
        <Text style={styles.stepIndex}>02</Text>
        <View style={styles.stepContent}>
          <Text style={styles.stepTitle}>Ative um plano</Text>
          <Text style={styles.stepText}>O plano e o ponto de virada para liberar agenda, check-in, historico, perfil e demais fluxos operacionais.</Text>
        </View>
      </AppSurfaceCard>

      <AppSurfaceCard style={styles.stepCard} tone="alt">
        <Text style={styles.stepIndex}>03</Text>
        <View style={styles.stepContent}>
          <Text style={styles.stepTitle}>Migracao automatica para a area correta</Text>
          <Text style={styles.stepText}>Assim que o contexto mudar para aluno, a navegacao passa a priorizar operacao em vez de descoberta.</Text>
        </View>
      </AppSurfaceCard>

      <Pressable style={styles.primaryButton} onPress={() => navigation.navigate(VISITOR_ROUTES.PLANS)}>
        <Text style={styles.primaryButtonText}>Escolher unidade e plano</Text>
      </Pressable>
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
      gap: 10,
      paddingVertical: 22,
    },
    heroTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    heroBadge: {
      backgroundColor: 'rgba(37, 99, 235, 0.12)',
      borderRadius: 999,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderWidth: 1,
      borderColor: 'rgba(37, 99, 235, 0.18)',
    },
    heroBadgeText: {
      color: colors.primary,
      fontSize: 11,
      fontWeight: '900',
      letterSpacing: 0.8,
    },
    heroHint: {
      color: colors.secondary,
      fontSize: 12,
      fontWeight: '800',
      letterSpacing: 0.8,
    },
    heroEyebrow: {
      color: colors.secondary,
      fontSize: 12,
      fontWeight: '800',
      textTransform: 'uppercase',
      letterSpacing: 0.8,
    },
    heroTitle: {
      color: colors.heading,
      fontSize: 28,
      fontWeight: '800',
      lineHeight: 34,
    },
    heroText: {
      color: colors.textMuted,
      fontSize: 15,
      lineHeight: 23,
    },
    contextGrid: {
      gap: 12,
    },
    contextCard: {
      gap: 6,
    },
    contextLabel: {
      color: colors.secondary,
      fontSize: 11,
      fontWeight: '800',
      textTransform: 'uppercase',
      letterSpacing: 0.8,
    },
    contextValue: {
      color: colors.heading,
      fontSize: 16,
      fontWeight: '700',
      lineHeight: 24,
    },
    stepCard: {
      flexDirection: 'row',
      gap: 14,
      alignItems: 'flex-start',
    },
    stepIndex: {
      color: colors.primary,
      fontSize: 24,
      fontWeight: '900',
      minWidth: 34,
    },
    stepContent: {
      flex: 1,
      gap: 6,
    },
    stepTitle: {
      color: colors.heading,
      fontSize: 18,
      fontWeight: '800',
    },
    stepText: {
      color: colors.textMuted,
      fontSize: 14,
      lineHeight: 21,
    },
    primaryButton: {
      marginTop: 4,
      backgroundColor: colors.primary,
      borderRadius: 16,
      paddingVertical: 16,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primaryButtonText: {
      color: colors.white,
      fontSize: 15,
      fontWeight: '900',
    },
  });
