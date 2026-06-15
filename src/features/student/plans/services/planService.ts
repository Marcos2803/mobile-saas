import { API_ENDPOINTS } from '../../../../core/api/endpoints';
import { extractApiErrorMessage, isNotFoundError } from '../../../../core/api/errors';
import { api, COOKIE_SESSION_TOKEN } from '../../../../core/api/client';
import {
  type StudentCurrentPlan,
  type StudentEligibility,
  type StudentInstallment,
  type StudentOfficialContract,
} from '../types/plans';

type CurrentPlanResponse = {
  Id?: number;
  planoNome?: string;
  planoDescricao?: string;
  statusPlano?: string;
  tipoCobranca?: string;
  dataInicio?: string;
  dataVencimento?: string;
  valorPlano?: number;
  acessoLivre?: boolean;
  limiteAulasSemana?: number;
};

type OfficialContractResponse = {
  contratoAlunoId?: number | null;
  planoAlunoId?: number | null;
  planoId?: number | null;
  planoNome?: string | null;
  planoDescricao?: string | null;
  statusContrato?: string;
  codigoStatusContrato?: string;
  tipoCobranca?: string;
  dataInicioVigencia?: string | null;
  dataFimVigencia?: string | null;
  valorPlano?: number;
  valorMatricula?: number;
  desconto?: number;
  acessoLivre?: boolean;
  limiteAulasSemana?: number;
  empresaId?: number;
  estabelecimentoId?: number;
  fonteContrato?: string;
};

type OfficialInstallmentPaymentResponse = {
  pagamentoMensalidadeId?: number;
  recebimentoId?: number | null;
  metodoPagamento?: string;
  statusPagamento?: string;
  valorLiquidoRecebido?: number;
  dataPagamento?: string;
};

type OfficialInstallmentResponse = {
  mensalidadeContratoId?: number;
  contratoAlunoId?: number;
  sequenciaCompetencia?: number;
  competencia?: string;
  dataVencimento?: string;
  valorOriginal?: number;
  valorLiquido?: number;
  valorRecebido?: number;
  valorAberto?: number;
  statusMensalidade?: string;
  contaReceberId?: number | null;
  pagamentos?: OfficialInstallmentPaymentResponse[];
};

type OfficialBlockingReasonResponse = {
  motivo?: number;
  codigo?: string;
  titulo?: string;
  mensagem?: string;
  severidade?: string;
  bloqueante?: boolean;
};

type OfficialEligibilityResponse = {
  permitido?: boolean;
  status?: string;
  codigo?: string | null;
  mensagem?: string;
  fonteOficialElegibilidade?: string;
  clienteAcademiaId?: number;
  contratoAlunoId?: number | null;
  planoAlunoId?: number | null;
  planoNome?: string | null;
  statusContrato?: string | null;
  dataInicioVigencia?: string | null;
  dataFimVigencia?: string | null;
  possuiPendenciaFinanceira?: boolean;
  mensalidadeContratoBloqueanteId?: number | null;
  dataVencimentoFinanceiro?: string | null;
  valorAbertoFinanceiro?: number | null;
  contratoOperacionalFonte?: string;
  financeiroOperacionalFonte?: string;
  acessoLivre?: boolean;
  limiteAulasSemana?: number;
  usosSemanaAtual?: number | null;
  inicioSemanaReferencia?: string | null;
  fimSemanaReferencia?: string | null;
  motivosBloqueio?: OfficialBlockingReasonResponse[];
};

function buildAuthHeaders(token?: string | null) {
  return token && token !== COOKIE_SESSION_TOKEN ? { Authorization: `Bearer ${token}` } : undefined;
}

function normalizeCurrentPlan(data: CurrentPlanResponse): StudentCurrentPlan {
  return {
    id: data.Id ?? 0,
    planoNome: data.planoNome ?? '',
    planoDescricao: data.planoDescricao ?? '',
    statusPlano: data.statusPlano ?? '',
    tipoCobranca: data.tipoCobranca ?? '',
    dataInicio: data.dataInicio ?? '',
    dataVencimento: data.dataVencimento ?? '',
    valorPlano: data.valorPlano ?? 0,
    acessoLivre: data.acessoLivre ?? false,
    limiteAulasSemana: data.limiteAulasSemana ?? 0,
  };
}

function normalizeOfficialContract(data: OfficialContractResponse): StudentOfficialContract {
  return {
    contratoAlunoId: data.contratoAlunoId ?? null,
    planoAlunoId: data.planoAlunoId ?? null,
    planoId: data.planoId ?? null,
    planoNome: data.planoNome ?? '',
    planoDescricao: data.planoDescricao ?? '',
    statusContrato: data.statusContrato ?? '',
    codigoStatusContrato: data.codigoStatusContrato ?? '',
    tipoCobranca: data.tipoCobranca ?? '',
    dataInicioVigencia: data.dataInicioVigencia ?? null,
    dataFimVigencia: data.dataFimVigencia ?? null,
    valorPlano: data.valorPlano ?? 0,
    valorMatricula: data.valorMatricula ?? 0,
    desconto: data.desconto ?? 0,
    acessoLivre: data.acessoLivre ?? false,
    limiteAulasSemana: data.limiteAulasSemana ?? 0,
    empresaId: data.empresaId ?? 0,
    estabelecimentoId: data.estabelecimentoId ?? 0,
    fonteContrato: data.fonteContrato ?? 'ContratoAluno',
  };
}

function normalizeInstallment(data: OfficialInstallmentResponse): StudentInstallment {
  return {
    mensalidadeContratoId: data.mensalidadeContratoId ?? 0,
    contratoAlunoId: data.contratoAlunoId ?? 0,
    sequenciaCompetencia: data.sequenciaCompetencia ?? 0,
    competencia: data.competencia ?? '',
    dataVencimento: data.dataVencimento ?? '',
    valorOriginal: data.valorOriginal ?? 0,
    valorLiquido: data.valorLiquido ?? 0,
    valorRecebido: data.valorRecebido ?? 0,
    valorAberto: data.valorAberto ?? 0,
    statusMensalidade: data.statusMensalidade ?? '',
    contaReceberId: data.contaReceberId ?? null,
    pagamentos: (data.pagamentos ?? []).map((pagamento) => ({
      pagamentoMensalidadeId: pagamento.pagamentoMensalidadeId ?? 0,
      recebimentoId: pagamento.recebimentoId ?? null,
      metodoPagamento: pagamento.metodoPagamento ?? '',
      statusPagamento: pagamento.statusPagamento ?? '',
      valorLiquidoRecebido: pagamento.valorLiquidoRecebido ?? 0,
      dataPagamento: pagamento.dataPagamento ?? '',
    })),
  };
}

function normalizeEligibility(data: OfficialEligibilityResponse): StudentEligibility {
  return {
    permitido: data.permitido ?? false,
    status: data.status ?? '',
    codigo: data.codigo ?? null,
    mensagem: data.mensagem ?? '',
    fonteOficialElegibilidade: data.fonteOficialElegibilidade ?? 'AlunoElegibilidadeService',
    clienteAcademiaId: data.clienteAcademiaId ?? 0,
    contratoAlunoId: data.contratoAlunoId ?? null,
    planoAlunoId: data.planoAlunoId ?? null,
    planoNome: data.planoNome ?? null,
    statusContrato: data.statusContrato ?? null,
    dataInicioVigencia: data.dataInicioVigencia ?? null,
    dataFimVigencia: data.dataFimVigencia ?? null,
    possuiPendenciaFinanceira: data.possuiPendenciaFinanceira ?? false,
    mensalidadeContratoBloqueanteId: data.mensalidadeContratoBloqueanteId ?? null,
    dataVencimentoFinanceiro: data.dataVencimentoFinanceiro ?? null,
    valorAbertoFinanceiro: data.valorAbertoFinanceiro ?? null,
    contratoOperacionalFonte: data.contratoOperacionalFonte ?? '',
    financeiroOperacionalFonte: data.financeiroOperacionalFonte ?? '',
    acessoLivre: data.acessoLivre ?? false,
    limiteAulasSemana: data.limiteAulasSemana ?? 0,
    usosSemanaAtual: data.usosSemanaAtual ?? null,
    inicioSemanaReferencia: data.inicioSemanaReferencia ?? null,
    fimSemanaReferencia: data.fimSemanaReferencia ?? null,
    motivosBloqueio: (data.motivosBloqueio ?? []).map((motivo) => ({
      motivo: motivo.motivo ?? 0,
      codigo: motivo.codigo ?? '',
      titulo: motivo.titulo ?? 'Bloqueio operacional',
      mensagem: motivo.mensagem ?? '',
      severidade: motivo.severidade ?? '',
      bloqueante: motivo.bloqueante ?? true,
    })),
  };
}

export const planService = {
  async getLegacyCurrentPlan(userId: string, email: string, token?: string | null) {
    try {
      const response = await api.get<CurrentPlanResponse>(API_ENDPOINTS.student.currentPlanByUser, {
        params: { userId, email },
        headers: buildAuthHeaders(token),
      });

      return normalizeCurrentPlan(response.data);
    } catch (error) {
      if (isNotFoundError(error)) {
        return null;
      }

      throw new Error(
        `Falha em ${API_ENDPOINTS.student.currentPlanByUser}: ${extractApiErrorMessage(
          error,
          'Nao foi possivel carregar o plano atual do aluno.',
        )}`,
      );
    }
  },

  async getOfficialContract(token?: string | null) {
    try {
      const response = await api.get<OfficialContractResponse>(API_ENDPOINTS.student.myContract, {
        headers: buildAuthHeaders(token),
      });

      return normalizeOfficialContract(response.data);
    } catch (error) {
      if (isNotFoundError(error)) {
        return null;
      }

      throw new Error(
        `Falha em ${API_ENDPOINTS.student.myContract}: ${extractApiErrorMessage(
          error,
          'Nao foi possivel carregar o contrato oficial do aluno.',
        )}`,
      );
    }
  },

  async getInstallments(token?: string | null) {
    try {
      const response = await api.get<OfficialInstallmentResponse[]>(API_ENDPOINTS.student.myInstallments, {
        headers: buildAuthHeaders(token),
      });

      return response.data.map(normalizeInstallment);
    } catch (error) {
      if (isNotFoundError(error)) {
        return [];
      }

      throw new Error(
        `Falha em ${API_ENDPOINTS.student.myInstallments}: ${extractApiErrorMessage(
          error,
          'Nao foi possivel carregar as mensalidades oficiais do aluno.',
        )}`,
      );
    }
  },

  async getEligibility(token?: string | null) {
    try {
      const response = await api.get<OfficialEligibilityResponse>(API_ENDPOINTS.student.myEligibility, {
        headers: buildAuthHeaders(token),
      });

      return normalizeEligibility(response.data);
    } catch (error) {
      if (isNotFoundError(error)) {
        return null;
      }

      throw new Error(
        `Falha em ${API_ENDPOINTS.student.myEligibility}: ${extractApiErrorMessage(
          error,
          'Nao foi possivel carregar a elegibilidade oficial do aluno.',
        )}`,
      );
    }
  },
};
