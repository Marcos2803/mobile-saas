import type { StudentTimelineItem } from '../types/feed';

export type TimelineVisualCategory = 'Cronograma' | 'Campanha' | 'Comunicado';
export type TimelineVisualTone = 'schedule' | 'brand' | 'community';

export type TimelineVisualPost = {
  id: string;
  author: string;
  publishedAt: string;
  title: string;
  body: string;
  linkUrl?: string;
  categoryLabel: TimelineVisualCategory;
  tone: TimelineVisualTone;
  imageUri?: string;
  unitLabel: string;
  companyLabel: string;
  highlights: string[];
  accentLabel: string;
  posterKicker: string;
  engagement: {
    likesLabel: string;
    commentsLabel: string;
  };
};

export type TimelinePreviewItem = {
  id: string;
  title: string;
  body: string;
  author: string;
  publishedAt: string;
  categoryLabel: TimelineVisualCategory;
  unitLabel: string;
  companyLabel: string;
};

type TimelineMapperOptions = {
  fallbackUnitLabel: string;
  fallbackCompanyLabel: string;
};

function asRecord(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, unknown>;
}

function normalizeString(value: unknown) {
  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

function readString(record: Record<string, unknown> | null, keys: string[]) {
  if (!record) {
    return undefined;
  }

  for (const key of keys) {
    const value = normalizeString(record[key]);

    if (value) {
      return value;
    }
  }

  return undefined;
}

function readStringArray(record: Record<string, unknown> | null, keys: string[]) {
  if (!record) {
    return [];
  }

  for (const key of keys) {
    const value = record[key];

    if (Array.isArray(value)) {
      const parsed = value.map((item) => normalizeString(item)).filter(Boolean) as string[];

      if (parsed.length) {
        return parsed;
      }
    }

    const stringValue = normalizeString(value);

    if (stringValue) {
      return stringValue
        .split(/\r?\n|[;|•]/)
        .map((item) => item.trim())
        .filter(Boolean);
    }
  }

  return [];
}

function extractFirstUrl(content?: string) {
  const safeContent = content || '';
  const match = safeContent.match(/https?:\/\/\S+/i);
  return match?.[0];
}

function removeUrlFromContent(content: string, url?: string) {
  if (!url) {
    return content;
  }

  return content.replace(url, '').replace(/\s{2,}/g, ' ').trim();
}

export function formatTimelineDate(value?: string | null) {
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

function buildHighlightsFromText(content: string, title: string) {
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

function normalizeCategoryValue(value?: string | null) {
  const normalized = normalizeString(value);

  return normalized
    ?.normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function resolveDisplaySourceLabel(value?: string | null) {
  const normalized = normalizeCategoryValue(value);

  if (!normalized) {
    return 'Equipe FourFit';
  }

  if (normalized.includes('feed')) {
    return 'Equipe FourFit';
  }

  if (normalized.includes('reserva')) {
    return 'Reserva FourFit';
  }

  if (normalized.includes('checkin')) {
    return 'Check-in FourFit';
  }

  if (normalized.includes('mensal')) {
    return 'Financeiro FourFit';
  }

  if (normalized.includes('contrato')) {
    return 'Contrato FourFit';
  }

  if (normalized.includes('turma') || normalized.includes('aula')) {
    return 'Agenda FourFit';
  }

  const cleaned = (normalizeString(value) || '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim();
  return cleaned || 'Equipe FourFit';
}

function resolveCategory(item: StudentTimelineItem, payload: Record<string, unknown> | null): TimelineVisualCategory {
  const candidates = [
    readString(payload, ['categoria', 'category', 'tipo', 'origem', 'displayCategory']),
    item.categoria,
    item.tipo,
    item.origem,
    item.tipoExibicao,
    item.subtitulo,
  ]
    .map((value) => normalizeCategoryValue(value))
    .filter(Boolean) as string[];

  if (
    candidates.some((value) =>
      ['campanha', 'evento', 'aviso', 'promoc', 'desafio', 'comercial'].some((token) => value.includes(token)),
    )
  ) {
    return 'Campanha';
  }

  if (
    candidates.some((value) =>
      ['cronograma', 'agenda', 'turma', 'aula', 'reserva', 'checkin', 'mensal', 'contrato'].some((token) =>
        value.includes(token),
      ),
    )
  ) {
    return 'Cronograma';
  }

  return 'Comunicado';
}

function resolveTone(
  item: StudentTimelineItem,
  categoryLabel: TimelineVisualCategory,
  payload: Record<string, unknown> | null,
): TimelineVisualTone {
  const explicit = normalizeCategoryValue(
    readString(payload, ['tone', 'displayTone', 'timelineTone', 'tipoExibicao']) || item.tipoExibicao,
  );

  if (explicit === 'schedule' || explicit === 'brand' || explicit === 'community') {
    return explicit;
  }

  if (categoryLabel === 'Cronograma') {
    return 'schedule';
  }

  if (categoryLabel === 'Campanha') {
    return 'brand';
  }

  return 'community';
}

function resolveTitle(item: StudentTimelineItem, payload: Record<string, unknown> | null) {
  return (
    normalizeString(item.titulo) ||
    readString(payload, ['titulo', 'title']) ||
    normalizeString(item.subtitulo) ||
    normalizeString(item.resumo) ||
    'Publicacao institucional'
  );
}

function resolveContent(item: StudentTimelineItem, payload: Record<string, unknown> | null) {
  return (
    normalizeString(item.resumo) ||
    readString(payload, ['resumo', 'summary']) ||
    normalizeString(item.conteudo) ||
    normalizeString(item.subtitulo) ||
    normalizeString(item.titulo) ||
    'Publicacao institucional'
  );
}

function resolveAuthor(item: StudentTimelineItem, payload: Record<string, unknown> | null) {
  return (
    readString(payload, ['autorNome', 'authorName', 'autor', 'author']) ||
    normalizeString(item.autorNome) ||
    resolveDisplaySourceLabel(item.origem || item.tipo)
  );
}

function resolveUnitLabel(
  item: StudentTimelineItem,
  payload: Record<string, unknown> | null,
  fallbackUnitLabel: string,
) {
  return (
    readString(payload, ['estabelecimentoNomeFantasia', 'unitLabel', 'unidade']) ||
    normalizeString(item.estabelecimentoNomeFantasia) ||
    fallbackUnitLabel
  );
}

function resolveCompanyLabel(
  item: StudentTimelineItem,
  payload: Record<string, unknown> | null,
  fallbackCompanyLabel: string,
) {
  return (
    readString(payload, ['empresaNomeFantasia', 'companyLabel', 'empresa']) ||
    normalizeString(item.empresaNomeFantasia) ||
    fallbackCompanyLabel
  );
}

function resolvePosterKicker(
  categoryLabel: TimelineVisualCategory,
  payload: Record<string, unknown> | null,
) {
  const explicit = readString(payload, ['posterKicker', 'kicker', 'subtag']);

  if (explicit) {
    return explicit;
  }

  if (categoryLabel === 'Cronograma') {
    return 'DA SEMANA';
  }

  if (categoryLabel === 'Campanha') {
    return 'EM DESTAQUE';
  }

  return 'DA UNIDADE';
}

function resolveImageUri(item: StudentTimelineItem, payload: Record<string, unknown> | null) {
  return (
    normalizeString(item.imagemUrl) ||
    normalizeString(item.imagemThumbnailUrl) ||
    readString(payload, ['imagemUrl', 'imageUrl', 'imagemThumbnailUrl', 'imageThumbnailUrl'])
  );
}

function resolveLinkUrl(item: StudentTimelineItem, payload: Record<string, unknown> | null, content: string) {
  return (
    normalizeString(item.linkUrl) ||
    normalizeString(item.acaoPrimaria?.url) ||
    readString(payload, ['linkUrl', 'url']) ||
    extractFirstUrl(content)
  );
}

function resolveHighlights(
  item: StudentTimelineItem,
  payload: Record<string, unknown> | null,
  title: string,
  cleanedContent: string,
) {
  const explicit = readStringArray(payload, ['highlights', 'destaques', 'items']);

  if (explicit.length) {
    return explicit.slice(0, 6);
  }

  return buildHighlightsFromText(
    cleanedContent || normalizeString(item.subtitulo) || normalizeString(item.resumo) || '',
    title,
  );
}

function resolvePublishedAt(item: StudentTimelineItem) {
  return formatTimelineDate(item.dataPublicacao || item.dataOrdenacao || item.dataEvento);
}

export function mapTimelineItemToVisualPost(
  item: StudentTimelineItem,
  options: TimelineMapperOptions,
): TimelineVisualPost {
  const payload = asRecord(item.payloadResumo);
  const categoryLabel = resolveCategory(item, payload);
  const title = resolveTitle(item, payload);
  const rawContent = resolveContent(item, payload);
  const linkUrl = resolveLinkUrl(item, payload, rawContent);
  const cleanedContent = removeUrlFromContent(rawContent, linkUrl);
  const unitLabel = resolveUnitLabel(item, payload, options.fallbackUnitLabel);
  const companyLabel = resolveCompanyLabel(item, payload, options.fallbackCompanyLabel);

  return {
    id: String(item.id),
    author: resolveAuthor(item, payload),
    publishedAt: resolvePublishedAt(item),
    title,
    body: buildBodyText(cleanedContent, title),
    linkUrl,
    categoryLabel,
    tone: resolveTone(item, categoryLabel, payload),
    imageUri: resolveImageUri(item, payload),
    unitLabel,
    companyLabel,
    highlights: resolveHighlights(item, payload, title, cleanedContent),
    accentLabel: buildAccentLabel(
      readString(payload, ['accentLabel', 'accent']) || unitLabel || options.fallbackUnitLabel,
    ),
    posterKicker: resolvePosterKicker(categoryLabel, payload),
    engagement: {
      likesLabel: 'Curtidas em breve',
      commentsLabel: 'Comentarios em breve',
    },
  };
}

export function mapTimelineItemToPreviewItem(
  item: StudentTimelineItem,
  options: TimelineMapperOptions,
): TimelinePreviewItem {
  const visualPost = mapTimelineItemToVisualPost(item, options);

  return {
    id: visualPost.id,
    title: visualPost.title,
    body: visualPost.body,
    author: visualPost.author,
    publishedAt: visualPost.publishedAt,
    categoryLabel: visualPost.categoryLabel,
    unitLabel: visualPost.unitLabel,
    companyLabel: visualPost.companyLabel,
  };
}
