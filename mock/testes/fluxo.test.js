// Testes E2E do mock do locker (node --test).
// Cobre o fluxo completo do contrato e cenários de falha.
"use strict";

const test = require("node:test");
const assert = require("node:assert");
const http = require("http");

const backend = require("../servidor");
const { criarDevice, requisicao } = require("../device");

let servidor;
const PORTA = 4010;

test.before(async () => {
  backend.resetarEstado();
  servidor = await backend.iniciar(PORTA);
});

test.after(() => {
  servidor.close();
});

async function registrarLocker() {
  const r = await requisicao("POST", "/api/lockers/registrar", {
    nome: `Locker Teste ${Math.random().toString(36).slice(2)}`,
    condominioId: "c-1",
    quantidadePortas: 8,
  });
  assert.strictEqual(r.status, 201);
  return r.corpo;
}

async function coletarA101() {
  const r = await requisicao("POST", "/api/coletas", {
    condominioId: "c-1",
    unidade: "A-101",
    entregadorNome: "Teste",
  });
  assert.strictEqual(r.status, 201);
  return r.corpo;
}

test("fluxo completo: registro, config, coleta, abrir, confirmar, retirar", async () => {
  // Registro e config
  const { lockerId, apiKey } = await registrarLocker();
  const cfg = await requisicao("GET", `/api/lockers/${lockerId}/config`, null, apiKey);
  assert.strictEqual(cfg.status, 200);
  assert.strictEqual(cfg.corpo.portas.length, 8);
  assert.deepStrictEqual(cfg.corpo.portas.map((p) => p.tamanho), ["P", "P", "P", "M", "M", "M", "G", "G"]);

  // Coleta para A-101
  const coleta = await coletarA101();
  assert.match(coleta.codigoEntrega, /^[A-Z]{2,3}-\d+$/);
  assert.match(coleta.codigoUso, /^\d{4}$/);

  // Abrir porta (reserva)
  const dev = criarDevice({ lockerId, apiKey });
  await dev.boot();
  const abertura = await dev.abrirPorta(coleta.entregaId, "M");
  assert.strictEqual(abertura.status, 200);
  assert.strictEqual(abertura.corpo.estado, "reservada");

  // Confirmar (ocupada, TTL 72h)
  const conf = await dev.confirmarDeposito(coleta.entregaId);
  assert.strictEqual(conf.status, 200);
  assert.ok(conf.corpo.expiraEm);

  // Retirada com o código de uso (livre de novo)
  const retirada = await dev.retirar(coleta.codigoUso);
  assert.strictEqual(retirada.status, 200);
  assert.strictEqual(retirada.corpo.portaId, abertura.corpo.portaId);
  const estadoApos = await requisicao("GET", `/api/lockers/${lockerId}/config`, null, apiKey);
  assert.ok(estadoApos.corpo.portas.every((p) => p.estado !== "ocupada" || p.id !== abertura.corpo.portaId));
});

test("falha: código de retirada inválido retorna 404", async () => {
  const { lockerId } = await registrarLocker();
  const r = await requisicao("POST", "/api/retiradas", { codigoUso: "9999", lockerId });
  assert.strictEqual(r.status, 404);
  assert.ok(r.corpo.erro);
});

test("falha: locker cheio (nenhuma porta livre no tamanho) retorna 409", async () => {
  const { lockerId, apiKey } = await registrarLocker();
  const dev = criarDevice({ lockerId, apiKey });
  await dev.boot();

  // Ocupa as 3 portas P e as 3 M (tamanho mínimo P).
  for (let i = 0; i < 6; i++) {
    const coleta = await coletarA101();
    const abertura = await dev.abrirPorta(coleta.entregaId, "P");
    assert.strictEqual(abertura.status, 200, `abertura ${i} falhou: ${JSON.stringify(abertura.corpo)}`);
    await dev.confirmarDeposito(coleta.entregaId);
  }
  // Sétima coleta com tamanhoMin P não tem porta P nem M: só sobra G, que
  // não atende tamanhoMin P? No contrato, tamanhoMin P aceita P/M/G. Para
  // forçar locker cheio usamos tamanhoMin G (só as 2 portas G servem).
  for (let i = 0; i < 2; i++) {
    const coleta = await coletarA101();
    const abertura = await dev.abrirPorta(coleta.entregaId, "G");
    assert.strictEqual(abertura.status, 200);
    await dev.confirmarDeposito(coleta.entregaId);
  }
  const coletaFinal = await coletarA101();
  const aberturaFinal = await dev.abrirPorta(coletaFinal.entregaId, "P");
  assert.strictEqual(aberturaFinal.status, 409);
  assert.strictEqual(aberturaFinal.corpo.erro, "Locker cheio");
});

test("falha: unidade não cadastrada retorna 422", async () => {
  const r = await requisicao("POST", "/api/coletas", {
    condominioId: "c-1",
    unidade: "Z-999",
    entregadorNome: "Teste",
  });
  assert.strictEqual(r.status, 422);
});

test("falha: apiKey inválida retorna 401", async () => {
  const r = await requisicao("GET", "/api/lockers/lock-1/config", null, "chave-errada");
  assert.strictEqual(r.status, 401);
});

test("falha: entrega inexistente retorna 404 ao confirmar", async () => {
  const r = await requisicao("POST", "/api/entregas/ent-99999/confirmar", {});
  assert.strictEqual(r.status, 404);
});

test("falha: payload inválido retorna 400", async () => {
  const r = await requisicao("POST", "/api/coletas", { condominioId: "c-1" });
  assert.strictEqual(r.status, 400);
});

test("cenário offline: rede cai, evento acumula, retirada offline, sync processa e devolve estado canônico", async () => {
  const { lockerId, apiKey } = await registrarLocker();
  const dev = criarDevice({ lockerId, apiKey, log: () => {} });
  await dev.boot();

  // Fluxo online até o depósito
  const coleta = await coletarA101();
  await dev.abrirPorta(coleta.entregaId, "M");
  await dev.confirmarDeposito(coleta.entregaId);

  // Rede cai: telemetria não envia (fila acumula)
  dev.injetarFalhaRede(true);
  const tel = await dev.telemetria();
  assert.strictEqual(tel.enviado, 0);
  dev.eventoLocal("porta_fechada", "evento acumulado offline");

  // Retirada offline: enfileira no device
  const retiradaOffline = await dev.retirar(coleta.codigoUso);
  assert.strictEqual(retiradaOffline.status, 202);
  assert.strictEqual(retiradaOffline.corpo.offline, true);
  assert.strictEqual(dev.filaRetiradas.length, 1);

  // Rede volta: sync processa e devolve estado canônico
  dev.injetarFalhaRede(false);
  const sync = await dev.sincronizar();
  assert.strictEqual(sync.retiradasProcessadas.length, 1);
  assert.strictEqual(sync.retiradasProcessadas[0].portaId, 4);
  const porta = sync.portas.find((p) => p.id === 4);
  assert.strictEqual(porta.estado, "livre");
  assert.strictEqual(dev.filaRetiradas.length, 0);

  // Retirada duplicada (mesma porta duas vezes) é rejeitada em novo sync
  const sync2 = await (async () => {
    dev.filaRetiradas.push({ codigoUso: coleta.codigoUso, quando: new Date().toISOString() });
    return dev.sincronizar();
  })();
  assert.strictEqual(sync2.retiradasRejeitadas.length, 1);
  assert.strictEqual(sync2.retiradasRejeitadas[0].code, 404);
});

test("telemetria: lote de eventos é aceito e comandos são consumidos", async () => {
  const { lockerId, apiKey } = await registrarLocker();
  const r = await requisicao("POST", `/api/lockers/${lockerId}/eventos`, {
    eventos: [
      { tipo: "rede_falta", descricao: "teste", quando: new Date().toISOString() },
      { tipo: "rede_retorno", descricao: "teste", quando: new Date().toISOString() },
    ],
  }, apiKey);
  assert.strictEqual(r.status, 201);
  assert.strictEqual(r.corpo.aceitos, 2);

  const fila = await requisicao("GET", `/api/lockers/${lockerId}/comandos`, null, apiKey);
  assert.strictEqual(fila.status, 200);
  if (fila.corpo.comandos.length > 0) {
    const cmd = fila.corpo.comandos[0];
    const exec = await requisicao("POST", `/api/comandos/${cmd.id}/executado`, {});
    assert.strictEqual(exec.status, 200);
  }
});

test("cenário demo embarcado roda de ponta a ponta", async () => {
  backend.resetarEstado();
  servidor.close();
  servidor = await backend.iniciar(PORTA);
  await new Promise((r) => setTimeout(r, 100));
  const { principal } = require("../demo");
  await principal();
});
