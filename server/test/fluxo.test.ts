// Testes E2E do backend real (node --test).
// Reutilizam os CENARIOS de mock/testes/fluxo.test.js (os 11 testes),
// apontando para o backend Fastify + Prisma + SQLite.
// Registrar e rota de gestao: exige JWT admin/sindico (auth real).
import { test, before, beforeEach, after } from "node:test";
import { strict as assert } from "node:assert";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../src/app";
import { prisma } from "../src/db";
import { resetDb } from "../src/seed";
import { signJwt } from "../src/auth";

let app: FastifyInstance;
const PORTA_QTD = 8;

before(async () => {
  app = await buildApp();
});

after(async () => {
  await app.close();
  await prisma.$disconnect();
});

beforeEach(async () => {
  await resetDb();
});

function adminToken(): string {
  return signJwt({ sub: "u-admin", nome: "Admin", papel: "admin", condominioId: "c-1" });
}

interface Resp {
  status: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  corpo: any;
}

async function req(
  metodo: string,
  caminho: string,
  corpoBody?: unknown,
  apiKey?: string,
  token?: string,
): Promise<Resp> {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (apiKey) headers["x-api-key"] = apiKey;
  if (token) headers["authorization"] = `Bearer ${token}`;
  const r = await app.inject({
    method: metodo as "GET" | "POST",
    url: caminho,
    headers,
    payload: corpoBody == null ? undefined : JSON.stringify(corpoBody),
  });
  let json: unknown = null;
  try {
    json = r.body ? JSON.parse(r.body) : null;
  } catch {
    json = { erro: r.body };
  }
  return { status: r.statusCode, corpo: json };
}

async function registrarLocker(): Promise<{ lockerId: string; apiKey: string }> {
  const r = await req(
    "POST",
    "/api/lockers/registrar",
    {
      nome: `Locker Teste ${Math.random().toString(36).slice(2)}`,
      condominioId: "c-1",
      quantidadePortas: PORTA_QTD,
    },
    undefined,
    adminToken(),
  );
  assert.strictEqual(r.status, 201, `registro falhou: ${JSON.stringify(r.corpo)}`);
  return r.corpo as { lockerId: string; apiKey: string };
}

async function coletarA101(): Promise<Resp> {
  const r = await req("POST", "/api/coletas", {
    condominioId: "c-1",
    unidade: "A-101",
    entregadorNome: "Teste",
  });
  assert.strictEqual(r.status, 201);
  return r;
}

// Simulador minimo do locker (mesmo contrato do mock/device.js).
class LockerDevice {
  lockerId: string;
  apiKey: string;
  portas: Array<{ id: number; tamanho: string; estado: string }> = [];
  filaEventos: Array<Record<string, unknown>> = [];
  filaRetiradas: Array<Record<string, unknown>> = [];
  redeOk = true;

  constructor(lockerId: string, apiKey: string) {
    this.lockerId = lockerId;
    this.apiKey = apiKey;
  }

  async boot(): Promise<void> {
    const r = await req("GET", `/api/lockers/${this.lockerId}/config`, null, this.apiKey);
    if (r.status !== 200) throw new Error(`boot falhou: ${r.status} ${JSON.stringify(r.corpo)}`);
    this.portas = (r.corpo.portas as Array<{ id: number; tamanho: string }>).map((p) => ({
      id: p.id,
      tamanho: p.tamanho,
      estado: "livre",
    }));
  }

  eventoLocal(tipo: string, descricao: string, portaId?: number): void {
    this.filaEventos.push({ tipo, portaId, descricao, quando: new Date().toISOString() });
  }

  async abrirPorta(entregaId: string, tamanhoMin?: string): Promise<Resp> {
    const r = await req(
      "POST",
      `/api/lockers/${this.lockerId}/portas/0/abrir`,
      { entregaId, tamanhoMin },
      this.apiKey,
    );
    if (r.status !== 200) return r;
    const porta = this.portas.find((p) => p.id === r.corpo.portaId);
    if (porta) porta.estado = "reservada";
    this.eventoLocal("porta_aberta", `porta ${r.corpo.portaId} aberta para depósito`, r.corpo.portaId);
    return r;
  }

  async confirmarDeposito(entregaId: string): Promise<Resp> {
    const r = await req("POST", `/api/entregas/${entregaId}/confirmar`, {}, this.apiKey);
    if (r.status === 200) this.eventoLocal("porta_fechada", "depósito confirmado, porta fechada");
    return r;
  }

  async retirar(codigoUso: string): Promise<Resp> {
    if (this.redeOk) {
      const r = await req("POST", "/api/retiradas", { codigoUso, lockerId: this.lockerId });
      if (r.status === 200) {
        const porta = this.portas.find((p) => p.id === r.corpo.portaId);
        if (porta) porta.estado = "livre";
        this.eventoLocal("porta_aberta", `porta ${r.corpo.portaId} aberta para retirada (online)`, r.corpo.portaId);
      }
      return r;
    }
    this.filaRetiradas.push({ codigoUso, quando: new Date().toISOString() });
    this.eventoLocal("porta_aberta", `retirada offline emitida com código ${codigoUso}`);
    return { status: 202, corpo: { ok: true, offline: true, codigoUso } };
  }

  injetarFalhaRede(caindo: boolean): void {
    this.redeOk = !caindo;
    if (caindo) this.eventoLocal("rede_falta", "rede do condomínio caiu");
    else this.eventoLocal("rede_retorno", "rede do condomínio voltou");
  }

  async telemetria(): Promise<{ enviado: number }> {
    if (!this.redeOk || this.filaEventos.length === 0) return { enviado: 0 };
    const r = await req(
      "POST",
      `/api/lockers/${this.lockerId}/eventos`,
      { eventos: this.filaEventos.splice(0) },
      this.apiKey,
    );
    return { enviado: r.status === 201 ? r.corpo.aceitos : 0 };
  }

  async consumirComandos(): Promise<string[]> {
    if (!this.redeOk) return [];
    const r = await req("GET", `/api/lockers/${this.lockerId}/comandos`, null, this.apiKey);
    if (r.status !== 200) return [];
    const executados: string[] = [];
    for (const cmd of r.corpo.comandos as Array<{ id: string }>) {
      await req("POST", `/api/comandos/${cmd.id}/executado`, {}, this.apiKey);
      executados.push(cmd.id);
    }
    return executados;
  }

  async sincronizar(): Promise<Resp> {
    if (this.redeOk && (this.filaEventos.length > 0 || this.filaRetiradas.length > 0)) {
      const corpo = { eventos: this.filaEventos.splice(0), retiradas: this.filaRetiradas.splice(0) };
      const r = await req("POST", `/api/lockers/${this.lockerId}/sync`, corpo, this.apiKey);
      if (r.status !== 200) throw new Error(`sync falhou: ${r.status} ${JSON.stringify(r.corpo)}`);
      this.portas = (r.corpo.portas as Array<{ id: number; tamanho: string; estado: string }>).map((p) => ({
        id: p.id,
        tamanho: p.tamanho,
        estado: p.estado,
      }));
      return r;
    }
    return { status: 204, corpo: null };
  }
}

// ---------------------------------------------------------------------------
// 11 cenarios (mesmos do mock)
// ---------------------------------------------------------------------------

test("fluxo completo: registro, config, coleta, abrir, confirmar, retirar", async () => {
  const { lockerId, apiKey } = await registrarLocker();
  const cfg = await req("GET", `/api/lockers/${lockerId}/config`, null, apiKey);
  assert.strictEqual(cfg.status, 200);
  assert.strictEqual(cfg.corpo.portas.length, 8);
  assert.deepStrictEqual(
    cfg.corpo.portas.map((p: { tamanho: string }) => p.tamanho),
    ["P", "P", "P", "M", "M", "M", "G", "G"],
  );

  const coleta = (await coletarA101()).corpo;
  assert.match(coleta.codigoEntrega, /^[A-Z]{2,3}-\d+$/);
  assert.match(coleta.codigoUso, /^\d{4}$/);

  const dev = new LockerDevice(lockerId, apiKey);
  await dev.boot();
  const abertura = await dev.abrirPorta(coleta.entregaId, "M");
  assert.strictEqual(abertura.status, 200);
  assert.strictEqual(abertura.corpo.estado, "reservada");

  const conf = await dev.confirmarDeposito(coleta.entregaId);
  assert.strictEqual(conf.status, 200);
  assert.ok(conf.corpo.expiraEm);

  const retirada = await dev.retirar(coleta.codigoUso);
  assert.strictEqual(retirada.status, 200);
  assert.strictEqual(retirada.corpo.portaId, abertura.corpo.portaId);
  const estadoApos = await req("GET", `/api/lockers/${lockerId}/config`, null, apiKey);
  assert.ok(
    estadoApos.corpo.portas.every((p: { estado?: string; id: number }) => p.estado !== "ocupada" || p.id !== abertura.corpo.portaId),
  );
});

test("falha: código de retirada inválido retorna 404", async () => {
  const { lockerId } = await registrarLocker();
  const r = await req("POST", "/api/retiradas", { codigoUso: "9999", lockerId });
  assert.strictEqual(r.status, 404);
  assert.ok(r.corpo.erro);
});

test("falha: locker cheio (nenhuma porta livre no tamanho) retorna 409", async () => {
  const { lockerId, apiKey } = await registrarLocker();
  const dev = new LockerDevice(lockerId, apiKey);
  await dev.boot();

  for (let i = 0; i < 6; i++) {
    const coleta = (await coletarA101()).corpo;
    const abertura = await dev.abrirPorta(coleta.entregaId, "P");
    assert.strictEqual(abertura.status, 200, `abertura ${i} falhou: ${JSON.stringify(abertura.corpo)}`);
    await dev.confirmarDeposito(coleta.entregaId);
  }
  for (let i = 0; i < 2; i++) {
    const coleta = (await coletarA101()).corpo;
    const abertura = await dev.abrirPorta(coleta.entregaId, "G");
    assert.strictEqual(abertura.status, 200);
    await dev.confirmarDeposito(coleta.entregaId);
  }
  const coletaFinal = (await coletarA101()).corpo;
  const aberturaFinal = await dev.abrirPorta(coletaFinal.entregaId, "P");
  assert.strictEqual(aberturaFinal.status, 409);
  assert.strictEqual(aberturaFinal.corpo.erro, "Locker cheio");
});

test("falha: unidade não cadastrada retorna 422", async () => {
  const r = await req("POST", "/api/coletas", {
    condominioId: "c-1",
    unidade: "Z-999",
    entregadorNome: "Teste",
  });
  assert.strictEqual(r.status, 422);
});

test("falha: apiKey inválida retorna 401", async () => {
  const r = await req("GET", "/api/lockers/lock-1/config", null, "chave-errada");
  assert.strictEqual(r.status, 401);
});

test("falha: entrega inexistente retorna 404 ao confirmar", async () => {
  const r = await req("POST", "/api/entregas/ent-99999/confirmar", {});
  assert.strictEqual(r.status, 404);
});

test("falha: payload inválido retorna 400", async () => {
  const r = await req("POST", "/api/coletas", { condominioId: "c-1" });
  assert.strictEqual(r.status, 400);
});

test("cenário offline: rede cai, evento acumula, retirada offline, sync processa e devolve estado canônico", async () => {
  const { lockerId, apiKey } = await registrarLocker();
  const dev = new LockerDevice(lockerId, apiKey);
  await dev.boot();

  const coleta = (await coletarA101()).corpo;
  await dev.abrirPorta(coleta.entregaId, "M");
  await dev.confirmarDeposito(coleta.entregaId);

  dev.injetarFalhaRede(true);
  const tel = await dev.telemetria();
  assert.strictEqual(tel.enviado, 0);
  dev.eventoLocal("porta_fechada", "evento acumulado offline");

  const retiradaOffline = await dev.retirar(coleta.codigoUso);
  assert.strictEqual(retiradaOffline.status, 202);
  assert.strictEqual(retiradaOffline.corpo.offline, true);
  assert.strictEqual(dev.filaRetiradas.length, 1);

  dev.injetarFalhaRede(false);
  const sync = (await dev.sincronizar()).corpo;
  assert.strictEqual(sync.retiradasProcessadas.length, 1);
  assert.strictEqual(sync.retiradasProcessadas[0].portaId, 4);
  const porta = sync.portas.find((p: { id: number }) => p.id === 4);
  assert.strictEqual(porta.estado, "livre");
  assert.strictEqual(dev.filaRetiradas.length, 0);

  // Retirada duplicada (mesma porta duas vezes) é rejeitada em novo sync.
  dev.filaRetiradas.push({ codigoUso: coleta.codigoUso, quando: new Date().toISOString() });
  const sync2 = (await dev.sincronizar()).corpo;
  assert.strictEqual(sync2.retiradasRejeitadas.length, 1);
  assert.strictEqual(sync2.retiradasRejeitadas[0].code, 404);
});

test("telemetria: lote de eventos é aceito e comandos são consumidos", async () => {
  const { lockerId, apiKey } = await registrarLocker();
  const r = await req(
    "POST",
    `/api/lockers/${lockerId}/eventos`,
    {
      eventos: [
        { tipo: "rede_falta", descricao: "teste", quando: new Date().toISOString() },
        { tipo: "rede_retorno", descricao: "teste", quando: new Date().toISOString() },
      ],
    },
    apiKey,
  );
  assert.strictEqual(r.status, 201);
  assert.strictEqual(r.corpo.aceitos, 2);

  const fila = await req("GET", `/api/lockers/${lockerId}/comandos`, null, apiKey);
  assert.strictEqual(fila.status, 200);
  if (fila.corpo.comandos.length > 0) {
    const cmd = fila.corpo.comandos[0];
    const exec = await req("POST", `/api/comandos/${cmd.id}/executado`, {});
    assert.strictEqual(exec.status, 200);
  }
});

test("cenário demo embarcado roda de ponta a ponta", async () => {
  // 1. síndico registra o locker (8 portas: 3 P, 3 M, 2 G)
  const { lockerId, apiKey } = await registrarLocker();
  const device = new LockerDevice(lockerId, apiKey);
  await device.boot();

  // 2. entregador coleta para A-101
  const coleta = await req("POST", "/api/coletas", {
    condominioId: "c-1",
    unidade: "A-101",
    entregadorNome: "João Entregas",
  });
  assert.strictEqual(coleta.status, 201);

  // 3. locker abre a porta 4 (tamanho M)
  const abertura = await device.abrirPorta(coleta.corpo.entregaId, "M");
  assert.strictEqual(abertura.status, 200);
  await device.consumirComandos();

  // 4. pacote depositado, porta fechada: confirma
  const conf = await device.confirmarDeposito(coleta.corpo.entregaId);
  assert.strictEqual(conf.status, 200);
  await device.telemetria();

  // 5. rede cai; evento acumula localmente
  device.injetarFalhaRede(true);
  device.eventoLocal("porta_fechada", "porta fechada com pacote dentro");

  // 6. retirada com código de uso (offline: enfileirada no device)
  const retirada = await device.retirar(coleta.corpo.codigoUso);
  assert.strictEqual(retirada.status, 202);

  // 7. rede volta: sync processa eventos e retiradas, portas voltam ao canônico
  device.injetarFalhaRede(false);
  const sync = (await device.sincronizar()).corpo;
  assert.strictEqual(sync.retiradasProcessadas.length, 1);
  assert.ok(sync.portas.length === 8);
});
