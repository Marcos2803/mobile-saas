export type StudentCurrentPlan = {
  id: number;
  planoNome: string;
  planoDescricao: string;
  statusPlano: string;
  tipoCobranca: string;
  dataInicio: string;
  dataVencimento: string;
  valorPlano: number;
  acessoLivre: boolean;
  limiteAulasSemana: number;
};

export type StudentOfficialContract = {
  contratoAlunoId: number | null;
  planoAlunoId: number | null;
  planoId: number | null;
  planoNome: string;
  planoDescricao: string;
  statusContrato: string;
  codigoStatusContrato: string;
  tipoCobranca: string;
  dataInicioVigencia: string | null;
  dataFimVigencia: string | null;
  valorPlano: number;
  valorMatricula: number;
  desconto: number;
  acessoLivre: boolean;
  limiteAulasSemana: number;
  empresaId: number;
  estabelecimentoId: number;
  fonteContrato: string;
};

export type StudentMonthlyPayment = {
  pagamentoMensalidadeId: number;
  recebimentoId: number | null;
  metodoPagamento: string;
  statusPagamento: string;
  valorLiquidoRecebido: number;
  dataPagamento: string;
};

export type StudentInstallment = {
  mensalidadeContratoId: number;
  contratoAlunoId: number;
  sequenciaCompetencia: number;
  competencia: string;
  dataVencimento: string;
  valorOriginal: number;
  valorLiquido: number;
  valorRecebido: number;
  valorAberto: number;
  statusMensalidade: string;
  contaReceberId: number | null;
  pagamentos: StudentMonthlyPayment[];
};

export type StudentBlockingReason = {
  motivo: number;
  codigo: string;
  titulo: string;
  mensagem: string;
  severidade: string;
  bloqueante: boolean;
};

export type StudentEligibility = {
  permitido: boolean;
  status: string;
  codigo: string | null;
  mensagem: string;
  fonteOficialElegibilidade: string;
  clienteAcademiaId: number;
  contratoAlunoId: number | null;
  planoAlunoId: number | null;
  planoNome: string | null;
  statusContrato: string | null;
  dataInicioVigencia: string | null;
  dataFimVigencia: string | null;
  possuiPendenciaFinanceira: boolean;
  mensalidadeContratoBloqueanteId: number | null;
  dataVencimentoFinanceiro: string | null;
  valorAbertoFinanceiro: number | null;
  contratoOperacionalFonte: string;
  financeiroOperacionalFonte: string;
  acessoLivre: boolean;
  limiteAulasSemana: number;
  usosSemanaAtual: number | null;
  inicioSemanaReferencia: string | null;
  fimSemanaReferencia: string | null;
  motivosBloqueio: StudentBlockingReason[];
};

export type StudentContractSummary = {
  id: string;
  name: string;
  status: string;
  period: string;
  value: string;
  billingType: string;
};
