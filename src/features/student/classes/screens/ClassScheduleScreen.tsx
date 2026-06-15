import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { STUDENT_CLASS_ROUTES } from '../../../../core/navigation/routes';
import { hasScope } from '../../../../core/auth/scopeHelpers';
import { parseNumericId } from '../../../../core/auth/session';
import type { ClassesStackParamList } from '../../../../navigation/student/studentStackTypes';
import { AppSurfaceCard } from '../../../../shared/ui/AppSurfaceCard';
import { FeedbackBanner } from '../../../../shared/ui/FeedbackBanner';
import { useAuthStore } from '../../../../store/authStore';
import { AppThemeColors } from '../../../../theme/colors';
import { useAppTheme } from '../../../../theme/ThemeModeContext';
import { classesService } from '../services/classesService';
import type { StudentClass, StudentReservation } from '../types/classes';

type ScheduleMode = 'all' | 'mine';

function formatApiDate(date: Date) {
  return date.toISOString().split('T')[0];
}

function formatDisplayDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString('pt-BR');
}

function formatMonthLabel(value: string) {
  const date = new Date(`${value}T12:00:00`);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  const label = date.toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
  });

  return label.charAt(0).toUpperCase() + label.slice(1);
}

function getDayLabel(date: Date) {
  return date.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
}

function getNextDays() {
  return Array.from({ length: 7 }).map((_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() + index);

    return {
      key: formatApiDate(date),
      label: getDayLabel(date),
      dateLabel: String(date.getDate()).padStart(2, '0'),
      fullLabel: date.toLocaleDateString('pt-BR', {
        weekday: 'long',
        day: '2-digit',
        month: '2-digit',
      }),
    };
  });
}

function buildSearchableText(classItem: StudentClass) {
  return `${classItem.titulo} ${classItem.modalidadeDescricao} ${classItem.coachNome} ${classItem.estabelecimentoNomeFantasia}`.toLowerCase();
}

function toClassStart(classItem: StudentClass) {
  return new Date(`${classItem.dataAula}T${classItem.horaInicio}:00`);
}

function toClassEnd(classItem: StudentClass) {
  return new Date(`${classItem.dataAula}T${classItem.horaFim}:00`);
}

export function ClassScheduleScreen() {
  const colors = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation<NativeStackNavigationProp<ClassesStackParamList>>();
  const session = useAuthStore((state) => state.session);
  const studentAccount = useAuthStore((state) => state.studentAccount);
  const authContext = useAuthStore((state) => state.authContext);
  const [selectedDate, setSelectedDate] = useState(() => formatApiDate(new Date()));
  const [classes, setClasses] = useState<StudentClass[]>([]);
  const [reservations, setReservations] = useState<StudentReservation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [scheduleMode, setScheduleMode] = useState<ScheduleMode>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedModality, setSelectedModality] = useState<string | null>(null);
  const [hideFinishedClasses, setHideFinishedClasses] = useState(false);
  const [isFilterModalVisible, setIsFilterModalVisible] = useState(false);
  const [draftSearchTerm, setDraftSearchTerm] = useState('');
  const [draftSelectedModality, setDraftSelectedModality] = useState<string | null>(null);
  const [draftHideFinishedClasses, setDraftHideFinishedClasses] = useState(false);

  const deferredSearchTerm = useDeferredValue(searchTerm.trim().toLowerCase());
  const days = useMemo(() => getNextDays(), []);
  const selectedDay = useMemo(() => days.find((item) => item.key === selectedDate) ?? null, [days, selectedDate]);
  const sessionEstabelecimentoId = parseNumericId(authContext.primaryEstabelecimentoId);
  const currentEstabelecimentoId = sessionEstabelecimentoId ?? studentAccount?.estabelecimentoId ?? null;
  const isSessionContextDifferentFromStudent =
    Boolean(sessionEstabelecimentoId && studentAccount?.estabelecimentoId) &&
    sessionEstabelecimentoId !== studentAccount?.estabelecimentoId;
  const contextLabel = isSessionContextDifferentFromStudent
    ? `Unidade ativa da sessao ${authContext.primaryEstabelecimentoId}`
    : studentAccount?.estabelecimentoNomeFantasia ?? authContext.primaryEstabelecimentoId;
  const canReadReservations = hasScope(session?.scopes, 'unit.reservas.read');
  const canWriteReservations = hasScope(session?.scopes, 'unit.reservas.write');

  const loadAgenda = useCallback(async () => {
    if (!currentEstabelecimentoId) {
      setClasses([]);
      setReservations([]);
      setErrorMessage(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const [classItems, reservationItems] = await Promise.all([
        classesService.getClasses(selectedDate),
        canReadReservations ? classesService.getReservations() : Promise.resolve([]),
      ]);

      setClasses(classItems);
      setReservations(reservationItems);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Nao foi possivel carregar a agenda.');
    } finally {
      setIsLoading(false);
    }
  }, [canReadReservations, currentEstabelecimentoId, selectedDate]);

  useFocusEffect(
    useCallback(() => {
      void loadAgenda();
    }, [loadAgenda]),
  );

  useEffect(() => {
    if (!canReadReservations && scheduleMode === 'mine') {
      setScheduleMode('all');
    }
  }, [canReadReservations, scheduleMode]);

  async function handleRefresh() {
    setIsRefreshing(true);
    await loadAgenda();
    setIsRefreshing(false);
  }

  const reservationMap = useMemo(
    () =>
      new Map(
        reservations
          .filter((item) => item.status !== 'Cancelada' && item.status !== 'NoShow')
          .map((item) => [item.turmaAulaId, item]),
      ),
    [reservations],
  );

  const modalityOptions = useMemo(
    () => Array.from(new Set(classes.map((item) => item.modalidadeDescricao).filter(Boolean))).sort(),
    [classes],
  );

  const myClassesForSelectedDate = useMemo(
    () =>
      reservations.filter(
        (item) =>
          item.status !== 'Cancelada' &&
          item.status !== 'NoShow' &&
          item.dataAula.startsWith(selectedDate),
      ),
    [reservations, selectedDate],
  );

  const filteredClasses = useMemo(() => {
    const now = new Date();
    const isToday = selectedDate === formatApiDate(now);

    return classes
      .filter((item) => (scheduleMode === 'mine' ? reservationMap.has(item.id) : true))
      .filter((item) =>
        deferredSearchTerm ? buildSearchableText(item).includes(deferredSearchTerm) : true,
      )
      .filter((item) => (selectedModality ? item.modalidadeDescricao === selectedModality : true))
      .filter((item) => (hideFinishedClasses && isToday ? toClassEnd(item) >= now : true))
      .sort((left, right) => toClassStart(left).getTime() - toClassStart(right).getTime());
  }, [classes, deferredSearchTerm, hideFinishedClasses, reservationMap, scheduleMode, selectedDate, selectedModality]);

  const activeFilterLabels = useMemo(() => {
    const filters: string[] = [];

    if (searchTerm) {
      filters.push(`Busca: ${searchTerm}`);
    }

    if (selectedModality) {
      filters.push(selectedModality);
    }

    if (hideFinishedClasses) {
      filters.push('Ocultando encerradas');
    }

    return filters;
  }, [hideFinishedClasses, searchTerm, selectedModality]);

  function openFilterModal() {
    setDraftSearchTerm(searchTerm);
    setDraftSelectedModality(selectedModality);
    setDraftHideFinishedClasses(hideFinishedClasses);
    setIsFilterModalVisible(true);
  }

  function closeFilterModal() {
    setIsFilterModalVisible(false);
  }

  function clearDraftFilters() {
    setDraftSearchTerm('');
    setDraftSelectedModality(null);
    setDraftHideFinishedClasses(false);
  }

  function clearAppliedFilters() {
    setSearchTerm('');
    setSelectedModality(null);
    setHideFinishedClasses(false);
  }

  function applyFilters() {
    setSearchTerm(draftSearchTerm.trim());
    setSelectedModality(draftSelectedModality);
    setHideFinishedClasses(draftHideFinishedClasses);
    setIsFilterModalVisible(false);
  }

  async function handleReserveClass(classItem: StudentClass) {
    if (!currentEstabelecimentoId || !canWriteReservations) {
      return;
    }

    setIsSubmitting(classItem.id);
    setFeedbackMessage(null);
    setErrorMessage(null);

    try {
      const response = await classesService.reserveClass(classItem.id);
      setFeedbackMessage((response as { message?: string } | undefined)?.message ?? 'Reserva realizada com sucesso.');
      await loadAgenda();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Nao foi possivel reservar a aula.');
    } finally {
      setIsSubmitting(null);
    }
  }

  async function handleCancelReservation(reservation: StudentReservation) {
    if (!canWriteReservations) {
      return;
    }

    setIsSubmitting(reservation.id);
    setFeedbackMessage(null);
    setErrorMessage(null);

    try {
      const response = await classesService.cancelReservation(reservation.id);
      setFeedbackMessage((response as { message?: string } | undefined)?.message ?? 'Reserva cancelada com sucesso.');
      await loadAgenda();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Nao foi possivel cancelar a reserva.');
    } finally {
      setIsSubmitting(null);
    }
  }

  function handleOpenClassDetails(classItem: StudentClass) {
    navigation.navigate(STUDENT_CLASS_ROUTES.DETAILS, {
      classId: classItem.id,
      classTitle: classItem.titulo,
    });
  }

  const sectionTitle = scheduleMode === 'mine' ? 'Minhas aulas do dia' : 'Aulas do dia';
  const emptyTitle = currentEstabelecimentoId
    ? scheduleMode === 'mine'
      ? 'Nenhuma aula reservada'
      : 'Nenhuma turma encontrada'
    : 'Agenda indisponivel sem unidade ativa';
  const emptyText = currentEstabelecimentoId
    ? scheduleMode === 'mine'
      ? 'Quando houver reserva ou lista de espera para essa data, ela aparece aqui com o status oficial retornado pela API.'
      : activeFilterLabels.length
        ? 'Nao ha turmas para os filtros selecionados. Ajuste a busca ou limpe os filtros para tentar novamente.'
        : 'Assim que a unidade ativa publicar aulas para esse dia, elas aparecem aqui para reserva.'
    : 'Defina a unidade ativa da sessao para consultar a agenda oficial do aluno.';

  return (
    <>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.primary} />}
      >
        <AppSurfaceCard style={styles.headerCard}>
          <View style={styles.headerTop}>
            <View style={styles.headerCopy}>
              <Text style={styles.headerTitle}>{formatMonthLabel(selectedDate)}</Text>
              <Text style={styles.headerSubtitle}>
                {selectedDay ? `${selectedDay.fullLabel} • autoatendimento na unidade ativa` : 'Agenda oficial do FourFit'}
              </Text>
            </View>

            {contextLabel ? (
              <View style={styles.contextBadge}>
                <MaterialCommunityIcons name="map-marker-outline" size={16} color={colors.primary} />
                <Text style={styles.contextBadgeText}>{contextLabel}</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.segmentRow}>
            <View style={styles.segmentedControl}>
              <Pressable
                onPress={() => setScheduleMode('all')}
                style={[styles.segmentButton, scheduleMode === 'all' && styles.segmentButtonActive]}
              >
                <MaterialCommunityIcons
                  name="calendar-blank-outline"
                  size={18}
                  color={scheduleMode === 'all' ? colors.background : colors.textMuted}
                />
                <Text style={[styles.segmentText, scheduleMode === 'all' && styles.segmentTextActive]}>Todas</Text>
              </Pressable>

              <Pressable
                disabled={!canReadReservations}
                onPress={() => setScheduleMode('mine')}
                style={[
                  styles.segmentButton,
                  scheduleMode === 'mine' && styles.segmentButtonActive,
                  !canReadReservations && styles.segmentButtonDisabled,
                ]}
              >
                <MaterialCommunityIcons
                  name="bookmark-check-outline"
                  size={18}
                  color={scheduleMode === 'mine' ? colors.background : colors.textMuted}
                />
                <Text style={[styles.segmentText, scheduleMode === 'mine' && styles.segmentTextActive]}>Minhas aulas</Text>
              </Pressable>
            </View>

            <Pressable onPress={openFilterModal} style={styles.filterButton}>
              <MaterialCommunityIcons name="tune-variant" size={22} color={colors.heading} />
              {activeFilterLabels.length ? <View style={styles.filterDot} /> : null}
            </Pressable>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayRail}>
            {days.map((day) => {
              const active = day.key === selectedDate;

              return (
                <Pressable
                  key={day.key}
                  onPress={() => setSelectedDate(day.key)}
                  style={[styles.dayCard, active && styles.dayCardActive]}
                >
                  <Text style={[styles.dayLabel, active && styles.dayLabelActive]}>{day.label}</Text>
                  <Text style={[styles.dayDate, active && styles.dayDateActive]}>{day.dateLabel}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.summaryRow}>
            <View style={styles.summaryPill}>
              <Text style={styles.summaryPillText}>{filteredClasses.length} aula(s)</Text>
            </View>
            <View style={styles.summaryPill}>
              <Text style={styles.summaryPillText}>{myClassesForSelectedDate.length} reserva(s)</Text>
            </View>
            {activeFilterLabels.length ? (
              <Pressable onPress={clearAppliedFilters} style={styles.clearInlineButton}>
                <Text style={styles.clearInlineText}>Limpar filtros</Text>
              </Pressable>
            ) : null}
          </View>
        </AppSurfaceCard>

        {activeFilterLabels.length ? (
          <View style={styles.activeFiltersRow}>
            {activeFilterLabels.map((filterLabel) => (
              <View key={filterLabel} style={styles.activeFilterChip}>
                <Text style={styles.activeFilterChipText}>{filterLabel}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {!currentEstabelecimentoId ? (
          <FeedbackBanner
            title="Sem unidade ativa"
            message="A agenda do aluno depende da unidade ativa da sessao. Sem esse contexto, a API nao libera turmas nem reservas."
            tone="info"
          />
        ) : null}

        {isSessionContextDifferentFromStudent ? (
          <FeedbackBanner
            title="Sessao com outra unidade ativa"
            message="Agenda e reserva seguem a unidade ativa da sessao autenticada. Se o aluno estiver vinculado a outra unidade, o backend pode bloquear a operacao."
            tone="info"
          />
        ) : null}

        {!canReadReservations ? (
          <FeedbackBanner
            title="Reserva em modo consulta"
            message="Sua sessao atual consegue listar turmas, mas a API nao liberou leitura completa de reservas neste contexto."
            tone="info"
          />
        ) : !canWriteReservations ? (
          <FeedbackBanner
            title="Reserva bloqueada"
            message="Sua sessao atual permite consultar a agenda, mas a criacao e o cancelamento de reservas ainda nao estao liberados."
            tone="info"
          />
        ) : null}

        {feedbackMessage ? (
          <View style={[styles.feedbackCard, styles.successCard]}>
            <Text style={styles.feedbackTitle}>Atualizacao concluida</Text>
            <Text style={styles.successText}>{feedbackMessage}</Text>
          </View>
        ) : null}

        {errorMessage ? (
          <View style={[styles.feedbackCard, styles.errorCard]}>
            <Text style={styles.feedbackTitle}>Algo precisa de atencao</Text>
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        ) : null}

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>{sectionTitle}</Text>
            <Text style={styles.sectionSubtitle}>Reserva e cancelamento continuam respeitando o retorno oficial da API.</Text>
          </View>
        </View>

        {isLoading ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.loadingText}>Carregando agenda e reservas do aluno...</Text>
          </View>
        ) : null}

        {!isLoading && !filteredClasses.length ? (
          <AppSurfaceCard style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <MaterialCommunityIcons name="calendar-remove-outline" size={34} color={colors.textMuted} />
            </View>
            <Text style={styles.emptyTitle}>{emptyTitle}</Text>
            <Text style={styles.emptyText}>{emptyText}</Text>
          </AppSurfaceCard>
        ) : null}

        <View style={styles.classList}>
          {filteredClasses.map((item) => {
            const reservation = reservationMap.get(item.id);
            const isBusy = isSubmitting === item.id || isSubmitting === reservation?.id;

            return (
              <AppSurfaceCard key={item.id} style={styles.classCard} tone="alt">
                <View style={styles.classLayout}>
                  <View style={styles.timeColumn}>
                    <Text style={styles.timeStart}>{item.horaInicio}</Text>
                    <View style={styles.timeDivider} />
                    <Text style={styles.timeEnd}>{item.horaFim}</Text>
                  </View>

                  <View style={styles.classContent}>
                    <View style={styles.classTopRow}>
                      <Text style={styles.classTitle}>{item.titulo}</Text>
                      <View style={styles.capacityChip}>
                        <Text style={styles.capacityChipText}>Max {item.capacidadeMaxima}</Text>
                      </View>
                    </View>

                    <View style={styles.metaRow}>
                      <View style={styles.metaChip}>
                        <MaterialCommunityIcons name="run" size={14} color={colors.secondary} />
                        <Text style={styles.metaChipText}>{item.modalidadeDescricao}</Text>
                      </View>
                      <View style={styles.metaChip}>
                        <MaterialCommunityIcons name="account-outline" size={14} color={colors.secondary} />
                        <Text style={styles.metaChipText}>Coach {item.coachNome}</Text>
                      </View>
                    </View>

                    <View style={styles.locationRow}>
                      <MaterialCommunityIcons name="map-marker-outline" size={15} color={colors.textMuted} />
                      <Text style={styles.locationText}>{item.estabelecimentoNomeFantasia}</Text>
                    </View>

                    <Text style={styles.classDateText}>{formatDisplayDate(item.dataAula)}</Text>

                    {reservation ? (
                      <View style={styles.actionRow}>
                        <View style={[styles.statusPill, reservation.status === 'ListaEspera' && styles.waitingPill]}>
                          <Text style={styles.statusText}>{reservation.status}</Text>
                        </View>
                        <Pressable onPress={() => handleOpenClassDetails(item)} style={styles.secondaryButton}>
                          <Text style={styles.secondaryButtonText}>Ver detalhes</Text>
                        </Pressable>
                        <Pressable
                          disabled={isBusy || !canWriteReservations}
                          onPress={() => handleCancelReservation(reservation)}
                          style={[styles.secondaryButton, (isBusy || !canWriteReservations) && styles.buttonDisabled]}
                        >
                          <Text style={styles.secondaryButtonText}>
                            {!canWriteReservations ? 'Sessao sem permissao' : isBusy ? 'Aguarde...' : 'Cancelar'}
                          </Text>
                        </Pressable>
                      </View>
                    ) : (
                      <View style={styles.actionRow}>
                        <Pressable onPress={() => handleOpenClassDetails(item)} style={styles.secondaryButton}>
                          <Text style={styles.secondaryButtonText}>Ver detalhes</Text>
                        </Pressable>
                        <Pressable
                          disabled={isBusy || !currentEstabelecimentoId || !canWriteReservations}
                          onPress={() => handleReserveClass(item)}
                          style={[
                            styles.primaryButton,
                            (isBusy || !currentEstabelecimentoId || !canWriteReservations) && styles.buttonDisabled,
                          ]}
                        >
                          <Text style={styles.primaryButtonText}>
                            {!currentEstabelecimentoId
                              ? 'Sem unidade ativa'
                              : !canWriteReservations
                                ? 'Sessao sem permissao'
                                : isBusy
                                  ? 'Processando...'
                                  : 'Reservar aula'}
                          </Text>
                        </Pressable>
                      </View>
                    )}
                  </View>
                </View>
              </AppSurfaceCard>
            );
          })}
        </View>
      </ScrollView>

      <Modal
        animationType="slide"
        transparent
        visible={isFilterModalVisible}
        onRequestClose={closeFilterModal}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderText}>
                <Text style={styles.modalTitle}>Filtrar aulas</Text>
                <Text style={styles.modalSubtitle}>
                  Ajuste a visualizacao da agenda com filtros compatíveis com os dados reais da API.
                </Text>
              </View>

              <Pressable onPress={closeFilterModal} style={styles.modalCloseButton}>
                <MaterialCommunityIcons name="close" size={20} color={colors.text} />
              </Pressable>
            </View>

            <View style={styles.searchField}>
              <MaterialCommunityIcons name="magnify" size={22} color={colors.textMuted} />
              <TextInput
                value={draftSearchTerm}
                onChangeText={setDraftSearchTerm}
                placeholder="Pesquisar aulas, coach ou modalidade"
                placeholderTextColor={colors.textMuted}
                style={styles.searchInput}
              />
            </View>

            <View style={styles.modalSection}>
              <View style={styles.switchRow}>
                <View style={styles.switchCopy}>
                  <Text style={styles.switchTitle}>Ocultar aulas encerradas</Text>
                  <Text style={styles.switchHint}>
                    Remove da lista as aulas que ja terminaram quando a data selecionada e hoje.
                  </Text>
                </View>

                <Switch
                  value={draftHideFinishedClasses}
                  onValueChange={setDraftHideFinishedClasses}
                  trackColor={{ false: colors.border, true: `${colors.primary}88` }}
                  thumbColor={draftHideFinishedClasses ? colors.primary : colors.surface}
                />
              </View>
            </View>

            <View style={styles.modalSection}>
              <Text style={styles.modalSectionTitle}>Modalidade</Text>
              <View style={styles.modalChipRow}>
                <Pressable
                  onPress={() => setDraftSelectedModality(null)}
                  style={[styles.modalChip, !draftSelectedModality && styles.modalChipActive]}
                >
                  <Text style={[styles.modalChipText, !draftSelectedModality && styles.modalChipTextActive]}>Todas</Text>
                </Pressable>

                {modalityOptions.map((option) => {
                  const active = draftSelectedModality === option;

                  return (
                    <Pressable
                      key={option}
                      onPress={() => setDraftSelectedModality(option)}
                      style={[styles.modalChip, active && styles.modalChipActive]}
                    >
                      <Text style={[styles.modalChipText, active && styles.modalChipTextActive]}>{option}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.clearRow}>
              <View>
                <Text style={styles.clearTitle}>Limpar todos os filtros</Text>
                <Text style={styles.clearHint}>Volta para a agenda completa do dia selecionado.</Text>
              </View>

              <Pressable onPress={clearDraftFilters}>
                <Text style={styles.clearAction}>Limpar</Text>
              </Pressable>
            </View>

            <Pressable onPress={applyFilters} style={styles.applyButton}>
              <Text style={styles.applyButtonText}>Aplicar filtros</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const createStyles = (colors: AppThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      paddingHorizontal: 8,
      paddingTop: 8,
      paddingBottom: 18,
      gap: 14,
    },
    headerCard: {
      gap: 18,
      backgroundColor: colors.surface,
    },
    headerTop: {
      gap: 14,
    },
    headerCopy: {
      gap: 6,
    },
    headerTitle: {
      color: colors.heading,
      fontSize: 30,
      fontWeight: '900',
      lineHeight: 36,
    },
    headerSubtitle: {
      color: colors.textMuted,
      fontSize: 14,
      lineHeight: 20,
    },
    contextBadge: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      borderRadius: 999,
      backgroundColor: colors.surfaceSoft,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    contextBadgeText: {
      color: colors.text,
      fontSize: 12,
      fontWeight: '700',
    },
    segmentRow: {
      flexDirection: 'row',
      gap: 12,
      alignItems: 'center',
    },
    segmentedControl: {
      flex: 1,
      flexDirection: 'row',
      backgroundColor: colors.surfaceSoft,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 4,
      gap: 4,
    },
    segmentButton: {
      flex: 1,
      minHeight: 52,
      borderRadius: 18,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingHorizontal: 14,
    },
    segmentButtonActive: {
      backgroundColor: colors.primary,
    },
    segmentButtonDisabled: {
      opacity: 0.5,
    },
    segmentText: {
      color: colors.textMuted,
      fontSize: 15,
      fontWeight: '800',
    },
    segmentTextActive: {
      color: colors.background,
    },
    filterButton: {
      width: 54,
      height: 54,
      borderRadius: 18,
      backgroundColor: colors.surfaceSoft,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    filterDot: {
      position: 'absolute',
      top: 12,
      right: 12,
      width: 10,
      height: 10,
      borderRadius: 999,
      backgroundColor: colors.accent,
    },
    dayRail: {
      gap: 12,
      paddingRight: 8,
    },
    dayCard: {
      width: 80,
      borderRadius: 24,
      paddingVertical: 14,
      alignItems: 'center',
      backgroundColor: colors.surfaceAlt,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 6,
    },
    dayCardActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.12,
      shadowRadius: 16,
      elevation: 3,
    },
    dayLabel: {
      color: colors.textMuted,
      fontSize: 13,
      fontWeight: '700',
      textTransform: 'capitalize',
    },
    dayLabelActive: {
      color: colors.background,
    },
    dayDate: {
      color: colors.heading,
      fontSize: 24,
      fontWeight: '900',
    },
    dayDateActive: {
      color: colors.background,
    },
    summaryRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: 10,
    },
    summaryPill: {
      borderRadius: 999,
      backgroundColor: colors.surfaceAlt,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    summaryPillText: {
      color: colors.text,
      fontSize: 12,
      fontWeight: '800',
      textTransform: 'uppercase',
    },
    clearInlineButton: {
      paddingHorizontal: 4,
      paddingVertical: 4,
    },
    clearInlineText: {
      color: colors.accent,
      fontSize: 13,
      fontWeight: '800',
    },
    activeFiltersRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    activeFilterChip: {
      borderRadius: 999,
      backgroundColor: 'rgba(37, 99, 235, 0.12)',
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    activeFilterChipText: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: '800',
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
    successText: {
      color: colors.success,
      fontSize: 13,
      lineHeight: 19,
    },
    errorText: {
      color: colors.danger,
      fontSize: 13,
      lineHeight: 19,
    },
    sectionHeader: {
      gap: 4,
    },
    sectionTitle: {
      color: colors.heading,
      fontSize: 21,
      fontWeight: '900',
    },
    sectionSubtitle: {
      color: colors.textMuted,
      fontSize: 13,
      lineHeight: 19,
    },
    loadingCard: {
      backgroundColor: colors.surface,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 24,
      gap: 12,
      alignItems: 'center',
    },
    loadingText: {
      color: colors.textMuted,
      fontSize: 14,
    },
    emptyCard: {
      alignItems: 'center',
      gap: 12,
      paddingVertical: 34,
    },
    emptyIcon: {
      width: 72,
      height: 72,
      borderRadius: 999,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surfaceAlt,
      borderWidth: 1,
      borderColor: colors.border,
    },
    emptyTitle: {
      color: colors.heading,
      fontSize: 22,
      fontWeight: '900',
      textAlign: 'center',
    },
    emptyText: {
      color: colors.textMuted,
      fontSize: 15,
      lineHeight: 22,
      textAlign: 'center',
    },
    classList: {
      gap: 14,
    },
    classCard: {
      padding: 18,
    },
    classLayout: {
      flexDirection: 'row',
      gap: 16,
      alignItems: 'stretch',
    },
    timeColumn: {
      width: 72,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      paddingVertical: 8,
    },
    timeStart: {
      color: colors.heading,
      fontSize: 18,
      fontWeight: '900',
    },
    timeDivider: {
      width: 2,
      flex: 1,
      minHeight: 26,
      borderRadius: 999,
      backgroundColor: colors.border,
    },
    timeEnd: {
      color: colors.textMuted,
      fontSize: 13,
      fontWeight: '700',
    },
    classContent: {
      flex: 1,
      gap: 12,
    },
    classTopRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 12,
      alignItems: 'flex-start',
    },
    classTitle: {
      flex: 1,
      color: colors.heading,
      fontSize: 19,
      fontWeight: '900',
      lineHeight: 24,
    },
    capacityChip: {
      borderRadius: 999,
      backgroundColor: 'rgba(34, 211, 238, 0.12)',
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    capacityChipText: {
      color: colors.primary,
      fontSize: 11,
      fontWeight: '900',
      textTransform: 'uppercase',
    },
    metaRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    metaChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      borderRadius: 999,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 10,
      paddingVertical: 7,
    },
    metaChipText: {
      color: colors.text,
      fontSize: 12,
      fontWeight: '700',
    },
    locationRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    locationText: {
      color: colors.textMuted,
      fontSize: 13,
      fontWeight: '600',
      flex: 1,
    },
    classDateText: {
      color: colors.secondary,
      fontSize: 13,
      fontWeight: '800',
      textTransform: 'uppercase',
      letterSpacing: 0.6,
    },
    actionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 10,
    },
    statusPill: {
      borderRadius: 999,
      backgroundColor: 'rgba(37, 99, 235, 0.12)',
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    waitingPill: {
      backgroundColor: 'rgba(249, 115, 22, 0.18)',
    },
    statusText: {
      color: colors.text,
      fontSize: 12,
      fontWeight: '900',
      textTransform: 'uppercase',
    },
    primaryButton: {
      borderRadius: 16,
      paddingVertical: 14,
      paddingHorizontal: 18,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primary,
      minWidth: 156,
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
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      minWidth: 124,
    },
    secondaryButtonText: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '700',
    },
    buttonDisabled: {
      opacity: 0.7,
    },
    modalBackdrop: {
      flex: 1,
      justifyContent: 'flex-end',
      backgroundColor: colors.overlay,
      padding: 16,
    },
    modalCard: {
      borderRadius: 28,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 20,
      gap: 18,
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 12,
      alignItems: 'flex-start',
    },
    modalHeaderText: {
      flex: 1,
      gap: 4,
    },
    modalTitle: {
      color: colors.heading,
      fontSize: 28,
      fontWeight: '900',
    },
    modalSubtitle: {
      color: colors.textMuted,
      fontSize: 13,
      lineHeight: 19,
      fontWeight: '600',
    },
    modalCloseButton: {
      width: 42,
      height: 42,
      borderRadius: 14,
      backgroundColor: colors.surfaceAlt,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    searchField: {
      minHeight: 58,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.inputBackground,
      paddingHorizontal: 16,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    searchInput: {
      flex: 1,
      color: colors.inputText,
      fontSize: 16,
      fontWeight: '600',
    },
    modalSection: {
      gap: 12,
    },
    switchRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 16,
    },
    switchCopy: {
      flex: 1,
      gap: 4,
    },
    switchTitle: {
      color: colors.heading,
      fontSize: 16,
      fontWeight: '800',
    },
    switchHint: {
      color: colors.textMuted,
      fontSize: 12,
      lineHeight: 18,
    },
    modalSectionTitle: {
      color: colors.heading,
      fontSize: 15,
      fontWeight: '800',
      textTransform: 'uppercase',
      letterSpacing: 0.8,
    },
    modalChipRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    modalChip: {
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceAlt,
      paddingHorizontal: 12,
      paddingVertical: 9,
    },
    modalChipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    modalChipText: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '700',
    },
    modalChipTextActive: {
      color: colors.background,
    },
    clearRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 12,
      alignItems: 'center',
    },
    clearTitle: {
      color: colors.heading,
      fontSize: 15,
      fontWeight: '800',
    },
    clearHint: {
      color: colors.textMuted,
      fontSize: 12,
      lineHeight: 18,
      marginTop: 4,
    },
    clearAction: {
      color: colors.accent,
      fontSize: 15,
      fontWeight: '900',
    },
    applyButton: {
      minHeight: 56,
      borderRadius: 20,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    applyButtonText: {
      color: colors.background,
      fontSize: 16,
      fontWeight: '900',
    },
  });
