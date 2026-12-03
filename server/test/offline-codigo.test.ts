// Testes do codigo de retirada OFFLINE deterministico (server/src/offline-codigo.ts).
// Funcao exata + validacao no sync.
import { test } from "node:test";
import { strict as assert } from "node:assert";
import { createHmac } from "node:crypto";
import {
  CODIGO_OFFLINE_DIGITOS,
  CODIGO_OFFLINE_MODULO,
  codigoRetiradaOffline,
  diaUtc,
  validarCodigoRetiradaOffline,
} from "../src/offline-codigo";
import { buildApp } from "../src/app";
import { prisma } from "../src/db";
import { resetDb } from "../src/seed";
import { signJwt } from "../src/auth";

test("codigoRetiradaOffline: 4 digitos deterministicos", () => {
  const c = codigoRetiradaOffline("chave-locker", "2026-12-02", 0);
  assert.match(c, /^\d{4}$/);
  assert.strictEqual(c.length, CODIGO_OFFLINE_DIGITOS);
  // mesma entrada sempre mesmo codigo
  assert.strictEqual(codigoRetiradaOffline("chave-locker", "2026-12-02", 0), c);
  assert.strictEqual(CODIGO_OFFLINE_MODULO, 10000);
});

test("codigoRetiradaOffline: independente de contador, dia e chave", () => {
  const base = codigoRetiradaOffline("k", "2026-12-02", 0);
  // nao prova que sao diferentes, mas exercita variacao; reproducibilidade e o ponto
  assert.strictEqual(codigoRetiradaOffline("k", "2026-12-02", 0), base);
  assert.ok(codigoRetiradaOffline("k", "2026-12-02", 1).length === 4);
  assert.ok(codigoRetiradaOffline("k", "2026-12-03", 0).length === 4);
  assert.ok(codigoRetiradaOffline("outra-chave", "2026-12-02", 0).length === 4);
});

test("codigoRetiradaOffline: reproduz HMAC-SHA256 truncado a 4 digitos", () => {
  const chave = "apikey-do-locker";
  const dia = "2026-12-02";
  const contador = 7;
  const mensagem = `${dia}|${contador}`;
  const digest = createHmac("sha256", chave).update(mensagem, "utf8").digest();
  const esperado = (digest.readUInt32BE(0) % 10000).toString().padStart(4, "0");
  assert.strictEqual(codigoRetiradaOffline(chave, dia, contador), esperado);
});

test("codigoRetiradaOffline: rejeita entrada invalida", () => {
  assert.throws(() => codigoRetiradaOffline("", "2026-12-02", 0));
  assert.throws(() => codigoRetiradaOffline("k", "02/12/2026", 0));
  assert.throws(() => codigoRetiradaOffline("k", "2026-12-02", -1));
  assert.throws(() => codigoRetiradaOffline("k", "2026-12-02", 1.5));
});

test("validarCodigoRetiradaOffline: aceita correto e rejeita adulterado", () => {
  const c = codigoRetiradaOffline("k", "2026-12-02", 3);
  assert.strictEqual(validarCodigoRetiradaOffline("k", "2026-12-02", 3, c), true);
  assert.strictEqual(validarCodigoRetiradaOffline("k", "2026-12-02", 3, "0000" === c ? "0001" : "0000"), false);
  assert.strictEqual(validarCodigoRetiradaOffline("k", "2026-12-02", 4, c), false);
  assert.strictEqual(validarCodigoRetiradaOffline("outra", "2026-12-02", 3, c), false);
  assert.strictEqual(validarCodigoRetiradaOffline("k", "2026-12-02", 3, "abc"), false);
  assert.strictEqual(validarCodigoRetiradaOffline("k", "2026-12-02", 3, "123"), false);
});

test("diaUtc: YYYY-MM-DD UTC", () => {
  assert.strictEqual(diaUtc("2026-12-02T23:59:59.999Z"), "2026-12-02");
  assert.strictEqual(diaUtc(new Date("2026-12-02T00:00:00Z")), "2026-12-02");
});

test("validação no sync: codigoOffline HMAC validado no POST /api/lockers/{id}/sync", async () => {
  await resetDb();
  const app = await buildApp();
  const token = signJwt({ sub: "u-admin", nome: "Admin", papel: "admin", condominioId: "c-1" });

  // registrar locker
  const reg = await app.inject({
    method: "POST",
    url: "/api/lockers/registrar",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    payload: JSON.stringify({ nome: "Locker Offline Sync", condominioId: "c-1", quantidadePortas: 8 }),
  });
  assert.strictEqual(reg.statusCode, 201);
  const { lockerId, apiKey } = reg.json() as { lockerId: string; apiKey: string };

  // coleta + abrir + confirmar
  const col = await app.inject({
    method: "POST",
    url: "/api/coletas",
    headers: { "content-type": "application/json" },
    payload: JSON.stringify({ condominioId: "c-1", unidade: "A-101", entregadorNome: "Teste" }),
  });
  const coleta = col.json() as { entregaId: string; codigoUso: string };
  await app.inject({
    method: "POST",
    url: `/api/lockers/${lockerId}/portas/0/abrir`,
    headers: { "content-type": "application/json", "x-api-key": apiKey },
    payload: JSON.stringify({ entregaId: coleta.entregaId, tamanhoMin: "M" }),
  });
  await app.inject({
    method: "POST",
    url: `/api/entregas/${coleta.entregaId}/confirmar`,
    headers: { "content-type": "application/json", "x-api-key": apiKey },
    payload: JSON.stringify({}),
  });

  // retirada offline com codigo deterministico
  const quando = new Date().toISOString();
  const dia = diaUtc(quando);
  const contador = 0;
  const codigoOffline = codigoRetiradaOffline(apiKey, dia, contador);

  const sync = await app.inject({
    method: "POST",
    url: `/api/lockers/${lockerId}/sync`,
    headers: { "content-type": "application/json", "x-api-key": apiKey },
    payload: JSON.stringify({
      eventos: [],
      retiradas: [{ codigoUso: coleta.codigoUso, codigoOffline, contador, dia, quando }],
    }),
  });
  assert.strictEqual(sync.statusCode, 200);
  const syncBody = sync.json() as { retiradasProcessadas: unknown[]; retiradasRejeitadas: unknown[] };
  assert.strictEqual(syncBody.retiradasProcessadas.length, 1);
  assert.strictEqual(syncBody.retiradasRejeitadas.length, 0);

  // codigo offline adulterado e rejeitado
  const syncRuim = await app.inject({
    method: "POST",
    url: `/api/lockers/${lockerId}/sync`,
    headers: { "content-type": "application/json", "x-api-key": apiKey },
    payload: JSON.stringify({
      eventos: [{ tipo: "rede_retorno", quando }],
      retiradas: [{ codigoUso: coleta.codigoUso, codigoOffline: "0000" === codigoOffline ? "0001" : "0000", contador, dia, quando }],
    }),
  });
  assert.strictEqual(syncRuim.statusCode, 200);
  const ruim = syncRuim.json() as { retiradasRejeitadas: Array<{ erro: string }> };
  assert.strictEqual(ruim.retiradasRejeitadas.length, 1);
  assert.match(ruim.retiradasRejeitadas[0].erro, /offline/i);

  await app.close();
  await prisma.$disconnect();
});
