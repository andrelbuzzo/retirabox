export type Perfil = "entregador" | "morador" | "sindico";

export type Morador = {
  id: string;
  nome: string;
  unidade: string;
  telefone: string;
};

export type Porta = {
  id: number;
  tamanho: "P" | "M" | "G";
  ocupada: boolean;
};

export type Encomenda = {
  id: string;
  unidade: string;
  moradorNome: string;
  codigo: string;
  portaId: number;
  depositadaEm: Date;
  retiradaEm?: Date;
  expiraEm: Date;
  notificada: boolean;
};

export type Evento = {
  id: string;
  tipo:
    | "deposito"
    | "retirada"
    | "porta_aberta"
    | "codigo_invalido"
    | "codigo_expirado"
    | "locker_cheio"
    | "notificacao";
  descricao: string;
  quando: Date;
};

export type Estado = {
  condominio: { nome: string; blocos: string[] };
  moradores: Morador[];
  portas: Porta[];
  encomendas: Encomenda[];
  eventos: Evento[];
};
