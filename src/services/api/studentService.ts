import { API_ENDPOINTS } from '../../core/api/endpoints';
import { extractApiErrorMessage, isNotFoundError } from '../../core/api/errors';
import { api, COOKIE_SESSION_TOKEN } from '../../core/api/client';

type StudentAccountResponse = {
  Id?: number;
  NomeCliente?: string;
  Contato?: string;
  Email?: string;
  UserId?: string;
  EmpresaId?: number;
  EstabelecimentoId?: number;
  EstabelecimentoNomeFantasia?: string;
  ClienteSistemaNomeFantasia?: string;
  Cidade?: string;
  Estado?: string;
  id?: number;
  nomeCliente?: string;
  contato?: string;
  email?: string;
  userId?: string;
  empresaId?: number;
  estabelecimentoId?: number;
  estabelecimentoNomeFantasia?: string;
  clienteSistemaNomeFantasia?: string;
  cidade?: string;
  estado?: string;
  photoUrl?: string;
  PhotoUrl?: string;
  FotoUrl?: string;
  FotoPerfilUrl?: string;
  ProfilePhotoUrl?: string;
  fotoUrl?: string;
  fotoPerfilUrl?: string;
  profilePhotoUrl?: string;
};

export type StudentAccount = {
  id: number;
  nomeCliente: string;
  contato: string;
  email: string;
  userId: string;
  empresaId: number;
  estabelecimentoId: number;
  estabelecimentoNomeFantasia: string;
  clienteSistemaNomeFantasia: string;
  cidade: string;
  estado: string;
  photoUrl?: string;
};

function normalizeStudentAccount(data: StudentAccountResponse): StudentAccount {
  return {
    id: data.id ?? data.Id ?? 0,
    nomeCliente: data.nomeCliente ?? data.NomeCliente ?? '',
    contato: data.contato ?? data.Contato ?? '',
    email: data.email ?? data.Email ?? '',
    userId: data.userId ?? data.UserId ?? '',
    empresaId: data.empresaId ?? data.EmpresaId ?? 0,
    estabelecimentoId: data.estabelecimentoId ?? data.EstabelecimentoId ?? 0,
    estabelecimentoNomeFantasia: data.estabelecimentoNomeFantasia ?? data.EstabelecimentoNomeFantasia ?? '',
    clienteSistemaNomeFantasia:
      data.clienteSistemaNomeFantasia ?? data.ClienteSistemaNomeFantasia ?? '',
    cidade: data.cidade ?? data.Cidade ?? '',
    estado: data.estado ?? data.Estado ?? '',
    photoUrl:
      data.photoUrl ??
      data.PhotoUrl ??
      data.fotoUrl ??
      data.FotoUrl ??
      data.fotoPerfilUrl ??
      data.FotoPerfilUrl ??
      data.profilePhotoUrl ??
      data.ProfilePhotoUrl,
  };
}

export const studentService = {
  async getStudentAccount(userId: string, email: string, token?: string | null) {
    try {
      const response = await api.get<StudentAccountResponse>(API_ENDPOINTS.student.accountByUser, {
        headers:
          token && token !== COOKIE_SESSION_TOKEN
            ? { Authorization: `Bearer ${token}` }
            : undefined,
      });

      return normalizeStudentAccount(response.data);
    } catch (error) {
      if (isNotFoundError(error)) {
        return null;
      }

      throw new Error(
        `Falha em ${API_ENDPOINTS.student.accountByUser}: ${extractApiErrorMessage(
          error,
          'Nao foi possivel carregar o cadastro do aluno.',
        )}`,
      );
    }
  },
};
