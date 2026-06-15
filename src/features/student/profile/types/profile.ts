export type StudentProfile = {
  id: number;
  userId: string;
  primeiroNome: string;
  ultimoNome: string;
  email: string;
  roleId: string;
  roles: string[];
  enderecoId: number;
  endereco: string;
  numero: number;
  bairro: string;
  cidade: string;
  estado: string;
  generoId: number;
  genero: string;
};

export type StudentProfilePayload = {
  id: number;
  userId: string;
  primeiroNome: string;
  ultimoNome: string;
  email: string;
  roleId?: string;
  enderecoId?: number;
  generoId?: number;
  endereco: string;
  numero: number;
  bairro: string;
  cidade: string;
  estado: string;
};
