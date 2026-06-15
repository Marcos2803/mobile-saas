import { API_ENDPOINTS } from '../../../../core/api/endpoints';
import { extractApiErrorMessage } from '../../../../core/api/errors';
import { api } from '../../../../core/api/client';
import type {
  CreateStudentMyFeedPostPayload,
  StudentMyFeedPost,
  StudentTimelineItem,
} from '../types/feed';

type StudentMyFeedPostResponse = {
  Id?: number;
  EmpresaId?: number;
  EstabelecimentoId?: number;
  EstabelecimentoNomeFantasia?: string;
  Categoria?: string;
  Titulo?: string;
  Conteudo?: string;
  AutorNome?: string;
  ImagemUrl?: string | null;
  DataPublicacao?: string;
  id?: number;
  empresaId?: number;
  estabelecimentoId?: number;
  estabelecimentoNomeFantasia?: string;
  categoria?: string;
  titulo?: string;
  conteudo?: string;
  autorNome?: string;
  imagemUrl?: string | null;
  dataPublicacao?: string;
};

type PublishMyFeedResponse = {
  message?: string;
  data?: StudentMyFeedPostResponse;
};

function normalizeMyFeedPost(data: StudentMyFeedPostResponse): StudentMyFeedPost {
  return {
    id: data.id ?? data.Id ?? 0,
    empresaId: data.empresaId ?? data.EmpresaId ?? 0,
    estabelecimentoId: data.estabelecimentoId ?? data.EstabelecimentoId ?? 0,
    estabelecimentoNomeFantasia:
      data.estabelecimentoNomeFantasia ?? data.EstabelecimentoNomeFantasia ?? '',
    categoria: data.categoria ?? data.Categoria ?? 'Comunicado',
    titulo: data.titulo ?? data.Titulo ?? '',
    conteudo: data.conteudo ?? data.Conteudo ?? '',
    autorNome: data.autorNome ?? data.AutorNome ?? '',
    imagemUrl: data.imagemUrl ?? data.ImagemUrl ?? null,
    dataPublicacao: data.dataPublicacao ?? data.DataPublicacao ?? '',
  };
}

export const feedService = {
  async getStudentHome(limit = 5) {
    try {
      const response = await api.get<StudentTimelineItem[]>(API_ENDPOINTS.timeline.studentHome, {
        params: { limit },
      });

      return response.data;
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Nao foi possivel carregar a timeline do aluno no momento.'));
    }
  },

  async getMyFeed(limit = 20) {
    try {
      const response = await api.get<StudentMyFeedPostResponse[]>(API_ENDPOINTS.feed.myFeed, {
        params: { limit },
      });

      return response.data.map(normalizeMyFeedPost);
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Nao foi possivel carregar o seu feed no momento.'));
    }
  },

  async publishMyFeedPost(payload: CreateStudentMyFeedPostPayload) {
    try {
      const response = await api.post<PublishMyFeedResponse>(API_ENDPOINTS.feed.publishMyFeed, payload);
      if (!response.data?.data) {
        throw new Error('A API nao retornou o post publicado.');
      }

      return normalizeMyFeedPost(response.data.data);
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Nao foi possivel publicar o seu post agora.'));
    }
  },
};
