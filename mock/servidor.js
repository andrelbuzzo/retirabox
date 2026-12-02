// Backend mock das rotas do contrato de API do locker (ESP32 <-> backend).
// Node puro, sem dependências. Porta 4010.
"use strict";

const http = require("http");
const crypto = require("crypto");

const PORT = 4010;
const TTL_RETIRADA_MS = 72 * 60 * 60 * 1000; // 72h, conforme contrato
const TAMANHOS = ["P", "M", "G"];

// ---------------------------------------------------------------------------
// Estado em memória do backend
// ---------------------------------------------------------------------------
const estado = {
  lockers: new Map(), // lockerId -> { lockerId, apiKey, nome, condominioId, portas: [{id, tamanho, estado, entregaId}], ttlRetiradaMs }
  entregas: new Map(), // entregaId -> {...}
  eventos: [], // eventos recebidos (telemetria)
  comandos: new Map(), // lockerId -> [{id, tipo, payload, pendente}]
  retiradasOffline: [], // retiradas emitidas offline, validadas no sync
  seqEntrega: 100,
  seqComando: 1,
};

// Unidades cadastradas (mesmas da demo, app/src/lib/dados.ts)
const condominios = {
  "c-1": {
    id: "c-1",
    nome: "Residencial demo Jardim Aurora",
    endereco: "Av. Tiradentes, 1250, Zona 7, Maringá/PR",
    unidades: ["A-101", "A-202", "B-101", "B-303"],
  },
  "c-2": {
    id: "c-2",
    nome: "Condomínio demo Ville Real",
    endereco: "Rua Néo Alves Martins, 3400, Zona 4, Maringá/PR",
    unidades: ["A-101"],
  },
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function erro(res, code, mensagem, detalhe) {
  res.writeHead(code, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(detalhe ? { erro: mensagem, detalhe } : { erro: mensagem }));
}

function ok(res, corpo, code = 200) {
  res.writeHead(code, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(corpo));
}

function lerCorpo(req) {
  return new Promise((resolve, reject) => {
    let dados = "";
    req.on("data", (c) => (dados += c));
    req.on("end", () => {
      if (!dados) return resolve({});
      try {
        resolve(JSON.parse(dados));
      } catch {
        reject(new Error("json invalido"));
      }
    });
    req.on("error", reject);
  });
}

function gerarCodigoUso() {
  // 4 dígitos, único entre entregas aguardando retirada no locker.
  // No backend real seria random; no mock usamos valor previsível quando possível
  // (1234) para facilitar o cenário demo, com fallback para outros.
  const usados = new Set();
  for (const e of estado.entregas.values()) {
    if (e.depositadaEm && !e.retiradaEm) usados.add(e.codigoUso);
  }
  if (!usados.has("1234")) return "1234";
  let c;
  do {
    c = String(1000 + Math.floor(Math.random() * 9000));
  } while (usados.has(c));
  return c;
}

function ordemTamanho(t) {
  return TAMANHOS.indexOf(t);
}

function portaLivre(locker, tamanhoMin) {
  const alvo = tamanhoMin ? ordemTamanho(tamanhoMin) : 0;
  if (alvo < 0) return undefined;
  return locker.portas.find(
    (p) => p.estado === "livre" && ordemTamanho(p.tamanho) >= alvo,
  );
}

function autenticar(lockerId, req) {
  const locker = estado.lockers.get(lockerId);
  if (!locker) return null;
  const apiKey = req.headers["x-api-key"];
  if (!apiKey || apiKey !== locker.apiKey) return null;
  return locker;
}

function registrarComando(lockerId, tipo, payload) {
  const id = `cmd-${estado.seqComando++}`;
  const fila = estado.comandos.get(lockerId) || [];
  fila.push({ id, tipo, payload: payload || {}, pendente: true, criadoEm: new Date().toISOString() });
  estado.comandos.set(lockerId, fila);
  return id;
}

function novaEntrega({ condominioId, unidade, entregadorNome }) {
  const condominio = condominios[condominioId];
  const entregaId = `ent-${++estado.seqEntrega}`;
  const sigla = condominio.nome
    .split(" ")
    .filter((w) => w.length > 3)
    .map((w) => w[0].toUpperCase())
    .join("")
    .slice(0, 3) || "RB";
  const entrega = {
    id: entregaId,
    codigoEntrega: `${sigla}-${++estado.seqEntrega}`,
    condominioId,
    condominioNome: condominio.nome,
    enderecoEntrega: condominio.endereco,
    unidade: unidade.toUpperCase(),
    entregadorNome,
    codigoUso: gerarCodigoUso(),
    portaId: null,
    depositadaEm: null,
    expiraEm: null,
    retiradaEm: null,
  };
  estado.entregas.set(entregaId, entrega);
  return entrega;
}

function criarLocker({ nome, condominioId, quantidadePortas, tamanhos }) {
  const lockerId = `lock-${estado.lockers.size + 1}`;
  const apiKey = crypto.randomBytes(16).toString("hex");
  const portas = [];
  for (let i = 1; i <= quantidadePortas; i++) {
    const tamanho = tamanhos && tamanhos[i - 1] ? tamanhos[i - 1] : i <= 3 ? "P" : i <= 6 ? "M" : "G";
    portas.push({ id: i, tamanho, estado: "livre", entregaId: null });
  }
  const locker = { lockerId, apiKey, nome, condominioId, portas, ttlRetiradaMs: TTL_RETIRADA_MS };
  estado.lockers.set(lockerId, locker);
  return locker;
}

function retirarPorCodigo(locker, codigoUso, quando) {
  // Retorna { code, corpo }. Implementa a regra de retirada (online e no sync).
  const agora = quando ? new Date(quando) : new Date();
  const entregas = [...estado.entregas.values()]
    .filter((e) => e.condominioId === locker.condominioId)
    .sort((a, b) => (a.depositadaEm || "").localeCompare(b.depositadaEm || ""));
  const enc = entregas.find(
    (e) => e.codigoUso === String(codigoUso).trim() && e.depositadaEm && !e.retiradaEm && e.portaId,
  );
  if (!enc) {
    return { code: 404, corpo: { erro: "Código inválido", detalhe: `Código ${codigoUso} não corresponde a nenhuma entrega aguardando retirada` } };
  }
  if (enc.expiraEm && new Date(enc.expiraEm) < agora) {
    return { code: 410, corpo: { erro: "Código expirado", detalhe: `Entrega ${enc.codigoEntrega} passou do TTL de 72h` } };
  }
  enc.retiradaEm = agora.toISOString();
  const porta = locker.portas.find((p) => p.id === enc.portaId);
  if (porta) {
    porta.estado = "livre";
    porta.entregaId = null;
  }
  return {
    code: 200,
    corpo: {
      ok: true,
      entregaId: enc.id,
      codigoEntrega: enc.codigoEntrega,
      portaId: enc.portaId,
      portaAberta: enc.portaId,
      moradorUnidade: enc.unidade,
      retiradaEm: enc.retiradaEm,
    },
  };
}

// ---------------------------------------------------------------------------
// Rotas
// ---------------------------------------------------------------------------
const rotas = [
  {
    // Contrato item 1: POST /api/lockers/registrar
    metodo: "POST",
    padrao: /^\/api\/lockers\/registrar$/,
    handler: async (req, res) => {
      const corpo = await lerCorpo(req);
      const { nome, condominioId, quantidadePortas, tamanhos } = corpo;
      if (!nome || !condominioId || !quantidadePortas || !condominios[condominioId]) {
        return erro(res, 400, "Payload inválido", "campos obrigatórios: nome, condominioId, quantidadePortas");
      }
      if (estado.lockers.size > 0) {
        // Uma vez por locker: em produção a chave de idempotência seria o hardware;
        // no mock, registrar duas vezes o mesmo nome é rejeitado.
        const duplicado = [...estado.lockers.values()].find((l) => l.nome === nome);
        if (duplicado) {
          return erro(res, 409, "Locker já registrado", `nome ${nome} já possui lockerId ${duplicado.lockerId}`);
        }
      }
      const locker = criarLocker({ nome, condominioId, quantidadePortas, tamanhos });
      return ok(res, { lockerId: locker.lockerId, apiKey: locker.apiKey }, 201);
    },
  },
  {
    // Contrato item 1: GET /api/lockers/{lockerId}/config
    metodo: "GET",
    padrao: /^\/api\/lockers\/([^/]+)\/config$/,
    handler: async (req, res, m) => {
      const locker = autenticar(m[1], req);
      if (!locker) return erro(res, 401, "apiKey inválida");
      return ok(res, {
        lockerId: locker.lockerId,
        nome: locker.nome,
        condominioId: locker.condominioId,
        ttlRetiradaHoras: locker.ttlRetiradaMs / 3600000,
        portas: locker.portas.map((p) => ({ id: p.id, tamanho: p.tamanho })),
      });
    },
  },
  {
    // Contrato item 2: POST /api/coletas
    metodo: "POST",
    padrao: /^\/api\/coletas$/,
    handler: async (req, res) => {
      const corpo = await lerCorpo(req);
      const { condominioId, unidade, entregadorNome } = corpo;
      if (!condominioId || !unidade || !entregadorNome) {
        return erro(res, 400, "Payload inválido", "campos obrigatórios: condominioId, unidade, entregadorNome");
      }
      const condominio = condominios[condominioId];
      if (!condominio) return erro(res, 404, "Condomínio não encontrado");
      if (!condominio.unidades.includes(unidade.toUpperCase())) {
        return erro(res, 422, "Unidade não cadastrada", `unidade ${unidade} não consta em ${condominio.nome}`);
      }
      const entrega = novaEntrega({ condominioId, unidade, entregadorNome });
      return ok(res, {
        entregaId: entrega.id,
        codigoEntrega: entrega.codigoEntrega,
        codigoUso: entrega.codigoUso,
        condominio: { id: condominio.id, nome: condominio.nome, endereco: condominio.endereco },
        unidade: entrega.unidade,
      }, 201);
    },
  },
  {
    // Contrato item 2: POST /api/lockers/{lockerId}/portas/{portaId}/abrir
    metodo: "POST",
    padrao: /^\/api\/lockers\/([^/]+)\/portas\/([^/]+)\/abrir$/,
    handler: async (req, res, m) => {
      const locker = autenticar(m[1], req);
      if (!locker) return erro(res, 401, "apiKey inválida");
      const corpo = await lerCorpo(req);
      const { entregaId, tamanhoMin } = corpo;
      if (!entregaId) return erro(res, 400, "Payload inválido", "campo obrigatório: entregaId");
      const entrega = estado.entregas.get(entregaId);
      if (!entrega) return erro(res, 404, "Entrega inexistente");
      if (entrega.portaId) return erro(res, 409, "Porta já reservada", `entrega ${entrega.codigoEntrega} já tem porta ${entrega.portaId}`);
      const portaId = Number(m[2]);
      if (tamanhoMin && !TAMANHOS.includes(tamanhoMin)) {
        return erro(res, 400, "Payload inválido", "tamanhoMin deve ser P, M ou G");
      }
      // Se uma porta específica foi pedida, usa ela; senão escolhe a primeira livre
      let porta = locker.portas.find((p) => p.id === portaId);
      if (porta && porta.estado !== "livre") porta = undefined;
      if (!porta) porta = portaLivre(locker, tamanhoMin);
      if (!porta) {
        return erro(res, 409, "Locker cheio", "nenhuma porta livre no tamanho mínimo solicitado");
      }
      porta.estado = "reservada";
      porta.entregaId = entrega.id;
      entrega.portaId = porta.id;
      registrarComando(locker.lockerId, "abrir_porta", { portaId: porta.id, entregaId });
      return ok(res, {
        ok: true,
        portaId: porta.id,
        tamanho: porta.tamanho,
        estado: porta.estado,
        entregaId,
        codigoEntrega: entrega.codigoEntrega,
      });
    },
  },
  {
    // Contrato item 2: POST /api/entregas/{entregaId}/confirmar
    metodo: "POST",
    padrao: /^\/api\/entregas\/([^/]+)\/confirmar$/,
    handler: async (req, res, m) => {
      const entrega = estado.entregas.get(m[1]);
      if (!entrega) return erro(res, 404, "Entrega inexistente");
      if (!entrega.portaId) return erro(res, 409, "Porta não reservada", "abra a porta antes de confirmar");
      if (entrega.depositadaEm) return erro(res, 409, "Entrega já confirmada", `porta ${entrega.portaId}`);
      entrega.depositadaEm = new Date().toISOString();
      entrega.expiraEm = new Date(Date.now() + TTL_RETIRADA_MS).toISOString();
      const locker = [...estado.lockers.values()].find((l) => l.condominioId === entrega.condominioId);
      if (locker) {
        const porta = locker.portas.find((p) => p.id === entrega.portaId);
        if (porta) porta.estado = "ocupada";
      }
      return ok(res, {
        ok: true,
        entregaId: entrega.id,
        portaId: entrega.portaId,
        depositadaEm: entrega.depositadaEm,
        expiraEm: entrega.expiraEm,
        notificacao: {
          moradorUnidade: entrega.unidade,
          mensagem: `Encomenda ${entrega.codigoEntrega} na porta ${entrega.portaId} de ${entrega.condominioNome}. Retire com o código de uso ${entrega.codigoUso}.`,
        },
      });
    },
  },
  {
    // Contrato item 2: POST /api/retiradas
    metodo: "POST",
    padrao: /^\/api\/retiradas$/,
    handler: async (req, res) => {
      const corpo = await lerCorpo(req);
      const { codigoUso, lockerId } = corpo;
      if (!codigoUso || !lockerId) return erro(res, 400, "Payload inválido", "campos obrigatórios: codigoUso, lockerId");
      const locker = estado.lockers.get(lockerId);
      if (!locker) return erro(res, 404, "Locker não encontrado");
      const resultado = retirarPorCodigo(locker, codigoUso);
      if (resultado.code !== 200) {
        return erro(res, resultado.code, resultado.corpo.erro, resultado.corpo.detalhe);
      }
      registrarComando(locker.lockerId, "abrir_porta", { portaId: resultado.corpo.portaId, retirada: true });
      return ok(res, resultado.corpo);
    },
  },
  {
    // Contrato item 3: POST /api/lockers/{lockerId}/eventos
    metodo: "POST",
    padrao: /^\/api\/lockers\/([^/]+)\/eventos$/,
    handler: async (req, res, m) => {
      const locker = autenticar(m[1], req);
      if (!locker) return erro(res, 401, "apiKey inválida");
      const corpo = await lerCorpo(req);
      if (!corpo.eventos || !Array.isArray(corpo.eventos) || corpo.eventos.length === 0) {
        return erro(res, 400, "Payload inválido", "campo obrigatório: eventos (array)");
      }
      const tipos = ["porta_aberta", "porta_fechada", "porta_travada", "energia_falta", "energia_retorno", "rede_falta", "rede_retorno", "abertura_forcada"];
      for (const ev of corpo.eventos) {
        if (!ev.tipo || !tipos.includes(ev.tipo) || !ev.quando) {
          return erro(res, 400, "Payload inválido", `evento precisa de tipo válido (${tipos.join(", ")}) e quando`);
        }
      }
      for (const ev of corpo.eventos) {
        estado.eventos.push({ lockerId: locker.lockerId, ...ev, recebidoEm: new Date().toISOString() });
      }
      return ok(res, { aceitos: corpo.eventos.length, totalArmazenado: estado.eventos.length }, 201);
    },
  },
  {
    // Contrato item 3: GET /api/lockers/{lockerId}/comandos
    metodo: "GET",
    padrao: /^\/api\/lockers\/([^/]+)\/comandos$/,
    handler: async (req, res, m) => {
      const locker = autenticar(m[1], req);
      if (!locker) return erro(res, 401, "apiKey inválida");
      const fila = (estado.comandos.get(locker.lockerId) || []).filter((c) => c.pendente);
      return ok(res, { comandos: fila });
    },
  },
  {
    // Contrato item 3: POST /api/comandos/{id}/executado
    metodo: "POST",
    padrao: /^\/api\/comandos\/([^/]+)\/executado$/,
    handler: async (req, res, m) => {
      for (const fila of estado.comandos.values()) {
        const cmd = fila.find((c) => c.id === m[1]);
        if (cmd) {
          cmd.pendente = false;
          cmd.executadoEm = new Date().toISOString();
          return ok(res, { ok: true, comandoId: cmd.id });
        }
      }
      return erro(res, 404, "Comando não encontrado");
    },
  },
  {
    // Contrato item 4: POST /api/lockers/{lockerId}/sync
    metodo: "POST",
    padrao: /^\/api\/lockers\/([^/]+)\/sync$/,
    handler: async (req, res, m) => {
      const locker = autenticar(m[1], req);
      if (!locker) return erro(res, 401, "apiKey inválida");
      const corpo = await lerCorpo(req);
      const eventos = Array.isArray(corpo.eventos) ? corpo.eventos : [];
      const retiradas = Array.isArray(corpo.retiradas) ? corpo.retiradas : [];
      if (eventos.length === 0 && retiradas.length === 0) {
        return erro(res, 400, "Payload inválido", "envie eventos e/ou retiradas");
      }
      // Processa tudo em ordem de `quando` (eventos e retiradas juntos).
      const itens = [
        ...eventos.map((e) => ({ ...e, _kind: "evento" })),
        ...retiradas.map((r) => ({ ...r, _kind: "retirada" })),
      ].sort((a, b) => String(a.quando).localeCompare(String(b.quando)));

      const resultado = { eventosAceitos: 0, retiradasProcessadas: [], retiradasRejeitadas: [] };
      const portasAfetadas = new Set();

      for (const item of itens) {
        if (item._kind === "evento") {
          if (!item.tipo || !item.quando) continue;
          estado.eventos.push({ lockerId: locker.lockerId, ...item, recebidoEm: new Date().toISOString() });
          resultado.eventosAceitos += 1;
        } else {
          // Retirada offline: valida código e TTL contra o estado canônico.
          const resultadoRetirada = retirarPorCodigo(locker, item.codigoUso, item.quando);
          if (resultadoRetirada.code === 200) {
            resultado.retiradasProcessadas.push({
              codigoUso: item.codigoUso,
              portaId: resultadoRetirada.corpo.portaId,
              quando: item.quando,
            });
            portasAfetadas.add(resultadoRetirada.corpo.portaId);
          } else {
            resultado.retiradasRejeitadas.push({
              codigoUso: item.codigoUso,
              quando: item.quando,
              code: resultadoRetirada.code,
              erro: resultadoRetirada.corpo.erro,
              detalhe: resultadoRetirada.corpo.detalhe,
            });
          }
        }
      }

      // Estado canônico das portas volta ao locker.
      return ok(res, {
        ok: true,
        sincronizadoEm: new Date().toISOString(),
        ...resultado,
        portas: locker.portas.map((p) => ({ id: p.id, tamanho: p.tamanho, estado: p.estado, entregaId: p.entregaId })),
      });
    },
  },
];

// ---------------------------------------------------------------------------
// Servidor
// ---------------------------------------------------------------------------
function criarServidor() {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    for (const rota of rotas) {
      if (rota.metodo !== req.method) continue;
      const m = url.pathname.match(rota.padrao);
      if (m) {
        try {
          return await rota.handler(req, res, m);
        } catch (e) {
          if (e.message === "json invalido") return erro(res, 400, "Payload inválido", "corpo não é JSON válido");
          return erro(res, 500, "Erro interno", e.message);
        }
      }
    }
    return erro(res, 404, "Rota não encontrada", `${req.method} ${url.pathname}`);
  });
}

function iniciar(porta = PORT) {
  return new Promise((resolve) => {
    const servidor = criarServidor();
    servidor.listen(porta, () => resolve(servidor));
  });
}

// Estado zerado (usado entre testes).
function resetarEstado() {
  estado.lockers.clear();
  estado.entregas.clear();
  estado.eventos.length = 0;
  estado.comandos.clear();
  estado.retiradasOffline.length = 0;
  estado.seqEntrega = 100;
  estado.seqComando = 1;
}

module.exports = { criarServidor, iniciar, resetarEstado, estado, condominios, retirarPorCodigo, PORT };
