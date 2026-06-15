import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { hasScope } from '../../../../core/auth/scopeHelpers';
import { FeedbackBanner } from '../../../../shared/ui/FeedbackBanner';
import { useAuthStore } from '../../../../store/authStore';
import { AppThemeColors } from '../../../../theme/colors';
import { useAppTheme, useThemeMode } from '../../../../theme/ThemeModeContext';
import { feedService } from '../services/feedService';
import { MyFeedComposerModal } from '../components/MyFeedComposerModal';
import {
  mapTimelineItemToVisualPost,
  type TimelineVisualCategory,
  type TimelineVisualPost,
} from '../services/timelinePresentation';
import type {
  CreateStudentMyFeedPostPayload,
  StudentMyFeedPost,
  StudentTimelineItem,
} from '../types/feed';

type FeedFilter = 'all' | TimelineVisualCategory;
type TimelinePost = TimelineVisualPost;
type TimelineTone = TimelinePost['tone'];
type FeedTab = 'news' | 'mine';

const FEED_FILTERS: Array<{ key: FeedFilter; label: string }> = [
  { key: 'all', label: 'Tudo' },
  { key: 'Cronograma', label: 'Cronograma' },
  { key: 'Campanha', label: 'Campanhas' },
  { key: 'Comunicado', label: 'Comunicados' },
];

const SCHEDULE_TAGS = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB', 'DOM'];
const LOGO_SOURCE = require('../../../../../assets/LogoHorizontal.png');

function buildHeaderBrand(value?: string) {
  const parts = (value || 'FourFit').trim().split(/\s+/).filter(Boolean);

  if (parts.length >= 2) {
    return `${parts[0]} ${parts[1]}`.toUpperCase();
  }

  return (parts[0] || 'FourFit').toUpperCase();
}

function formatFeedDate(value?: string) {
  if (!value) {
    return '--';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return `${date.toLocaleDateString('pt-BR')} - ${date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
}

function normalizeCategory(value?: string): FeedFilter {
  const normalized = value?.trim().toLowerCase();

  if (normalized === 'cronograma') {
    return 'Cronograma';
  }

  if (normalized === 'campanha') {
    return 'Campanha';
  }

  if (normalized === 'comunicado') {
    return 'Comunicado';
  }

  return 'Comunicado';
}

function resolveTone(category: FeedFilter): TimelineTone {
  if (category === 'Cronograma') {
    return 'schedule';
  }

  if (category === 'Campanha') {
    return 'brand';
  }

  return 'community';
}

function extractFirstUrl(content: string) {
  const match = content.match(/https?:\/\/\S+/i);
  return match?.[0];
}

function removeUrlFromContent(content: string, url?: string) {
  if (!url) {
    return content;
  }

  return content.replace(url, '').replace(/\s{2,}/g, ' ').trim();
}

function buildBodyText(content: string, fallbackTitle: string) {
  const trimmed = content.trim();

  if (!trimmed) {
    return fallbackTitle;
  }

  if (trimmed.length <= 180) {
    return trimmed;
  }

  return `${trimmed.slice(0, 177).trimEnd()}...`;
}

function buildHighlights(content: string, title: string) {
  const segments = content
    .split(/\r?\n|[;|•]/)
    .map((item) => item.trim())
    .filter(Boolean);

  if (segments.length) {
    return segments.slice(0, 6);
  }

  return title
    .split(/[-–|]/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 4);
}

function buildAccentLabel(value: string) {
  const normalized = value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]/g, '');

  return normalized.toUpperCase().slice(0, 10) || 'FOURFIT';
}

function buildPosterKicker(category: FeedFilter) {
  if (category === 'Cronograma') {
    return 'DA SEMANA';
  }

  if (category === 'Campanha') {
    return 'EM DESTAQUE';
  }

  return 'DA UNIDADE';
}

function buildShareMessage(item: TimelinePost) {
  return [
    item.title,
    '',
    item.body,
    item.linkUrl ? `Link: ${item.linkUrl}` : null,
    '',
    `Publicado por ${item.author}`,
    `Unidade: ${item.unitLabel}`,
  ]
    .filter(Boolean)
    .join('\n');
}

function resolveErrorTitle(message: string) {
  const normalized = message.toLowerCase();

  if (normalized.includes('401') || normalized.includes('sessao')) {
    return 'Sessao expirada';
  }

  if (normalized.includes('403') || normalized.includes('permiss')) {
    return 'Leitura nao liberada';
  }

  if (normalized.includes('conectar') || normalized.includes('network') || normalized.includes('timeout')) {
    return 'Sem conexao';
  }

  return 'Timeline indisponivel';
}

function buildEmptyMessage(filter: FeedFilter) {
  if (filter === 'Cronograma') {
    return 'Nenhum item de cronograma foi retornado para a unidade ativa.';
  }

  if (filter === 'Campanha') {
    return 'Nenhum item de campanha foi retornado para a unidade ativa.';
  }

  if (filter === 'Comunicado') {
    return 'Nenhum comunicado oficial foi retornado para a unidade ativa.';
  }

  return 'Nenhum item oficial encontrado para a unidade ativa.';
}

function mapTimelineItemToTimeline(
  item: StudentTimelineItem,
  fallbackUnitLabel: string,
  fallbackCompanyLabel: string,
): TimelinePost {
  return mapTimelineItemToVisualPost(item, {
    fallbackUnitLabel,
    fallbackCompanyLabel,
  });
}

export function HomeScreen() {
  const navigation = useNavigation();
  const colors = useAppTheme();
  const { isDark } = useThemeMode();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const session = useAuthStore((state) => state.session);
  const studentAccount = useAuthStore((state) => state.studentAccount);
  const authContext = useAuthStore((state) => state.authContext);
  const refreshStudentContext = useAuthStore((state) => state.refreshStudentContext);

  const canReadFeed = hasScope(session?.scopes, 'unit.read');
  const unitLabel =
    studentAccount?.estabelecimentoNomeFantasia || authContext.primaryEstabelecimentoId || 'Sem unidade ativa';
  const companyLabel = studentAccount?.clienteSistemaNomeFantasia || authContext.primaryEmpresaId || 'Sem empresa ativa';
  const displayName = session?.fullName || studentAccount?.nomeCliente || session?.email || 'Aluno FourFit';
  const headerBrand = buildHeaderBrand(studentAccount?.clienteSistemaNomeFantasia || 'FourFit');
  const headerUnit = authContext.hasEstabelecimento ? unitLabel : 'Selecione uma unidade';

  const [feedItems, setFeedItems] = useState<StudentTimelineItem[]>([]);
  const [myFeedItems, setMyFeedItems] = useState<StudentMyFeedPost[]>([]);
  const [activeTab, setActiveTab] = useState<FeedTab>('news');
  const [activeFilter, setActiveFilter] = useState<FeedFilter>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [myFeedErrorMessage, setMyFeedErrorMessage] = useState<string | null>(null);
  const [isComposerVisible, setIsComposerVisible] = useState(false);
  const [isPublishingMyFeedPost, setIsPublishingMyFeedPost] = useState(false);

  const timelinePosts = useMemo(
    () => feedItems.map((item) => mapTimelineItemToTimeline(item, unitLabel, companyLabel)),
    [companyLabel, feedItems, unitLabel],
  );

  const visiblePosts = useMemo(() => {
    if (activeFilter === 'all') {
      return timelinePosts;
    }

    return timelinePosts.filter((item) => item.categoryLabel === activeFilter);
  }, [activeFilter, timelinePosts]);

  const filterLabel = useMemo(() => {
    const current = FEED_FILTERS.find((item) => item.key === activeFilter);
    return current?.label || 'Tudo';
  }, [activeFilter]);

  const activeContextLabel = authContext.hasEmpresa ? companyLabel : 'Sem contexto ativo';
  const canComposeMyFeed = canReadFeed && authContext.hasEmpresa && authContext.hasEstabelecimento;

  const loadFeeds = useCallback(
    async (showLoader = true) => {
      if (showLoader) {
        setIsLoading(true);
      }

      setErrorMessage(null);
      setMyFeedErrorMessage(null);

      if (!canReadFeed) {
        setFeedItems([]);
        setMyFeedItems([]);
        setIsLoading(false);
        return;
      }

      const [timelineResult, myFeedResult] = await Promise.allSettled([
        feedService.getStudentHome(20),
        feedService.getMyFeed(20),
      ]);

      if (timelineResult.status === 'fulfilled') {
        setFeedItems(timelineResult.value);
      } else {
        setFeedItems([]);
        setErrorMessage(
          timelineResult.reason instanceof Error
            ? timelineResult.reason.message
            : 'Nao foi possivel carregar a timeline do aluno.',
        );
      }

      if (myFeedResult.status === 'fulfilled') {
        setMyFeedItems(myFeedResult.value);
      } else {
        setMyFeedItems([]);
        setMyFeedErrorMessage(
          myFeedResult.reason instanceof Error
            ? myFeedResult.reason.message
            : 'Nao foi possivel carregar o seu feed no momento.',
        );
      }

      setIsLoading(false);
    },
    [canReadFeed],
  );

  useEffect(() => {
    loadFeeds();
  }, [loadFeeds]);

  function showReadOnlyMessage(title: string, message: string) {
    Alert.alert(title, message);
  }

  function handleMyFeedInfo() {
    showReadOnlyMessage(
      'Meu feed indisponivel',
      'O backend atual do aluno expõe apenas a leitura oficial da timeline. Publicacao de post ainda nao esta disponivel neste canal.',
    );
  }

  function handleComposerInfo() {
    showReadOnlyMessage(
      'Publicacao do aluno indisponivel',
      'O layout ja esta pronto para evolucao futura, mas o backend oficial desta fase ainda trabalha apenas com a timeline oficial somente leitura.',
    );
  }

  function handleActionPlaceholder(actionLabel: string) {
    showReadOnlyMessage(
      actionLabel,
      'A timeline do aluno continua em modo somente leitura. Engajamento social so entra quando o backend oficial publicar esse suporte.',
    );
  }

  function handleOpenDrawer() {
    navigation.dispatch(DrawerActions.openDrawer());
  }

  function handleNotificationsInfo() {
    showReadOnlyMessage(
      'Notificacoes em breve',
      'O topo da timeline ja esta preparado para notificacoes do aluno, mas esta fase ainda foca na timeline oficial conectada ao backend.',
    );
  }

  function handleChangeFilter() {
    const currentIndex = FEED_FILTERS.findIndex((item) => item.key === activeFilter);
    const nextIndex = (currentIndex + 1) % FEED_FILTERS.length;
    setActiveFilter(FEED_FILTERS[nextIndex]?.key ?? 'all');
  }

  function handleOpenMyFeedComposer() {
    if (!canReadFeed) {
      showReadOnlyMessage(
        'Leitura nao liberada',
        'Esta sessao ainda nao possui permissao para publicar no seu feed.',
      );
      return;
    }

    if (!authContext.hasEmpresa || !authContext.hasEstabelecimento) {
      showReadOnlyMessage(
        'Contexto obrigatorio',
        'Selecione uma empresa e uma unidade ativas antes de criar um novo post no seu feed.',
      );
      return;
    }

    setIsComposerVisible(true);
  }

  async function handleRefresh() {
    setIsRefreshing(true);

    try {
      const result = await refreshStudentContext();

      if (result.status === 'success' || result.status === 'degraded') {
        await loadFeeds(false);
      } else if (result.status === 'error') {
        setErrorMessage(result.message ?? 'Nao foi possivel atualizar a timeline no momento.');
      }
    } finally {
      setIsRefreshing(false);
    }
  }

  async function handlePublishMyFeedPost(payload: CreateStudentMyFeedPostPayload) {
    setIsPublishingMyFeedPost(true);

    try {
      const createdPost = await feedService.publishMyFeedPost(payload);

      setMyFeedItems((current) => [createdPost, ...current.filter((item) => item.id !== createdPost.id)]);
      setActiveTab('mine');
      setIsComposerVisible(false);
      await loadFeeds(false);
    } catch (error) {
      Alert.alert(
        'Publicacao indisponivel',
        error instanceof Error ? error.message : 'Nao foi possivel publicar o seu post agora.',
      );
    } finally {
      setIsPublishingMyFeedPost(false);
    }
  }

  async function handleSharePost(item: TimelinePost) {
    try {
      await Share.share({
        title: item.title,
        message: buildShareMessage(item),
      });
    } catch {
      Alert.alert('Compartilhamento', 'Nao foi possivel compartilhar esta publicacao agora.');
    }
  }

  function renderSchedulePost(item: TimelinePost) {
    return (
      <View style={styles.schedulePoster}>
        {item.imageUri ? <Image source={{ uri: item.imageUri }} style={styles.posterImage} /> : null}
        <View style={styles.posterShade} />
        <View style={styles.posterContent}>
          <Text style={styles.scheduleHeadline}>{item.title.toUpperCase()}</Text>
          <View style={styles.kickerPill}>
            <Text style={styles.kickerPillText}>{item.posterKicker}</Text>
          </View>

          <View style={styles.scheduleList}>
            {item.highlights.slice(0, 6).map((highlight, index) => (
              <View key={`${item.id}-highlight-${index + 1}`} style={styles.scheduleItem}>
                <View style={styles.scheduleTag}>
                  <Text style={styles.scheduleTagText}>{SCHEDULE_TAGS[index] ?? `${index + 1}`}</Text>
                </View>
                <View style={styles.scheduleTrack}>
                  <Text style={styles.scheduleTrackText}>{highlight.toUpperCase()}</Text>
                </View>
              </View>
            ))}
          </View>

          <View style={styles.posterFooter}>
            <Text style={styles.posterFooterText}>FOURFIT</Text>
            <Text style={styles.posterFooterAccent}>{item.accentLabel}</Text>
          </View>
        </View>
      </View>
    );
  }

  function renderBrandPost(item: TimelinePost) {
    return (
      <View style={styles.brandPoster}>
        <View style={styles.brandTexture} />
        {item.imageUri ? <Image source={{ uri: item.imageUri }} style={styles.brandImage} /> : null}
        <View style={styles.brandChip}>
          <Text style={styles.brandChipText}>{item.posterKicker}</Text>
        </View>
        <Text style={styles.brandHeadline}>{item.title}</Text>
        <Text style={styles.brandSubline}>{item.unitLabel}</Text>
      </View>
    );
  }

  function renderCommunityPost(item: TimelinePost) {
    return (
      <View style={styles.communityPoster}>
        {item.imageUri ? (
          <View style={styles.communityMediaFrame}>
            <Image source={{ uri: item.imageUri }} style={styles.communityMedia} />
          </View>
        ) : null}
        <View style={styles.communityBadge}>
          <Text style={styles.communityBadgeText}>{item.categoryLabel}</Text>
        </View>
        <Text style={styles.communityHeadline}>{item.title}</Text>
        <Text style={styles.communitySubline}>{item.companyLabel}</Text>
      </View>
    );
  }

  function renderPostVisual(item: TimelinePost) {
    if (item.tone === 'schedule') {
      return renderSchedulePost(item);
    }

    if (item.tone === 'brand') {
      return renderBrandPost(item);
    }

    return renderCommunityPost(item);
  }

  function renderMyFeedPost(item: StudentMyFeedPost) {
    return (
      <View key={`my-feed-${item.id}`} style={styles.myFeedPostCard}>
        <View style={styles.postHeader}>
          <View style={styles.identityRow}>
            <View style={styles.avatarFrame}>
              {studentAccount?.photoUrl ? (
                <Image source={{ uri: studentAccount.photoUrl }} style={styles.avatarImage} />
              ) : (
                <MaterialCommunityIcons name="account-outline" size={24} color={colors.textMuted} />
              )}
            </View>
            <View style={styles.identityText}>
              <Text style={styles.authorName}>{item.autorNome}</Text>
              <Text style={styles.publishedAt}>{formatFeedDate(item.dataPublicacao)}</Text>
            </View>
          </View>

          <View style={styles.feedBadge}>
            <Text style={styles.feedBadgeText}>{item.categoria}</Text>
          </View>
        </View>

        <View style={styles.postBody}>
          <Text style={styles.myFeedPostTitle}>{item.titulo}</Text>
          <Text style={styles.postCaption}>{item.conteudo}</Text>
        </View>

        {item.imagemUrl ? (
          <View style={styles.myFeedImageFrame}>
            <Image source={{ uri: item.imagemUrl }} style={styles.myFeedImage} />
          </View>
        ) : null}

        <View style={styles.metaRow}>
          <View style={styles.metaPill}>
            <MaterialCommunityIcons name="map-marker-outline" size={14} color={colors.textMuted} />
            <Text style={styles.metaPillText}>{item.estabelecimentoNomeFantasia || unitLabel}</Text>
          </View>
          <View style={styles.metaPill}>
            <MaterialCommunityIcons name="office-building-outline" size={14} color={colors.textMuted} />
            <Text style={styles.metaPillText}>{activeContextLabel}</Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <SafeAreaView edges={['top']} style={styles.heroSection}>
        <View style={styles.heroHeader}>
          <Pressable style={styles.heroButton} onPress={handleOpenDrawer}>
            <MaterialCommunityIcons name="menu" size={28} color={colors.heading} />
          </Pressable>

          <View style={styles.heroBrandBlock}>
            <Text style={styles.heroBrandText}>{headerBrand}</Text>
            <Text style={styles.heroUnitText}>{headerUnit}</Text>
          </View>

          <Pressable style={styles.heroButton} onPress={handleNotificationsInfo}>
            <MaterialCommunityIcons name="bell-outline" size={26} color={colors.heading} />
            <View style={styles.heroBellDot} />
          </Pressable>
        </View>
      </SafeAreaView>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.primary} />
        }
      >
        <View style={styles.topPanel}>
          <View style={styles.tabStrip}>
            <Pressable
              onPress={() => setActiveTab('news')}
              style={[styles.tabItem, activeTab === 'news' ? styles.tabItemActive : null]}
            >
              <Text style={[styles.tabText, activeTab === 'news' ? styles.tabTextActive : null]}>
                Feed de noticias
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setActiveTab('mine')}
              style={[styles.tabItem, activeTab === 'mine' ? styles.tabItemActive : null]}
            >
              <Text style={[styles.tabText, activeTab === 'mine' ? styles.tabTextActive : null]}>Meu feed</Text>
            </Pressable>
          </View>

          {activeTab === 'news' ? (
            <>
              <View style={styles.toolbarRow}>
                <View style={styles.readOnlyComposerShell}>
                  <Text style={styles.readOnlyComposerText}>
                    Timeline oficial da unidade combinando agenda, financeiro e comunicados.
                  </Text>
                </View>

                <Pressable style={styles.filterButton} onPress={handleChangeFilter}>
                  <MaterialCommunityIcons name="filter-outline" size={22} color={colors.heading} />
                </Pressable>
              </View>

              <View style={styles.filterHintRow}>
                <Text style={styles.filterHintLabel}>Filtro ativo</Text>
                <Text style={styles.filterHintValue}>{filterLabel}</Text>
              </View>
            </>
          ) : (
            <View style={styles.myFeedComposerPanel}>
              <Pressable
                style={[styles.composerShell, !canComposeMyFeed ? styles.composerShellDisabled : null]}
                onPress={handleOpenMyFeedComposer}
              >
                <Text style={styles.composerPlaceholder}>No que voce esta pensando?</Text>
                <View
                  style={[styles.composerSendButton, !canComposeMyFeed ? styles.composerSendButtonDisabled : null]}
                >
                  <MaterialCommunityIcons name="send-outline" size={22} color={colors.heading} />
                </View>
              </Pressable>
            </View>
          )}
        </View>

        {!authContext.hasEmpresa || !authContext.hasEstabelecimento ? (
          <FeedbackBanner
            title="Contexto incompleto"
            message="Empresa e unidade ativas sao obrigatorias para refletir corretamente a timeline oficial do aluno."
            tone="info"
          />
        ) : null}

        {!canReadFeed ? (
          <FeedbackBanner
            title="Leitura nao liberada"
            message="Esta sessao ainda nao possui permissao para consultar a timeline oficial do estabelecimento ativo."
            tone="info"
          />
        ) : null}

        {activeTab === 'news' && errorMessage ? (
          <FeedbackBanner title={resolveErrorTitle(errorMessage)} message={errorMessage} tone="error" />
        ) : null}

        {activeTab === 'mine' && myFeedErrorMessage ? (
          <FeedbackBanner title="Meu feed indisponivel" message={myFeedErrorMessage} tone="error" />
        ) : null}

        {activeTab === 'news' && canReadFeed && isLoading && !timelinePosts.length ? (
          <View style={styles.stateCard}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.stateTitle}>Carregando timeline</Text>
            <Text style={styles.stateText}>Buscando os itens oficiais da timeline da unidade ativa.</Text>
          </View>
        ) : null}

        {activeTab === 'news' && canReadFeed && !isLoading && errorMessage && !timelinePosts.length ? (
          <View style={styles.stateCard}>
            <MaterialCommunityIcons name="wifi-strength-alert-outline" size={28} color={colors.danger} />
            <Text style={styles.stateTitle}>Nao foi possivel carregar</Text>
            <Text style={styles.stateText}>
              Use o gesto de atualizar ou tente novamente quando a API estiver disponivel.
            </Text>
          </View>
        ) : null}

        {activeTab === 'news' && canReadFeed && !isLoading && !errorMessage && !visiblePosts.length ? (
          <View style={styles.emptyTimelineCard}>
            <View style={styles.emptyTimelineIcon}>
              <MaterialCommunityIcons name="message-processing-outline" size={44} color={colors.heading} />
            </View>
            <Text style={styles.emptyTimelineTitle}>A timeline da unidade ainda esta vazia</Text>
            <Text style={styles.emptyTimelineText}>{buildEmptyMessage(activeFilter)}</Text>
            <Pressable style={styles.emptyTimelineButton} onPress={handleRefresh}>
              <Text style={styles.emptyTimelineButtonText}>Atualizar timeline</Text>
            </Pressable>
          </View>
        ) : null}

        {activeTab === 'news' && visiblePosts.length ? (
          <View style={styles.timelineList}>
            {visiblePosts.map((item) => (
              <View key={item.id} style={styles.postShell}>
                <View style={styles.postHeader}>
                  <View style={styles.identityRow}>
                    <View style={styles.avatarFrame}>
                      <Image source={LOGO_SOURCE} style={styles.avatarImage} />
                    </View>
                    <View style={styles.identityText}>
                      <Text style={styles.authorName}>{item.author}</Text>
                      <Text style={styles.publishedAt}>{item.publishedAt}</Text>
                    </View>
                  </View>

                  <View style={styles.headerActions}>
                    <Pressable style={styles.headerActionButton} onPress={() => handleSharePost(item)}>
                      <MaterialCommunityIcons name="share-variant-outline" size={20} color={colors.heading} />
                    </Pressable>
                    <Pressable
                      style={styles.headerActionButton}
                      onPress={() => handleActionPlaceholder('Publicacao institucional')}
                    >
                      <MaterialCommunityIcons name="dots-vertical" size={20} color={colors.heading} />
                    </Pressable>
                  </View>
                </View>

                <View style={styles.postBody}>
                  <Text style={styles.postCaption}>{item.body}</Text>
                  {item.linkUrl ? <Text style={styles.postLink}>{item.linkUrl}</Text> : null}
                </View>

                {renderPostVisual(item)}

                <View style={styles.metaRow}>
                  <View style={styles.metaPill}>
                    <MaterialCommunityIcons name="map-marker-outline" size={14} color={colors.textMuted} />
                    <Text style={styles.metaPillText}>{item.unitLabel}</Text>
                  </View>
                  <View style={styles.metaPill}>
                    <MaterialCommunityIcons name="office-building-outline" size={14} color={colors.textMuted} />
                    <Text style={styles.metaPillText}>{activeContextLabel}</Text>
                  </View>
                </View>

                <View style={styles.socialRow}>
                  <Pressable style={styles.socialButton} onPress={() => handleActionPlaceholder('Curtidas')}>
                    <MaterialCommunityIcons name="thumb-up-outline" size={18} color={colors.textMuted} />
                    <Text style={styles.socialButtonText}>{item.engagement.likesLabel}</Text>
                  </Pressable>
                  <Pressable style={styles.socialButton} onPress={() => handleActionPlaceholder('Comentarios')}>
                    <MaterialCommunityIcons name="comment-outline" size={18} color={colors.textMuted} />
                    <Text style={styles.socialButtonText}>{item.engagement.commentsLabel}</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        ) : null}

        {activeTab === 'mine' && canReadFeed && isLoading && !myFeedItems.length ? (
          <View style={styles.stateCard}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.stateTitle}>Carregando seu feed</Text>
            <Text style={styles.stateText}>Buscando os posts que voce ja publicou na unidade ativa.</Text>
          </View>
        ) : null}

        {activeTab === 'mine' && canReadFeed && !isLoading && !myFeedErrorMessage && !myFeedItems.length ? (
          <View style={styles.myFeedEmptyCard}>
            <View style={styles.myFeedEmptyIcon}>
              <MaterialCommunityIcons name="message-reply-text-outline" size={44} color={colors.heading} />
            </View>
            <Text style={styles.myFeedEmptyTitle}>
              Voce ainda nao postou nada na sua timeline, use o botao acima para criar um novo post.
            </Text>
            <Text style={styles.myFeedEmptyText}>
              Esta Timeline esta vazia, mas voce pode contribuir com o primeiro post. Que tal?
            </Text>
            <Pressable
              style={[styles.myFeedPrimaryButton, !canComposeMyFeed ? styles.myFeedPrimaryButtonDisabled : null]}
              onPress={handleOpenMyFeedComposer}
            >
              <Text style={styles.myFeedPrimaryButtonText}>Criar seu primeiro post</Text>
            </Pressable>
          </View>
        ) : null}

        {activeTab === 'mine' && myFeedItems.length ? (
          <View style={styles.timelineList}>{myFeedItems.map(renderMyFeedPost)}</View>
        ) : null}
      </ScrollView>

      <MyFeedComposerModal
        visible={isComposerVisible}
        displayName={displayName}
        photoUrl={studentAccount?.photoUrl}
        isSubmitting={isPublishingMyFeedPost}
        onClose={() => setIsComposerVisible(false)}
        onSubmit={handlePublishMyFeedPost}
      />
    </View>
  );
}

const createStyles = (colors: AppThemeColors, isDark: boolean) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    heroSection: {
      backgroundColor: '#11191F',
      paddingHorizontal: 16,
      paddingBottom: 12,
    },
    heroHeader: {
      minHeight: 74,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
    },
    heroButton: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
    },
    heroBrandBlock: {
      flex: 1,
      gap: 4,
      alignItems: 'flex-start',
    },
    heroBrandText: {
      color: colors.accent,
      fontSize: 18,
      fontWeight: '900',
      letterSpacing: 0.5,
      textTransform: 'uppercase',
    },
    heroUnitText: {
      color: 'rgba(255,255,255,0.76)',
      fontSize: 12,
      fontWeight: '700',
    },
    heroBellDot: {
      position: 'absolute',
      top: 15,
      right: 16,
      width: 9,
      height: 9,
      borderRadius: 4.5,
      backgroundColor: colors.accent,
      borderWidth: 2,
      borderColor: colors.surface,
    },
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      paddingHorizontal: 12,
      paddingTop: 0,
      paddingBottom: 20,
      gap: 12,
    },
    topPanel: {
      borderBottomLeftRadius: 26,
      borderBottomRightRadius: 26,
      backgroundColor: colors.surfaceAlt,
      paddingHorizontal: 12,
      paddingTop: 12,
      paddingBottom: 14,
      gap: 12,
    },
    alertBanner: {
      minHeight: 58,
      borderRadius: 18,
      borderWidth: 1.4,
      borderColor: 'rgba(220, 38, 38, 0.65)',
      backgroundColor: colors.surface,
      paddingHorizontal: 14,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    alertBannerIcon: {
      width: 26,
      alignItems: 'center',
      justifyContent: 'center',
    },
    alertBannerText: {
      flex: 1,
      color: colors.danger,
      fontSize: 14,
      fontWeight: '800',
      lineHeight: 20,
    },
    tabStrip: {
      flexDirection: 'row',
      borderRadius: 22,
      overflow: 'hidden',
      backgroundColor: colors.surfaceSoft,
    },
    tabItem: {
      flex: 1,
      minHeight: 50,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surfaceSoft,
      paddingHorizontal: 12,
    },
    tabItemActive: {
      backgroundColor: colors.surface,
    },
    tabText: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '700',
    },
    tabTextActive: {
      color: colors.heading,
      fontWeight: '900',
    },
    toolbarRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    readOnlyComposerShell: {
      flex: 1,
      minHeight: 70,
      borderRadius: 22,
      borderWidth: 1.2,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      paddingHorizontal: 16,
      paddingVertical: 14,
      justifyContent: 'center',
    },
    readOnlyComposerText: {
      color: colors.text,
      fontSize: 14,
      lineHeight: 21,
      fontWeight: '600',
    },
    myFeedComposerPanel: {
      gap: 8,
    },
    composerShell: {
      flex: 1,
      minHeight: 70,
      borderRadius: 22,
      borderWidth: 1.2,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      paddingHorizontal: 16,
      paddingVertical: 12,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    composerShellDisabled: {
      opacity: 0.68,
    },
    composerPlaceholder: {
      flex: 1,
      color: colors.textMuted,
      fontSize: 15,
      fontWeight: '600',
    },
    composerSendButton: {
      width: 42,
      height: 42,
      borderRadius: 14,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    composerSendButtonDisabled: {
      backgroundColor: colors.surfaceSoft,
    },
    filterButton: {
      width: 52,
      height: 52,
      borderRadius: 16,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    filterHintRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 4,
    },
    filterHintLabel: {
      color: colors.textMuted,
      fontSize: 12,
      fontWeight: '700',
      textTransform: 'uppercase',
    },
    filterHintValue: {
      color: colors.heading,
      fontSize: 13,
      fontWeight: '900',
    },
    stateCard: {
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      padding: 18,
      gap: 8,
      alignItems: 'center',
    },
    stateTitle: {
      color: colors.heading,
      fontSize: 17,
      fontWeight: '800',
      textAlign: 'center',
    },
    stateText: {
      color: colors.textMuted,
      fontSize: 13,
      lineHeight: 20,
      textAlign: 'center',
      fontWeight: '600',
    },
    timelineList: {
      gap: 16,
    },
    emptyTimelineCard: {
      borderRadius: 24,
      backgroundColor: colors.surface,
      paddingHorizontal: 22,
      paddingVertical: 28,
      alignItems: 'center',
      gap: 16,
    },
    emptyTimelineIcon: {
      width: 92,
      height: 92,
      borderRadius: 46,
      backgroundColor: colors.surfaceSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyTimelineTitle: {
      color: colors.heading,
      fontSize: 19,
      lineHeight: 28,
      fontWeight: '900',
      textAlign: 'center',
    },
    emptyTimelineText: {
      color: colors.textMuted,
      fontSize: 15,
      lineHeight: 26,
      fontWeight: '500',
      textAlign: 'center',
    },
    emptyTimelineButton: {
      width: '100%',
      minHeight: 58,
      borderRadius: 20,
      backgroundColor: '#FFF167',
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 18,
    },
    emptyTimelineButtonText: {
      color: '#20211A',
      fontSize: 17,
      fontWeight: '900',
    },
    myFeedEmptyCard: {
      borderRadius: 24,
      backgroundColor: colors.surface,
      paddingHorizontal: 22,
      paddingTop: 28,
      paddingBottom: 26,
      alignItems: 'center',
      gap: 16,
    },
    myFeedEmptyIcon: {
      width: 92,
      height: 92,
      borderRadius: 46,
      backgroundColor: '#485245',
      alignItems: 'center',
      justifyContent: 'center',
    },
    myFeedEmptyTitle: {
      color: colors.heading,
      fontSize: 18,
      lineHeight: 30,
      fontWeight: '900',
      textAlign: 'center',
    },
    myFeedEmptyText: {
      color: colors.textMuted,
      fontSize: 15,
      lineHeight: 26,
      textAlign: 'center',
    },
    myFeedPrimaryButton: {
      width: '100%',
      minHeight: 58,
      borderRadius: 20,
      backgroundColor: '#FFF167',
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 18,
      marginTop: 6,
    },
    myFeedPrimaryButtonDisabled: {
      opacity: 0.68,
    },
    myFeedPrimaryButtonText: {
      color: '#20211A',
      fontSize: 17,
      fontWeight: '900',
    },
    postShell: {
      paddingTop: 4,
      gap: 10,
    },
    myFeedPostCard: {
      borderRadius: 22,
      backgroundColor: colors.surface,
      padding: 18,
      gap: 12,
    },
    postHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: 12,
    },
    identityRow: {
      flexDirection: 'row',
      flex: 1,
      gap: 10,
      alignItems: 'center',
    },
    avatarFrame: {
      width: 48,
      height: 48,
      borderRadius: 12,
      overflow: 'hidden',
      backgroundColor: colors.surfaceSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarImage: {
      width: '100%',
      height: '100%',
      resizeMode: 'cover',
    },
    identityText: {
      flex: 1,
      gap: 4,
    },
    authorName: {
      color: colors.heading,
      fontSize: 16,
      fontWeight: '900',
    },
    publishedAt: {
      color: colors.text,
      fontSize: 12,
      fontWeight: '600',
    },
    feedBadge: {
      alignSelf: 'flex-start',
      borderRadius: 999,
      backgroundColor: colors.surfaceSoft,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    feedBadgeText: {
      color: colors.heading,
      fontSize: 11,
      fontWeight: '900',
      textTransform: 'uppercase',
    },
    headerActions: {
      flexDirection: 'row',
      gap: 8,
    },
    headerActionButton: {
      width: 48,
      height: 48,
      borderRadius: 14,
      backgroundColor: colors.surfaceSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    postBody: {
      gap: 8,
    },
    postCaption: {
      color: colors.text,
      fontSize: 14,
      lineHeight: 21,
      fontWeight: '600',
    },
    myFeedPostTitle: {
      color: colors.heading,
      fontSize: 16,
      fontWeight: '900',
    },
    postLink: {
      color: colors.primary,
      fontSize: 13,
      lineHeight: 20,
      textDecorationLine: 'underline',
      fontWeight: '600',
    },
    myFeedImageFrame: {
      borderRadius: 18,
      overflow: 'hidden',
      backgroundColor: colors.surfaceSoft,
    },
    myFeedImage: {
      width: '100%',
      aspectRatio: 1.2,
      resizeMode: 'cover',
    },
    schedulePoster: {
      minHeight: 500,
      borderRadius: 22,
      overflow: 'hidden',
      backgroundColor: '#0F172A',
    },
    posterImage: {
      ...StyleSheet.absoluteFillObject,
      opacity: 0.32,
    },
    posterShade: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(17, 24, 39, 0.70)',
    },
    posterContent: {
      flex: 1,
      paddingHorizontal: 18,
      paddingTop: 20,
      paddingBottom: 16,
    },
    scheduleHeadline: {
      color: colors.white,
      fontSize: 42,
      lineHeight: 44,
      fontWeight: '900',
      letterSpacing: 0.4,
    },
    kickerPill: {
      alignSelf: 'flex-start',
      marginTop: 8,
      borderRadius: 12,
      backgroundColor: colors.accent,
      paddingHorizontal: 14,
      paddingVertical: 8,
    },
    kickerPillText: {
      color: '#111827',
      fontSize: 22,
      fontWeight: '900',
    },
    scheduleList: {
      gap: 12,
      marginTop: 20,
    },
    scheduleItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    scheduleTag: {
      width: 64,
      borderRadius: 14,
      backgroundColor: colors.accent,
      paddingVertical: 10,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: colors.black,
      shadowOpacity: isDark ? 0.25 : 0.12,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 4 },
      elevation: 4,
    },
    scheduleTagText: {
      color: '#111827',
      fontSize: 18,
      fontWeight: '900',
    },
    scheduleTrack: {
      flex: 1,
      borderRadius: 999,
      borderWidth: 1.2,
      borderColor: 'rgba(249, 115, 22, 0.55)',
      backgroundColor: 'rgba(17, 24, 39, 0.46)',
      paddingHorizontal: 18,
      paddingVertical: 12,
    },
    scheduleTrackText: {
      color: colors.white,
      fontSize: 18,
      fontWeight: '900',
    },
    posterFooter: {
      marginTop: 'auto',
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: 4,
    },
    posterFooterText: {
      color: colors.white,
      fontSize: 30,
      fontWeight: '900',
    },
    posterFooterAccent: {
      color: colors.accent,
      fontSize: 30,
      fontWeight: '900',
    },
    brandPoster: {
      minHeight: 340,
      borderRadius: 22,
      overflow: 'hidden',
      backgroundColor: colors.accent,
      paddingHorizontal: 18,
      paddingVertical: 20,
      justifyContent: 'flex-end',
    },
    brandTexture: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(255,255,255,0.08)',
    },
    brandImage: {
      ...StyleSheet.absoluteFillObject,
      opacity: 0.16,
    },
    brandChip: {
      position: 'absolute',
      top: 18,
      left: 18,
      borderRadius: 16,
      backgroundColor: '#34C759',
      paddingHorizontal: 16,
      paddingVertical: 8,
    },
    brandChipText: {
      color: '#111827',
      fontSize: 16,
      fontWeight: '900',
      textTransform: 'uppercase',
    },
    brandHeadline: {
      color: '#0F172A',
      fontSize: 34,
      lineHeight: 36,
      fontWeight: '900',
      marginTop: 20,
    },
    brandSubline: {
      color: '#162641',
      fontSize: 15,
      lineHeight: 21,
      marginTop: 8,
      fontWeight: '700',
    },
    communityPoster: {
      borderRadius: 22,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: 'hidden',
      padding: 14,
      gap: 10,
    },
    communityMediaFrame: {
      width: '100%',
      height: 230,
      borderRadius: 18,
      overflow: 'hidden',
      backgroundColor: colors.surfaceSoft,
    },
    communityMedia: {
      width: '100%',
      height: '100%',
      resizeMode: 'cover',
    },
    communityBadge: {
      alignSelf: 'flex-start',
      borderRadius: 999,
      backgroundColor: colors.surfaceSoft,
      paddingHorizontal: 12,
      paddingVertical: 6,
    },
    communityBadgeText: {
      color: colors.primary,
      fontSize: 11,
      fontWeight: '900',
      textTransform: 'uppercase',
    },
    communityHeadline: {
      color: colors.heading,
      fontSize: 20,
      lineHeight: 24,
      fontWeight: '900',
    },
    communitySubline: {
      color: colors.textMuted,
      fontSize: 13,
      lineHeight: 20,
      fontWeight: '600',
    },
    metaRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    metaPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      borderRadius: 999,
      backgroundColor: colors.surfaceSoft,
      paddingHorizontal: 10,
      paddingVertical: 7,
    },
    metaPillText: {
      color: colors.textMuted,
      fontSize: 12,
      fontWeight: '700',
      flexShrink: 1,
    },
    socialRow: {
      flexDirection: 'row',
      gap: 10,
    },
    socialButton: {
      flex: 1,
      minHeight: 46,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      gap: 8,
    },
    socialButtonText: {
      color: colors.textMuted,
      fontSize: 13,
      fontWeight: '700',
      textAlign: 'center',
    },
  });
