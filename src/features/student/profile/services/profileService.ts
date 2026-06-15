import { API_ENDPOINTS } from '../../../../core/api/endpoints';
import { extractApiErrorMessage, isNotFoundError } from '../../../../core/api/errors';
import { api } from '../../../../core/api/client';
import type { StudentProfile, StudentProfilePayload } from '../types/profile';

type ProfileResponse = {
  id: number;
  userId: string;
  nome?: string;
  ultimoNome?: string;
  email?: string;
  roleId?: string;
  roles?: string[];
  enderecoId?: number;
  endereco?: string;
  numero?: number;
  bairro?: string;
  cidade?: string;
  estado?: string;
  generoId?: number;
  genero?: string;
};

function normalizeProfile(data: ProfileResponse): StudentProfile {
  return {
    id: data.id ?? 0,
    userId: data.userId ?? '',
    primeiroNome: data.nome ?? '',
    ultimoNome: data.ultimoNome ?? '',
    email: data.email ?? '',
    roleId: data.roleId ?? '',
    roles: data.roles ?? [],
    enderecoId: data.enderecoId ?? 0,
    endereco: data.endereco ?? '',
    numero: data.numero ?? 0,
    bairro: data.bairro ?? '',
    cidade: data.cidade ?? '',
    estado: data.estado ?? '',
    generoId: data.generoId ?? 0,
    genero: data.genero ?? '',
  };
}

export const profileService = {
  async getProfileByEmail(email: string) {
    try {
      const response = await api.get<ProfileResponse>(API_ENDPOINTS.profile.list, {
        params: { email },
      });

      return normalizeProfile(response.data);
    } catch (error) {
      if (isNotFoundError(error)) {
        return null;
      }

      throw new Error(extractApiErrorMessage(error, 'Nao foi possivel concluir a operacao no perfil.'));
    }
  },

  async createProfile(payload: StudentProfilePayload) {
    try {
      const response = await api.post(API_ENDPOINTS.profile.create, payload);
      return response.data;
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Nao foi possivel concluir a operacao no perfil.'));
    }
  },

  async updateProfile(payload: StudentProfilePayload) {
    try {
      const response = await api.put(API_ENDPOINTS.profile.update, payload);
      return response.data;
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Nao foi possivel concluir a operacao no perfil.'));
    }
  },
};
