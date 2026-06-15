export type VisitorPlan = {
  id: number;
  nome: string;
  descricao: string;
  valorBase: number;
  duracaoMeses: number;
  limiteAulasSemana: number;
  acessoLivre: boolean;
  ativo: boolean;
};

export type VisitorUnit = {
  id: number;
  nome: string;
  cidade: string;
  estado: string;
  descricao: string;
};

export type AdhereVisitorPayload = {
  userId: string;
  email: string;
  estabelecimentoId: number;
  planoId: number;
  valorPlano: number;
  duracaoMeses: number;
  observacao?: string;
};
