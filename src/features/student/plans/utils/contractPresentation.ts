import type {
  StudentEligibility,
  StudentInstallment,
  StudentOfficialContract,
} from '../types/plans';

export type ResolvedStudentContract = {
  source: 'official' | 'none';
  sourceLabel: string;
  contratoAlunoId: number | null;
  planoAlunoId: number | null;
  planName: string;
  planDescription: string;
  status: string;
  statusCode: string;
  billingType: string;
  startDate: string | null;
  endDate: string | null;
  valuePlan: number;
  valueMatricula: number;
  discount: number;
  accessFree: boolean;
  weeklyLimit: number;
  companyId: number | null;
  establishmentId: number | null;
};

export function resolveStudentContract(
  contract: StudentOfficialContract | null,
): ResolvedStudentContract {
  if (contract) {
    return {
      source: 'official',
      sourceLabel: contract.fonteContrato || 'ContratoAluno',
      contratoAlunoId: contract.contratoAlunoId,
      planoAlunoId: contract.planoAlunoId,
      planName: contract.planoNome,
      planDescription: contract.planoDescricao,
      status: contract.statusContrato,
      statusCode: contract.codigoStatusContrato,
      billingType: contract.tipoCobranca,
      startDate: contract.dataInicioVigencia,
      endDate: contract.dataFimVigencia,
      valuePlan: contract.valorPlano,
      valueMatricula: contract.valorMatricula,
      discount: contract.desconto,
      accessFree: contract.acessoLivre,
      weeklyLimit: contract.limiteAulasSemana,
      companyId: contract.empresaId || null,
      establishmentId: contract.estabelecimentoId || null,
    };
  }

  return {
    source: 'none',
    sourceLabel: 'Sem contrato oficial',
    contratoAlunoId: null,
    planoAlunoId: null,
    planName: '',
    planDescription: '',
    status: '',
    statusCode: '',
    billingType: '',
    startDate: null,
    endDate: null,
    valuePlan: 0,
    valueMatricula: 0,
    discount: 0,
    accessFree: false,
    weeklyLimit: 0,
    companyId: null,
    establishmentId: null,
  };
}

export function getPrimaryBlockingReason(eligibility: StudentEligibility | null) {
  return eligibility?.motivosBloqueio[0] ?? null;
}

export function getBlockingInstallment(
  installments: StudentInstallment[],
  eligibility: StudentEligibility | null,
) {
  if (!eligibility?.mensalidadeContratoBloqueanteId) {
    return null;
  }

  return (
    installments.find((item) => item.mensalidadeContratoId === eligibility.mensalidadeContratoBloqueanteId) ?? null
  );
}

export function getOpenInstallments(installments: StudentInstallment[]) {
  return installments.filter((item) => item.valorAberto > 0 && item.statusMensalidade !== 'Cancelada');
}
