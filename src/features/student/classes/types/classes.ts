export type StudentClass = {
  id: number;
  estabelecimentoId: number;
  estabelecimentoNomeFantasia: string;
  modalidadeId: number;
  modalidadeDescricao: string;
  funcionarioId: number;
  coachNome: string;
  titulo: string;
  descricao?: string;
  dataAula: string;
  horaInicio: string;
  horaFim: string;
  capacidadeMaxima: number;
  permiteListaEspera: boolean;
  ativa: boolean;
};

export type StudentClassDetail = {
  id: number;
  estabelecimentoId: number;
  estabelecimentoNomeFantasia: string;
  modalidadeId: number;
  modalidadeDescricao: string;
  funcionarioId: number;
  coachNome: string;
  titulo: string;
  descricao?: string | null;
  dataAula: string;
  horaInicio: string;
  horaFim: string;
  capacidadeMaxima: number;
  permiteListaEspera: boolean;
  ativa: boolean;
  vagasOcupadas: number;
  vagasDisponiveis: number;
  lotada: boolean;
  minhaReservaId?: number | null;
  minhaReservaStatus?: string | null;
  elegivelParaReserva: boolean;
  mensagemElegibilidadeReserva: string;
  elegivelParaCheckin: boolean;
  mensagemElegibilidadeCheckin: string;
};

export type StudentReservation = {
  id: number;
  turmaAulaId: number;
  turmaTitulo: string;
  dataAula: string;
  horaInicio: string;
  horaFim: string;
  estabelecimentoNomeFantasia: string;
  modalidadeDescricao: string;
  coachNome: string;
  clienteAcademiaId: number;
  status: string;
  dataReserva: string;
  observacao?: string;
};

export type StudentCheckin = {
  id: number;
  clienteAcademiaId: number;
  estabelecimentoId: number;
  turmaAulaId?: number | null;
  turmaTitulo?: string | null;
  modalidadeDescricao?: string | null;
  reservaAulaId?: number | null;
  dataHoraCheckin: string;
  status: string;
  origem: string;
  observacao?: string | null;
};
