export type Perfil = "entregador" | "morador" | "sindico";

export type Morador = {
  id: string;
  nome: string;
  unidade: string;
  telefone: string;
};

export type Condominio = {
  id: string;
  nome: string;
  endereco: string;
  blocos: string[];
};

export type Porta = {
  id: number;
  tamanho: "P" | "M" | "G";
  ocupada: boolean;
};

export type Encomenda = {
  id: string;
  codigoEntrega: string; // identifica condomínio/endereço
  condominioId: string;
  condominioNome: string;
  enderecoEntrega: string;
  unidade: string;
  moradorNome: string;
  entregadorNome: string;
  codigoUso: string; // código de uso único gerado na coleta
  portaId?: number;
  coletadaEm: Date;
  depositadaEm?: Date;
  retiradaEm?: Date;
  expiraEm?: Date;
  notificada: boolean;
};

export type Evento = {
  id: string;
  tipo:
    | "coleta"
    | "deposito"
    | "porta_aberta"
    | "porta_liberada"
    | "retirada"
    | "codigo_invalido"
    | "codigo_expirado"
    | "locker_cheio"
    | "notificacao";
  descricao: string;
  quando: Date;
};

export type Estado = {
  condominios: Condominio[];
  condominioAtivoId: string;
  moradores: Morador[];
  portas: Porta[];
  encomendas: Encomenda[];
  eventos: Evento[];
};
