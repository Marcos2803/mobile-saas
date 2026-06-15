export type StudentTimelineAction = {
  label?: string | null;
  tipo?: string | null;
  url?: string | null;
  route?: string | null;
  payload?: Record<string, unknown> | null;
};

export type StudentTimelinePayloadSummary = Record<string, unknown>;

export type StudentTimelineItem = {
  id: number | string;
  tipo?: string | null;
  origem?: string | null;
  origemId?: number | string | null;
  empresaId?: number | null;
  estabelecimentoId?: number | null;
  titulo?: string | null;
  subtitulo?: string | null;
  resumo?: string | null;
  conteudo?: string | null;
  imagemUrl?: string | null;
  imagemThumbnailUrl?: string | null;
  linkUrl?: string | null;
  prioridade?: string | number | null;
  dataEvento?: string | null;
  dataPublicacao?: string | null;
  dataOrdenacao?: string | null;
  acaoPrimaria?: StudentTimelineAction | null;
  acaoSecundaria?: StudentTimelineAction | null;
  payloadResumo?: StudentTimelinePayloadSummary | null;
  isRead?: boolean | null;
  relevancia?: number | null;

  // Campos residuais possiveis quando a timeline composta carregar eventos editoriais.
  categoria?: string | null;
  autorNome?: string | null;
  estabelecimentoNomeFantasia?: string | null;
  empresaNomeFantasia?: string | null;
  tipoExibicao?: string | null;
};

export type StudentMyFeedPost = {
  id: number;
  empresaId: number;
  estabelecimentoId: number;
  estabelecimentoNomeFantasia: string;
  categoria: string;
  titulo: string;
  conteudo: string;
  autorNome: string;
  imagemUrl?: string | null;
  dataPublicacao: string;
};

export type CreateStudentMyFeedPostPayload = {
  conteudo: string;
  imagemUrl?: string | null;
};
