export type StudentContextOption = {
  empresaId: number;
  empresaLabel: string;
  estabelecimentoId: number;
  estabelecimentoLabel: string;
  descricao: string;
  cargoNome: string | null;
  scopes: string[];
  source: string | null;
  isActive: boolean;
};
