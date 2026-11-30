import { Estado, Encomenda, Evento, Porta } from "./tipos";

let seq = 0;
function uid(prefixo: string) {
  seq += 1;
  return `${prefixo}-${seq}`;
}

function agora() {
  return new Date();
}

export function estadoInicial(): Estado {
  const portas: Porta[] = [];
  for (let i = 1; i <= 8; i++) {
    portas.push({
      id: i,
      tamanho: i <= 3 ? "P" : i <= 6 ? "M" : "G",
      ocupada: false,
    });
  }
  return {
    condominio: { nome: "Residencial demo Jardim Aurora", blocos: ["A", "B"] },
    moradores: [
      { id: "m-1", nome: "Ana Souza", unidade: "A-101", telefone: "(44) 99999-1010" },
      { id: "m-2", nome: "Bruno Lima", unidade: "A-202", telefone: "(44) 99999-2020" },
      { id: "m-3", nome: "Carla Dias", unidade: "B-101", telefone: "(44) 99999-3030" },
      { id: "m-4", nome: "Diego Alves", unidade: "B-303", telefone: "(44) 99999-4040" },
    ],
    portas,
    encomendas: [],
    eventos: [],
  };
}

export function registrarEvento(
  estado: Estado,
  tipo: Evento["tipo"],
  descricao: string,
): Evento {
  const evento: Evento = { id: uid("ev"), tipo, descricao, quando: agora() };
  return evento;
}

export function portaLivre(estado: Estado, tamanhoMin?: Porta["tamanho"]): Porta | undefined {
  const ordem: Porta["tamanho"][] = ["P", "M", "G"];
  const alvo = tamanhoMin ? ordem.indexOf(tamanhoMin) : 0;
  return estado.portas.find(
    (p) => !p.ocupada && ordem.indexOf(p.tamanho) >= alvo,
  );
}

export function gerarCodigo(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function depositar(
  estado: Estado,
  unidade: string,
  tamanhoMin: Porta["tamanho"],
): { ok: boolean; encomenda?: Encomenda; evento: Evento; portaId?: number } {
  const porta = portaLivre(estado, tamanhoMin);
  if (!porta) {
    return {
      ok: false,
      evento: registrarEvento(
        estado,
        "locker_cheio",
        `Depósito recusado para ${unidade}: nenhuma porta livre no tamanho pedido (${tamanhoMin})`,
      ),
    };
  }
  const morador = estado.moradores.find((m) => m.unidade === unidade);
  const encomenda: Encomenda = {
    id: uid("enc"),
    unidade,
    moradorNome: morador?.nome ?? "Morador não cadastrado",
    codigo: gerarCodigo(),
    portaId: porta.id,
    depositadaEm: agora(),
    expiraEm: new Date(Date.now() + 72 * 60 * 60 * 1000),
    notificada: false,
  };
  porta.ocupada = true;
  estado.encomendas.push(encomenda);
  const evento = registrarEvento(
    estado,
    "deposito",
    `Encomenda para ${unidade} depositada na porta ${porta.id} (${porta.tamanho}). Código de retirada gerado.`,
  );
  return { ok: true, encomenda, evento, portaId: porta.id };
}

export function retirar(
  estado: Estado,
  codigo: string,
): { ok: boolean; evento: Evento; encomenda?: Encomenda } {
  const enc = estado.encomendas.find(
    (e) => e.codigo === codigo.trim() && !e.retiradaEm,
  );
  if (!enc) {
    return {
      ok: false,
      evento: registrarEvento(estado, "codigo_invalido", `Código ${codigo} não corresponde a nenhuma encomenda pendente`),
    };
  }
  if (enc.expiraEm < agora()) {
    return {
      ok: false,
      evento: registrarEvento(estado, "codigo_expirado", `Código da porta ${enc.portaId} expirou; encomenda de ${enc.unidade} segue retida`),
    };
  }
  enc.retiradaEm = agora();
  enc.notificada = true;
  const porta = estado.portas.find((p) => p.id === enc.portaId);
  if (porta) porta.ocupada = false;
  const evento = registrarEvento(
    estado,
    "porta_aberta",
    `Porta ${enc.portaId} aberta para retirada de ${enc.unidade}. Encomenda retirada, porta liberada.`,
  );
  return { ok: true, evento, encomenda: enc };
}

export function eventosRecentes(estado: Estado, limite = 12): Evento[] {
  return [...estado.eventos].reverse().slice(0, limite);
}
