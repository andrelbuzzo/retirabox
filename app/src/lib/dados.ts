import { Estado, Encomenda, Evento, Porta, Condominio } from "./tipos";

let seq = 0;
function uid(prefixo: string) {
  seq += 1;
  return `${prefixo}-${seq}`;
}

function agora() {
  return new Date();
}

function gerarCodigo(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

function gerarCodigoEntrega(condominio: Condominio): string {
  // identifica a qual condomínio/endereço a entrega pertence
  const sigla = condominio.nome.replace(/[^A-Za-zÀ-ú ]/g, "").split(" ").filter(w => w.length > 3).map(w => w[0].toUpperCase()).join("").slice(0, 3);
  return `${sigla || "RB"}-${String(Math.floor(100 + Math.random() * 900))}`;
}

export function estadoInicial(): Estado {
  const condominios: Condominio[] = [
    { id: "c-1", nome: "Residencial demo Jardim Aurora", endereco: "Av. Tiradentes, 1250, Zona 7, Maringá/PR", blocos: ["A", "B"] },
    { id: "c-2", nome: "Condomínio demo Ville Real", endereco: "Rua Néo Alves Martins, 3400, Zona 4, Maringá/PR", blocos: ["Única"] },
  ];
  return estadoVazio(condominios);
}

function estadoVazio(condominios: Condominio[]): Estado {
  return {
    condominios,
    condominioAtivoId: condominios[0].id,
    moradores: [
      { id: "m-1", nome: "Ana Souza", unidade: "A-101", telefone: "(44) 99999-1010" },
      { id: "m-2", nome: "Bruno Lima", unidade: "A-202", telefone: "(44) 99999-2020" },
      { id: "m-3", nome: "Carla Dias", unidade: "B-101", telefone: "(44) 99999-3030" },
      { id: "m-4", nome: "Diego Alves", unidade: "B-303", telefone: "(44) 99999-4040" },
    ],
    portas: (() => {
      const portas: Porta[] = [];
      for (let i = 1; i <= 8; i++) {
        portas.push({ id: i, tamanho: i <= 3 ? "P" : i <= 6 ? "M" : "G", ocupada: false });
      }
      return portas;
    })(),
    encomendas: [],
    eventos: [],
  };
}

export function registrarEvento(estado: Estado, tipo: Evento["tipo"], descricao: string): Evento {
  return { id: uid("ev"), tipo, descricao, quando: agora() };
}

export function condominioAtivo(estado: Estado): Condominio {
  return estado.condominios.find((c) => c.id === estado.condominioAtivoId) ?? estado.condominios[0];
}

export function portaLivre(estado: Estado, tamanhoMin?: Porta["tamanho"]): Porta | undefined {
  const ordem: Porta["tamanho"][] = ["P", "M", "G"];
  const alvo = tamanhoMin ? ordem.indexOf(tamanhoMin) : 0;
  return estado.portas.find((p) => !p.ocupada && ordem.indexOf(p.tamanho) >= alvo);
}

// Entregador coleta a entrega: gera código de uso único + código da entrega
export function coletar(
  estado: Estado,
  condominioId: string,
  unidade: string,
  entregadorNome: string,
): { ok: boolean; encomenda?: Encomenda; evento: Evento } {
  const condominio = estado.condominios.find((c) => c.id === condominioId);
  if (!condominio) {
    return { ok: false, evento: registrarEvento(estado, "codigo_invalido", "Condomínio não encontrado") };
  }
  const morador = estado.moradores.find((m) => m.unidade === unidade.toUpperCase());
  if (!morador) {
    return { ok: false, evento: registrarEvento(estado, "codigo_invalido", `Unidade ${unidade} não cadastrada em ${condominio.nome}`) };
  }
  const encomenda: Encomenda = {
    id: uid("enc"),
    codigoEntrega: gerarCodigoEntrega(condominio),
    condominioId: condominio.id,
    condominioNome: condominio.nome,
    enderecoEntrega: condominio.endereco,
    unidade: morador.unidade,
    moradorNome: morador.nome,
    entregadorNome,
    codigoUso: gerarCodigo(),
    coletadaEm: agora(),
    notificada: false,
  };
  const evento = registrarEvento(
    estado,
    "coleta",
    `Entrega ${encomenda.codigoEntrega} coletada por ${entregadorNome}: ${condominio.nome}, unidade ${morador.unidade}. Código de uso ${encomenda.codigoUso} gerado.`,
  );
  return { ok: true, encomenda, evento };
}

// Passo 1 do depósito: reservar e abrir a porta
export function abrirPorta(
  estado: Estado,
  encomendaId: string,
  tamanhoMin: Porta["tamanho"],
): { ok: boolean; evento: Evento; encomenda?: Encomenda } {
  const enc = estado.encomendas.find((e) => e.id === encomendaId);
  if (!enc) return { ok: false, evento: registrarEvento(estado, "codigo_invalido", "Entrega não encontrada") };
  if (enc.portaId) return { ok: false, evento: registrarEvento(estado, "codigo_invalido", `Entrega ${enc.codigoEntrega} já tem porta reservada (${enc.portaId})`) };
  const porta = portaLivre(estado, tamanhoMin);
  if (!porta) {
    return { ok: false, evento: registrarEvento(estado, "locker_cheio", `Locker cheio: nenhuma porta livre no tamanho mínimo ${tamanhoMin} para a entrega ${enc.codigoEntrega}`) };
  }
  porta.ocupada = true;
  enc.portaId = porta.id;
  const evento = registrarEvento(estado, "porta_aberta", `Porta ${porta.id} (${porta.tamanho}) reservada e aberta para a entrega ${enc.codigoEntrega}, unidade ${enc.unidade}`);
  return { ok: true, evento, encomenda: enc };
}

// Passo 2 do depósito: confirmar que o pacote foi colocado e a porta fechada
export function confirmarEntrega(estado: Estado, encomendaId: string): { ok: boolean; evento: Evento; notificacao?: Evento } {
  const enc = estado.encomendas.find((e) => e.id === encomendaId);
  if (!enc) return { ok: false, evento: registrarEvento(estado, "codigo_invalido", "Entrega não encontrada") };
  if (!enc.portaId) return { ok: false, evento: registrarEvento(estado, "codigo_invalido", "Abra a porta antes de confirmar a entrega") };
  if (enc.depositadaEm) return { ok: false, evento: registrarEvento(estado, "codigo_invalido", `Entrega ${enc.codigoEntrega} já confirmada na porta ${enc.portaId}`) };
  enc.depositadaEm = agora();
  enc.expiraEm = new Date(Date.now() + 72 * 60 * 60 * 1000);
  const morador = estado.moradores.find((m) => m.unidade === enc.unidade);
  const evento = registrarEvento(
    estado,
    "deposito",
    `Entrega ${enc.codigoEntrega} confirmada na porta ${enc.portaId}, unidade ${enc.unidade} (${enc.condominioNome}). Morador avisado: ${enc.moradorNome}.`,
  );
  const notificacao = registrarEvento(
    estado,
    "notificacao",
    `Mensagem para ${enc.moradorNome} (${morador?.telefone ?? "telefone não cadastrado"}): encomenda na porta ${enc.portaId} de ${enc.condominioNome}, retire com o código de uso ${enc.codigoUso}.`,
  );
  enc.notificada = true;
  return { ok: true, evento, notificacao };
}

export function retirar(estado: Estado, codigoUso: string): { ok: boolean; evento: Evento; encomenda?: Encomenda; portaAberta?: number } {
  const enc = estado.encomendas.find((e) => e.codigoUso === codigoUso.trim() && e.depositadaEm && !e.retiradaEm);
  if (!enc) {
    return { ok: false, evento: registrarEvento(estado, "codigo_invalido", `Código ${codigoUso} não corresponde a nenhuma entrega aguardando retirada`) };
  }
  if (enc.expiraEm && enc.expiraEm < agora()) {
    return { ok: false, evento: registrarEvento(estado, "codigo_expirado", `Código da porta ${enc.portaId} expirou; entrega de ${enc.unidade} segue retida`) };
  }
  enc.retiradaEm = agora();
  const porta = estado.portas.find((p) => p.id === enc.portaId);
  if (porta) porta.ocupada = false; // porta de uso único volta ao pool, compartilhada entre apartamentos
  const evento = registrarEvento(
    estado,
    "retirada",
    `Entrega ${enc.codigoEntrega} retirada por ${enc.moradorNome} (${enc.unidade}). Porta ${enc.portaId} liberada para o próximo uso.`,
  );
  return { ok: true, evento, encomenda: enc, portaAberta: enc.portaId };
}

export function eventosRecentes(estado: Estado, limite = 12): Evento[] {
  return [...estado.eventos].reverse().slice(0, limite);
}
