import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { resolveAuthArea } from '../../../../core/auth/resolveAuthArea';
import { AppSurfaceCard } from '../../../../shared/ui/AppSurfaceCard';
import { FeedbackBanner } from '../../../../shared/ui/FeedbackBanner';
import { useAuthStore } from '../../../../store/authStore';
import { AppThemeColors } from '../../../../theme/colors';
import { useAppTheme } from '../../../../theme/ThemeModeContext';
import { resolveStudentContract } from '../../plans/utils/contractPresentation';
import { contextService } from '../services/contextService';
import { profileService } from '../services/profileService';
import type { StudentContextOption } from '../types/context';
import type { StudentProfile, StudentProfilePayload } from '../types/profile';

type FormState = {
  primeiroNome: string;
  ultimoNome: string;
  email: string;
  endereco: string;
  numero: string;
  bairro: string;
  cidade: string;
  estado: string;
};

function buildEmptyForm(): FormState {
  return {
    primeiroNome: '',
    ultimoNome: '',
    email: '',
    endereco: '',
    numero: '',
    bairro: '',
    cidade: '',
    estado: '',
  };
}

function splitName(fullName?: string) {
  const parts = (fullName ?? '').trim().split(/\s+/).filter(Boolean);

  return {
    primeiroNome: parts[0] ?? '',
    ultimoNome: parts.slice(1).join(' '),
  };
}

function buildForm(profile: StudentProfile | null, fallbackName: string, fallbackEmail: string): FormState {
  if (profile) {
    return {
      primeiroNome: profile.primeiroNome ?? '',
      ultimoNome: profile.ultimoNome ?? '',
      email: profile.email ?? fallbackEmail,
      endereco: profile.endereco ?? '',
      numero: profile.numero ? String(profile.numero) : '',
      bairro: profile.bairro ?? '',
      cidade: profile.cidade ?? '',
      estado: profile.estado ?? '',
    };
  }

  const { primeiroNome, ultimoNome } = splitName(fallbackName);

  return {
    primeiroNome,
    ultimoNome,
    email: fallbackEmail,
    endereco: '',
    numero: '',
    bairro: '',
    cidade: '',
    estado: '',
  };
}

export function StudentProfileScreen() {
  const colors = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const session = useAuthStore((state) => state.session);
  const studentAccount = useAuthStore((state) => state.studentAccount);
  const studentContract = useAuthStore((state) => state.studentContract);
  const studentEligibility = useAuthStore((state) => state.studentEligibility);
  const refreshStudentContext = useAuthStore((state) => state.refreshStudentContext);
  const switchActiveContext = useAuthStore((state) => state.switchActiveContext);
  const authContext = useAuthStore((state) => state.authContext);
  const { persona } = resolveAuthArea({
    roles: session?.roles ?? [],
    activeProfile: session?.activeProfile,
    hasStudentAccount: Boolean(studentAccount),
    hasEmpresa: authContext.hasEmpresa,
    hasEstabelecimento: authContext.hasEstabelecimento,
  });

  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [form, setForm] = useState<FormState>(() => buildEmptyForm());
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingContexts, setIsLoadingContexts] = useState(true);
  const [isSwitchingContextId, setIsSwitchingContextId] = useState<number | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [contextErrorMessage, setContextErrorMessage] = useState<string | null>(null);
  const [availableContexts, setAvailableContexts] = useState<StudentContextOption[]>([]);

  const fallbackName = studentAccount?.nomeCliente || session?.email || '';
  const fallbackEmail = session?.email || studentAccount?.email || '';
  const contract = useMemo(() => resolveStudentContract(studentContract), [studentContract]);

  const loadProfile = useCallback(async () => {
    if (!fallbackEmail) {
      setProfile(null);
      setForm(buildEmptyForm());
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const data = await profileService.getProfileByEmail(fallbackEmail);
      setProfile(data);
      setForm(buildForm(data, fallbackName, fallbackEmail));
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Nao foi possivel carregar o perfil.');
    } finally {
      setIsLoading(false);
    }
  }, [fallbackEmail, fallbackName]);

  const loadAvailableContexts = useCallback(async () => {
    if (!session) {
      setAvailableContexts([]);
      setContextErrorMessage(null);
      setIsLoadingContexts(false);
      return;
    }

    setIsLoadingContexts(true);
    setContextErrorMessage(null);

    try {
      const data = await contextService.getAvailableContexts({
        session,
        currentCompanyLabel: studentAccount?.clienteSistemaNomeFantasia,
        currentUnitLabel: studentAccount?.estabelecimentoNomeFantasia,
      });
      setAvailableContexts(data);
    } catch (error) {
      setAvailableContexts([]);
      setContextErrorMessage(
        error instanceof Error ? error.message : 'Nao foi possivel carregar os contextos disponiveis.',
      );
    } finally {
      setIsLoadingContexts(false);
    }
  }, [session, studentAccount?.clienteSistemaNomeFantasia, studentAccount?.estabelecimentoNomeFantasia]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    loadAvailableContexts();
  }, [loadAvailableContexts]);

  async function handleRefresh() {
    setIsRefreshing(true);
    setContextErrorMessage(null);

    try {
      const result = await refreshStudentContext();
      await Promise.all([loadProfile(), loadAvailableContexts()]);

      if (result.status === 'degraded' || result.status === 'error') {
        setContextErrorMessage(result.message ?? 'Nao foi possivel atualizar completamente o contexto do aluno.');
      }
    } finally {
      setIsRefreshing(false);
    }
  }

  function updateField<K extends keyof FormState>(field: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  const profileItems = useMemo(
    () => [
      { label: 'Aluno', value: `${form.primeiroNome} ${form.ultimoNome}`.trim() || fallbackName || 'Nao identificado' },
      { label: 'Contrato oficial', value: contract.planName || studentEligibility?.planoNome || 'Sem contrato oficial' },
      {
        label: 'Status contratual',
        value: contract.status || studentEligibility?.statusContrato || studentEligibility?.status || 'Aguardando leitura oficial',
      },
      {
        label: 'Empresa ativa',
        value: studentAccount?.clienteSistemaNomeFantasia || authContext.primaryEmpresaId || 'Nao vinculada',
      },
      { label: 'Unidade', value: studentAccount?.estabelecimentoNomeFantasia || authContext.primaryEstabelecimentoId || 'Nao vinculada' },
      { label: 'Contato', value: studentAccount?.contato || '--' },
      { label: 'E-mail', value: form.email || fallbackEmail || '--' },
    ],
    [
      authContext.primaryEmpresaId,
      authContext.primaryEstabelecimentoId,
      contract.planName,
      contract.status,
      fallbackEmail,
      fallbackName,
      form.email,
      form.primeiroNome,
      form.ultimoNome,
      studentAccount?.clienteSistemaNomeFantasia,
      studentAccount?.contato,
      studentAccount?.estabelecimentoNomeFantasia,
      studentEligibility?.planoNome,
      studentEligibility?.status,
      studentEligibility?.statusContrato,
    ],
  );

  const activeContextLabel =
    studentAccount?.estabelecimentoNomeFantasia || authContext.primaryEstabelecimentoId || 'Sem unidade ativa';

  async function handleSaveProfile() {
    if (!session?.userId) {
      setErrorMessage('Sessao do usuario nao encontrada.');
      return;
    }

    if (
      !form.primeiroNome.trim() ||
      !form.email.trim() ||
      !form.endereco.trim() ||
      !form.numero.trim() ||
      !form.bairro.trim() ||
      !form.cidade.trim() ||
      !form.estado.trim()
    ) {
      setErrorMessage('Preencha os campos obrigatorios do perfil antes de salvar.');
      return;
    }

    setIsSaving(true);
    setFeedbackMessage(null);
    setErrorMessage(null);

    const payload: StudentProfilePayload = {
      id: profile?.id ?? 0,
      userId: session.userId,
      primeiroNome: form.primeiroNome.trim(),
      ultimoNome: form.ultimoNome.trim(),
      email: form.email.trim(),
      roleId: profile?.roleId || '',
      enderecoId: profile?.enderecoId || 0,
      generoId: profile?.generoId || 0,
      endereco: form.endereco.trim(),
      numero: Number(form.numero) || 0,
      bairro: form.bairro.trim(),
      cidade: form.cidade.trim(),
      estado: form.estado.trim(),
    };

    try {
      const response = profile
        ? await profileService.updateProfile(payload)
        : await profileService.createProfile(payload);

      setFeedbackMessage((response as { message?: string } | undefined)?.message ?? 'Perfil salvo com sucesso.');
      setIsEditing(false);
      await loadProfile();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Nao foi possivel salvar o perfil.');
    } finally {
      setIsSaving(false);
    }
  }

  function handleCancelEdit() {
    setIsEditing(false);
    setFeedbackMessage(null);
    setErrorMessage(null);
    setForm(buildForm(profile, fallbackName, fallbackEmail));
  }

  async function handleSwitchContext(contextOption: StudentContextOption) {
    if (contextOption.isActive) {
      return;
    }

    setIsSwitchingContextId(contextOption.estabelecimentoId);
    setContextErrorMessage(null);

    try {
      await switchActiveContext(contextOption.estabelecimentoId);
    } catch (error) {
      setContextErrorMessage(
        error instanceof Error ? error.message : 'Nao foi possivel trocar a unidade ativa.',
      );
    } finally {
      setIsSwitchingContextId(null);
    }
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.primary} />}
    >
      <View style={styles.profileHero}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{(form.primeiroNome || fallbackName || '4F').slice(0, 2).toUpperCase()}</Text>
        </View>
        <View style={styles.heroTextBlock}>
          <Text style={styles.heroEyebrow}>Perfil do aluno</Text>
          <Text style={styles.heroTitle}>{persona === 'manager' ? 'Contexto e perfil operacional' : 'Perfil e contexto do aluno'}</Text>
          <Text style={styles.heroSubtitle}>O mobile agora expõe empresa ativa, unidade ativa e dados cadastrais na mesma linha do web.</Text>
        </View>
      </View>

      {feedbackMessage ? <FeedbackBanner title="Perfil atualizado" message={feedbackMessage} tone="success" /> : null}

      {errorMessage ? <FeedbackBanner title="Nao foi possivel concluir" message={errorMessage} tone="error" /> : null}

      {isLoading ? (
        <View style={styles.loadingCard}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>Carregando perfil do aluno...</Text>
        </View>
      ) : (
        <>
          <AppSurfaceCard style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Conta do aluno</Text>
            <Text style={styles.summaryText}>Use essa area para revisar o perfil, acompanhar o contexto ativo e manter os dados sincronizados com a plataforma web.</Text>
          </AppSurfaceCard>

          <View style={styles.infoGrid}>
            {profileItems.map((item) => (
              <AppSurfaceCard key={item.label} style={styles.infoCard} tone="alt">
                <Text style={styles.infoLabel}>{item.label}</Text>
                <Text style={styles.infoValue}>{item.value}</Text>
              </AppSurfaceCard>
            ))}
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Contexto ativo</Text>
            </View>

            {contextErrorMessage ? (
              <FeedbackBanner
                title="Nao foi possivel atualizar o contexto"
                message={contextErrorMessage}
                tone="error"
              />
            ) : null}

            <AppSurfaceCard style={styles.formCard} tone="alt">
              <View style={styles.contextSummary}>
                <Text style={styles.summaryLabel}>Unidade em uso</Text>
                <Text style={styles.contextTitle}>{activeContextLabel}</Text>
                <Text style={styles.summaryText}>
                  Reserva, agenda, historico e check-in seguem a unidade ativa validada pelo backend.
                </Text>
              </View>

              {!availableContexts.length && !isLoadingContexts ? (
                <Text style={styles.summaryText}>
                  Nenhuma opcao adicional de contexto foi retornada para esta sessao.
                </Text>
              ) : null}

              {isLoadingContexts ? (
                <View style={styles.contextLoading}>
                  <ActivityIndicator color={colors.primary} />
                  <Text style={styles.loadingText}>Carregando unidades disponiveis...</Text>
                </View>
              ) : (
                <View style={styles.contextList}>
                  {availableContexts.map((item) => {
                    const isSwitching = isSwitchingContextId === item.estabelecimentoId;

                    return (
                      <Pressable
                        key={item.estabelecimentoId}
                        disabled={item.isActive || isSwitching}
                        onPress={() => handleSwitchContext(item)}
                        style={[
                          styles.contextOption,
                          item.isActive && styles.contextOptionActive,
                          isSwitching && styles.buttonDisabled,
                        ]}
                      >
                        <View style={styles.contextOptionHeader}>
                          <View style={styles.contextOptionText}>
                            <Text style={styles.contextOptionTitle}>{item.estabelecimentoLabel}</Text>
                            <Text style={styles.contextOptionMeta}>{item.empresaLabel}</Text>
                          </View>
                          <View style={[styles.contextStatusBadge, item.isActive ? styles.contextStatusBadgeActive : styles.contextStatusBadgeIdle]}>
                            <Text style={styles.contextStatusText}>
                              {item.isActive ? 'Sessao atual' : isSwitching ? 'Atualizando...' : 'Trocar'}
                            </Text>
                          </View>
                        </View>

                        <Text style={styles.contextOptionDescription}>{item.descricao}</Text>
                        {item.cargoNome ? (
                          <Text style={styles.contextOptionHint}>Cargo: {item.cargoNome}</Text>
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </AppSurfaceCard>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Dados editaveis</Text>
              {!isEditing ? (
                <Pressable onPress={() => setIsEditing(true)} style={styles.secondaryButton}>
                  <Text style={styles.secondaryButtonText}>{profile ? 'Editar perfil' : 'Completar perfil'}</Text>
                </Pressable>
              ) : null}
            </View>

            <AppSurfaceCard style={styles.formCard} tone="alt">
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>Primeiro nome</Text>
                <TextInput
                  editable={isEditing && !isSaving}
                  onChangeText={(value) => updateField('primeiroNome', value)}
                  placeholder="Primeiro nome"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                  value={form.primeiroNome}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>Ultimo nome</Text>
                <TextInput
                  editable={isEditing && !isSaving}
                  onChangeText={(value) => updateField('ultimoNome', value)}
                  placeholder="Ultimo nome"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                  value={form.ultimoNome}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>E-mail</Text>
                <TextInput
                  autoCapitalize="none"
                  editable={isEditing && !isSaving}
                  keyboardType="email-address"
                  onChangeText={(value) => updateField('email', value)}
                  placeholder="email@fourfit.com"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                  value={form.email}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>Endereco</Text>
                <TextInput
                  editable={isEditing && !isSaving}
                  onChangeText={(value) => updateField('endereco', value)}
                  placeholder="Rua e complemento"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                  value={form.endereco}
                />
              </View>

              <View style={styles.inlineRow}>
                <View style={[styles.formGroup, styles.inlineField]}>
                  <Text style={styles.fieldLabel}>Numero</Text>
                  <TextInput
                    editable={isEditing && !isSaving}
                    keyboardType="numeric"
                    onChangeText={(value) => updateField('numero', value)}
                    placeholder="0"
                    placeholderTextColor={colors.textMuted}
                    style={styles.input}
                    value={form.numero}
                  />
                </View>

                <View style={[styles.formGroup, styles.inlineField]}>
                  <Text style={styles.fieldLabel}>Estado</Text>
                  <TextInput
                    editable={isEditing && !isSaving}
                    onChangeText={(value) => updateField('estado', value)}
                    placeholder="UF"
                    placeholderTextColor={colors.textMuted}
                    style={styles.input}
                    value={form.estado}
                  />
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>Bairro</Text>
                <TextInput
                  editable={isEditing && !isSaving}
                  onChangeText={(value) => updateField('bairro', value)}
                  placeholder="Bairro"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                  value={form.bairro}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>Cidade</Text>
                <TextInput
                  editable={isEditing && !isSaving}
                  onChangeText={(value) => updateField('cidade', value)}
                  placeholder="Cidade"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                  value={form.cidade}
                />
              </View>

              {isEditing ? (
                <View style={styles.actionsRow}>
                  <Pressable disabled={isSaving} onPress={handleCancelEdit} style={styles.cancelButton}>
                    <Text style={styles.cancelButtonText}>Cancelar</Text>
                  </Pressable>
                  <Pressable disabled={isSaving} onPress={handleSaveProfile} style={[styles.primaryButton, isSaving && styles.buttonDisabled]}>
                    <Text style={styles.primaryButtonText}>{isSaving ? 'Salvando...' : 'Salvar perfil'}</Text>
                  </Pressable>
                </View>
              ) : null}
            </AppSurfaceCard>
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
    padding: 24,
    gap: 18,
  },
  profileHero: {
    backgroundColor: colors.surface,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatar: {
    width: 74,
    height: 74,
    borderRadius: 37,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  avatarText: {
    color: colors.background,
    fontSize: 24,
    fontWeight: '900',
  },
  heroTextBlock: {
    flex: 1,
    gap: 6,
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
  },
  heroSubtitle: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 22,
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
    padding: 18,
    gap: 6,
  },
  summaryLabel: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.1,
  },
  summaryText: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  contextSummary: {
    gap: 6,
  },
  contextTitle: {
    color: colors.heading,
    fontSize: 18,
    fontWeight: '800',
  },
  infoGrid: {
    gap: 14,
  },
  infoCard: {
    gap: 6,
  },
  infoLabel: {
    color: colors.secondary,
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.1,
  },
  infoValue: {
    color: colors.heading,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '700',
  },
  section: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  sectionTitle: {
    color: colors.heading,
    fontSize: 20,
    fontWeight: '800',
  },
  secondaryButton: {
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
  },
  secondaryButtonText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  formCard: {
    gap: 14,
  },
  contextLoading: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  contextList: {
    gap: 12,
  },
  contextOption: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: 16,
    gap: 8,
  },
  contextOptionActive: {
    borderColor: 'rgba(16, 185, 129, 0.28)',
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
  },
  contextOptionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  contextOptionText: {
    flex: 1,
    gap: 2,
  },
  contextOptionTitle: {
    color: colors.heading,
    fontSize: 15,
    fontWeight: '800',
  },
  contextOptionMeta: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  contextOptionDescription: {
    color: colors.text,
    fontSize: 13,
    lineHeight: 19,
  },
  contextOptionHint: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  contextStatusBadge: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  contextStatusBadgeActive: {
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
  },
  contextStatusBadgeIdle: {
    backgroundColor: colors.surfaceAlt,
  },
  contextStatusText: {
    color: colors.heading,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  formGroup: {
    gap: 8,
  },
  fieldLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  input: {
    backgroundColor: colors.surfaceAlt,
    color: colors.text,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
  },
  inlineRow: {
    flexDirection: 'row',
    gap: 12,
  },
  inlineField: {
    flex: 1,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 6,
  },
  cancelButton: {
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
  },
  cancelButtonText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  primaryButton: {
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 12,
    backgroundColor: colors.primary,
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
