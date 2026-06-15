import { API_ENDPOINTS } from '../../../core/api/endpoints';
import { extractApiErrorMessage } from '../../../core/api/errors';
import { api } from '../../../core/api/client';
import { type AdhereVisitorPayload, type VisitorPlan, type VisitorUnit } from '../types/visitor';

type VisitorPlanResponse = {
  Id?: number;
  Nome?: string;
  Descricao?: string;
  ValorBase?: number;
  DuracaoMeses?: number;
  LimiteAulasSemana?: number;
  AcessoLivre?: boolean;
  Ativo?: boolean;
  id?: number;
  nome?: string;
  descricao?: string;
  valorBase?: number;
  duracaoMeses?: number;
  limiteAulasSemana?: number;
  acessoLivre?: boolean;
  ativo?: boolean;
};

type VisitorUnitResponse = {
  Id?: number;
  NomeFantasia?: string;
  Cidade?: string;
  Estado?: string;
  Descricao?: string;
  id?: number;
  nomeFantasia?: string;
  cidade?: string;
  estado?: string;
  descricao?: string;
};

function normalizePlan(data: VisitorPlanResponse): VisitorPlan {
  return {
    id: data.id ?? data.Id ?? 0,
    nome: data.nome ?? data.Nome ?? '',
    descricao: data.descricao ?? data.Descricao ?? '',
    valorBase: data.valorBase ?? data.ValorBase ?? 0,
    duracaoMeses: data.duracaoMeses ?? data.DuracaoMeses ?? 0,
    limiteAulasSemana: data.limiteAulasSemana ?? data.LimiteAulasSemana ?? 0,
    acessoLivre: data.acessoLivre ?? data.AcessoLivre ?? false,
    ativo: data.ativo ?? data.Ativo ?? false,
  };
}

function normalizePlanList(data: unknown) {
  if (Array.isArray(data)) {
    return data.map((item) => normalizePlan(item as VisitorPlanResponse)).filter((item) => item.id > 0 && item.ativo);
  }

  if (data && typeof data === 'object' && Array.isArray((data as { data?: unknown[] }).data)) {
    return ((data as { data?: unknown[] }).data ?? [])
      .map((item) => normalizePlan(item as VisitorPlanResponse))
      .filter((item) => item.id > 0 && item.ativo);
  }

  return [] as VisitorPlan[];
}

function normalizeUnit(data: VisitorUnitResponse): VisitorUnit {
  const cidade = data.cidade ?? data.Cidade ?? '';
  const estado = data.estado ?? data.Estado ?? '';
  const fallbackDescricao = [cidade, estado].filter(Boolean).join(' - ') || 'Unidade disponivel para adesao.';

  return {
    id: data.id ?? data.Id ?? 0,
    nome: data.nomeFantasia ?? data.NomeFantasia ?? '',
    cidade,
    estado,
    descricao: data.descricao ?? data.Descricao ?? fallbackDescricao,
  };
}

function normalizeUnitList(data: unknown) {
  if (Array.isArray(data)) {
    return data.map((item) => normalizeUnit(item as VisitorUnitResponse)).filter((item) => item.id > 0);
  }

  return [] as VisitorUnit[];
}

export const visitorService = {
  async getUnits() {
    try {
      const response = await api.get(API_ENDPOINTS.visitor.activeUnits);
      return normalizeUnitList(response.data);
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Nao foi possivel concluir a solicitacao no momento.'));
    }
  },

  async getPlans() {
    try {
      const response = await api.get(API_ENDPOINTS.visitor.plans);
      return normalizePlanList(response.data);
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Nao foi possivel concluir a solicitacao no momento.'));
    }
  },

  async adhereToPlan(payload: AdhereVisitorPayload) {
    try {
      await api.post(API_ENDPOINTS.visitor.adhereToPlan, {
        userId: payload.userId,
        email: payload.email,
        estabelecimentoId: payload.estabelecimentoId,
        planoId: payload.planoId,
        valorPlano: payload.valorPlano,
        duracaoMeses: payload.duracaoMeses,
        dataInicio: new Date().toISOString(),
        statusPlano: 'Ativo',
        tipoCobranca: 'Mensal',
        observacao: payload.observacao ?? 'Adesao iniciada pelo aplicativo mobile.',
      });
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Nao foi possivel concluir a solicitacao no momento.'));
    }
  },
};
