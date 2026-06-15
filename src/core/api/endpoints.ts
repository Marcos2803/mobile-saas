export const API_ENDPOINTS = {
  auth: {
    signIn: '/Auth/Token',
    whoami: '/Auth/whoami',
    setActiveContext: '/Auth/SetActiveContext',
    forgotPassword: '/Auth/ForgotPassword',
    logout: '/Auth/Logout',
  },
  companies: {
    active: '/Empresas/Active',
  },
  establishments: {
    byId: '/Estabelecimento/ObterEstabelecimentoPorId',
  },
  student: {
    accountByUser: '/ClientesAcademia/Me',
    currentPlanByUser: '/PlanoAluno/ObterPlanoAtualPorUsuario',
    myContract: '/AlunoContrato/MeuContrato',
    myInstallments: '/AlunoContrato/MinhasMensalidades',
    myEligibility: '/AlunoContrato/MinhaElegibilidade',
  },
  visitor: {
    activeUnits: '/Estabelecimento/ObterAtivos',
    plans: '/PlanosAcademia/ObterPlanos',
    adhereToPlan: '/PlanoAluno/AderirVisitante',
  },
  classes: {
    list: '/TurmasAula/AlunoAgenda',
    detail: '/TurmasAula/AlunoDetalhe',
    reservationsByStudent: '/ReservasAula/ObterReservasPorCliente',
    myReservations: '/ReservasAula/MinhasReservas',
    createReservation: '/ReservasAula/Cadastrar',
    reserveStudent: '/ReservasAula/AlunoReservar',
    cancelReservation: '/ReservasAula/Cancelar',
    cancelStudentReservation: '/ReservasAula/MinhasReservas',
    myHistory: '/Checkin/MeuHistorico',
    registerCheckin: '/Checkin/AlunoRegistrar',
  },
  timeline: {
    studentHome: '/Timeline/AlunoHome',
  },
  feed: {
    studentHome: '/FeedInstitucional/AlunoHome',
    myFeed: '/FeedInstitucional/MeuFeed',
    publishMyFeed: '/FeedInstitucional/MeuFeed/Publicar',
  },
  profile: {
    list: '/Profiles/ObterProfiles',
    create: '/Profiles/Cadastrar',
    update: '/Profiles/Atualizar',
  },
} as const;
