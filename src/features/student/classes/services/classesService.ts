import { API_ENDPOINTS } from '../../../../core/api/endpoints';
import { extractApiErrorMessage } from '../../../../core/api/errors';
import { api } from '../../../../core/api/client';
import type { StudentCheckin, StudentClass, StudentClassDetail, StudentReservation } from '../types/classes';

export const classesService = {
  async getClasses(dataAula?: string) {
    try {
      const response = await api.get<StudentClass[]>(API_ENDPOINTS.classes.list, {
        params: dataAula ? { dataAula } : undefined,
      });

      return response.data;
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Nao foi possivel concluir a operacao no momento.'));
    }
  },

  async getClassDetail(classId: number) {
    try {
      const response = await api.get<StudentClassDetail>(`${API_ENDPOINTS.classes.detail}/${classId}`);

      return response.data;
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Nao foi possivel carregar o detalhe da aula no momento.'));
    }
  },

  async getReservations() {
    try {
      const response = await api.get<StudentReservation[]>(API_ENDPOINTS.classes.myReservations);

      return response.data;
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Nao foi possivel concluir a operacao no momento.'));
    }
  },

  async reserveClass(turmaAulaId: number, observacao?: string) {
    try {
      const response = await api.post(API_ENDPOINTS.classes.reserveStudent, {
        turmaAulaId,
        observacao,
      });

      return response.data;
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Nao foi possivel concluir a operacao no momento.'));
    }
  },

  async cancelReservation(reservaId: number) {
    try {
      const response = await api.delete(`${API_ENDPOINTS.classes.cancelStudentReservation}/${reservaId}`);
      return response.data;
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Nao foi possivel concluir a operacao no momento.'));
    }
  },

  async getMyHistory(dataInicial?: string) {
    try {
      const response = await api.get<StudentCheckin[]>(API_ENDPOINTS.classes.myHistory, {
        params: dataInicial ? { dataInicial } : undefined,
      });

      return response.data;
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Nao foi possivel concluir a operacao no momento.'));
    }
  },

  async registerCheckin(payload: {
    turmaAulaId?: number;
    reservaAulaId?: number;
    origem?: string;
    observacao?: string;
  }) {
    try {
      const response = await api.post(API_ENDPOINTS.classes.registerCheckin, {
        turmaAulaId: payload.turmaAulaId,
        reservaAulaId: payload.reservaAulaId,
        origem: payload.origem ?? 'Aula',
        observacao: payload.observacao,
      });

      return response.data;
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Nao foi possivel concluir a operacao no momento.'));
    }
  },
};
