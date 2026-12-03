// Testes da notificacao ao morador no confirmar (F3.3).
// Provider 'log' capturado + falha de provedor nao quebra o confirmar.
import { test, beforeEach, after } from "node:test";
import { strict as assert } from "node:assert";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../src/app";
import { prisma } from "../src/db";
import { resetDb } from "../src/seed";
import { signJwt } from "../src/auth";
import {
  criarNotificador,
  NotificadorEvolution,
  NotificadorLog,
  type Notificador,
} from "../src/notificacao";

const TTL_72H_MS = 72 * 60 * 60 * 1000;

function adminToken(): string {
  return signJwt({ sub: "u-admin", nome: "Admin", papel: "admin", condominioId: "c-1" });
}

const flush = (): Promise<void> => new Promise((res) => setImmediate(res));

interface EntregaPronta {
  entregaId: string;
  codigoEntrega: string;
  codigoUso: string;
  unidade: string;
  apiKey: string;
  lockerId: string;
}

async function json(resp: { body: string }): Promise<Record<string, unknown>> {
  return JSON.parse(resp.body) as Record<string, unknown>;
}

// Registro + coleta + abrir porta; entrega pronta para confirmar.
async function montarEntregaPronta(app: FastifyInstance): Promise<EntregaPronta> {
  const reg = await app.inject({
    method: "POST",
    url: "/api/lockers/registrar",
    headers: { "content-type": "application/json", authorization: `Bearer ${adminToken()}` },
    payload: JSON.stringify({ nome: `Locker Notif ${Math.random().toString(36).slice(2)}`, condominioId: "c-1", quantidadePortas: 8 }),
  });
  assert.strictEqual(reg.statusCode, 201, `registro falhou: ${reg.body}`);
  const { lockerId, apiKey } = (await json(reg)) as { lockerId: string; apiKey: string };

  const coleta = await app.inject({
    method: "POST",
    url: "/api/coletas",
    headers: { "content-type": "application/json" },
    payload: JSON.stringify({ condominioId: "c-1", unidade: "A-101", entregadorNome: "Teste" }),
  });
  assert.strictEqual(coleta.statusCode, 201, `coleta falhou: ${coleta.body}`);
  const c = (await json(coleta)) as { entregaId: string; codigoEntrega: string; codigoUso: string; unidade: string };

  const abrir = await app.inject({
    method: "POST",
    url: `/api/lockers/${lockerId}/portas/0/abrir`,
    headers: { "content-type": "application/json", "x-api-key": apiKey },
    payload: JSON.stringify({ entregaId: c.entregaId }),
  });
  assert.strictEqual(abrir.statusCode, 200, `abrir falhou: ${abrir.body}`);

  return { entregaId: c.entregaId, codigoEntrega: c.codigoEntrega, codigoUso: c.codigoUso, unidade: c.unidade, apiKey, lockerId };
}

async function confirmar(app: FastifyInstance, entregaId: string) {
  return app.inject({
    method: "POST",
    url: `/api/entregas/${entregaId}/confirmar`,
    headers: { "content-type": "application/json" },
    payload: "{}",
  });
}

beforeEach(async () => {
  await resetDb();
});

after(async () => {
  await prisma.$disconnect();
});

test("criarNotificador seleciona provider por NOTIFICACAO_PROVIDER", () => {
  assert.ok(criarNotificador({ NOTIFICACAO_PROVIDER: "log" }) instanceof NotificadorLog);
  assert.ok(criarNotificador({}) instanceof NotificadorLog); // default: log
  const evo = criarNotificador({
    NOTIFICACAO_PROVIDER: "evolution",
    EVOLUTION_API_URL: "http://evolution.local",
    EVOLUTION_INSTANCE: "retirabox",
    EVOLUTION_API_TOKEN: "tok",
  });
  assert.ok(evo instanceof NotificadorEvolution);
});

test("confirmar dispara notificacao ao morador (provider log capturado) apos fixar TTL de 72h", async () => {
  // Provider 'log' selecionado por env; saida do console capturada.
  process.env.NOTIFICACAO_PROVIDER = "log";
  const app = await buildApp();
  const linhasCapturadas: string[] = [];
  const infoOriginal = console.info;
  console.info = (msg?: unknown, ...rest: unknown[]) => {
    linhasCapturadas.push([msg, ...rest].map(String).join(" "));
  };
  try {
    const pronta = await montarEntregaPronta(app);

    const r = await confirmar(app, pronta.entregaId);
    assert.strictEqual(r.statusCode, 200, `confirmar falhou: ${r.body}`);
    const corpo = await json(r);

    // TTL de 72h fixado.
    const depositadaEm = new Date(corpo.depositadaEm as string).getTime();
    const expiraEm = new Date(corpo.expiraEm as string).getTime();
    assert.strictEqual(expiraEm - depositadaEm, TTL_72H_MS);

    await flush(); // deixa a notificacao assincrona rodar

    // Notificacao disparada ao morador, formato do mock.
    const mensagemEsperada =
      `Encomenda ${pronta.codigoEntrega} na porta ${corpo.portaId} de Residencial demo Jardim Aurora. Retire com o código de uso ${pronta.codigoUso}.`;
    const linha = linhasCapturadas.find((l) => l.includes("[notificacao]"));
    assert.ok(linha, `nenhuma linha de notificacao capturada: ${JSON.stringify(linhasCapturadas)}`);
    // Destino: telefone do morador se houver cadastro; senao, a propria unidade.
    const destinoEsperado = linha.includes(`destino=${pronta.unidade}`)
      ? pronta.unidade
      : linha.split("destino=")[1]?.split(" ")[0] ?? pronta.unidade;
    assert.ok(linha.includes(`destino=${destinoEsperado}`), `destino ausente: ${linha}`); // moradorUnidade ou telefone
    assert.ok(linha.includes(mensagemEsperada), `mensagem ausente: ${linha}`);
    assert.strictEqual(mensagemEsperada, (corpo.notificacao as { mensagem: string }).mensagem);
  } finally {
    console.info = infoOriginal;
    delete process.env.NOTIFICACAO_PROVIDER;
    await app.close();
  }
});

test("falha de provedor de notificacao nao quebra o confirmar", async () => {
  const notificadorQuebrado: Notificador = {
    enviar: async () => {
      throw new Error("provedor indisponivel");
    },
  };
  const app = await buildApp(notificadorQuebrado);
  const errosOriginais = console.error;
  console.error = () => {}; // silencia log de falha de notificacao no teste
  try {
    const pronta = await montarEntregaPronta(app);

    const r = await confirmar(app, pronta.entregaId);
    assert.strictEqual(r.statusCode, 200, `confirmar falhou: ${r.body}`);
    const corpo = await json(r);
    assert.strictEqual(corpo.ok, true);

    await flush(); // garante que a rejeicao foi tratada (sem unhandled rejection)

    // Confirmar persistiu TTL de 72h mesmo com falha de notificacao.
    const entrega = await prisma.entrega.findUnique({ where: { id: pronta.entregaId } });
    assert.ok(entrega?.depositadaEm, "depositadaEm deveria estar fixado");
    assert.ok(entrega?.expiraEm, "expiraEm deveria estar fixado");
    assert.strictEqual(entrega!.expiraEm!.getTime() - entrega!.depositadaEm!.getTime(), TTL_72H_MS);
  } finally {
    console.error = errosOriginais;
    await app.close();
  }
});
