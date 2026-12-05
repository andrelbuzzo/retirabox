// App Fastify com as rotas do contrato (openspec/changes/contrato-api-locker).
// MESMOS paths, payloads e codigos de erro do mock (mock/servidor.js).
// Erros padronizados { erro, detalhe? } com 400/401/404/409/410/422.
// Auth: x-api-key por locker (device) + JWT usuario (gestao).
import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from "fastify";
import cors from "@fastify/cors";
import { randomBytes } from "node:crypto";
import { prisma } from "./db";
import { seed } from "./seed";
import { siglaCondominio, ordemTamanho, TAMANHOS } from "./sigla";
import { TTL_RETIRADA_MS, retirarPorCodigo } from "./entregas";
import { registrarComando } from "./comandos";
import { criarNotificador, mensagemNotificacao, notificarAsync, type Notificador } from "./notificacao";
import { autenticarUsuario, exigirRoles, signJwt, verificarSenha } from "./auth";
import { diaUtc, validarCodigoRetiradaOffline } from "./offline-codigo";
import type { Locker, Porta, Prisma } from "@prisma/client";

const TIPOS_EVENTO = [
  "porta_aberta",
  "porta_fechada",
  "porta_travada",
  "energia_falta",
  "energia_retorno",
  "rede_falta",
  "rede_retorno",
  "abertura_forcada",
];

type LockerComPortas = Locker & { portas: Porta[] };

class ApiError extends Error {
  constructor(
    public code: number,
    public erro: string,
    public detalhe?: string,
  ) {
    super(erro);
  }
}

function falha(code: number, erro: string, detalhe?: string): never {
  throw new ApiError(code, erro, detalhe);
}

function corpo(req: FastifyRequest): Record<string, unknown> {
  return (req.body ?? {}) as Record<string, unknown>;
}

function headerApiKey(req: FastifyRequest): string | undefined {
  const h = req.headers["x-api-key"];
  return Array.isArray(h) ? h[0] : h;
}

async function autenticarLocker(lockerId: string, apiKey?: string): Promise<LockerComPortas | null> {
  const locker = await prisma.locker.findUnique({
    where: { id: lockerId },
    include: { portas: { orderBy: { id: "asc" } } },
  });
  if (!locker) return null;
  if (!apiKey || apiKey !== locker.apiKey) return null;
  return locker;
}

async function exigirDevice(req: FastifyRequest, lockerId: string): Promise<LockerComPortas> {
  const locker = await autenticarLocker(lockerId, headerApiKey(req));
  if (!locker) falha(401, "apiKey inválida");
  return locker;
}

function exigirGestao(req: FastifyRequest, roles: Array<"sindico" | "morador" | "entregador" | "admin">) {
  let usuario;
  try {
    usuario = autenticarUsuario(req.headers.authorization);
  } catch {
    falha(401, "Não autenticado", "JWT ausente ou inválido no header Authorization: Bearer <token>");
  }
  try {
    exigirRoles(usuario, roles);
  } catch {
    falha(401, "Papel insuficiente", `exige ${roles.join(", ")}`);
  }
  return usuario;
}

function portaLivre(locker: LockerComPortas, tamanhoMin?: string): Porta | undefined {
  const alvo = tamanhoMin ? ordemTamanho(tamanhoMin) : 0;
  if (alvo < 0) return undefined;
  return locker.portas.find((p) => p.estado === "livre" && ordemTamanho(p.tamanho) >= alvo);
}

export async function buildApp(notificador?: Notificador): Promise<FastifyInstance> {
  const app = Fastify({ logger: false });
  // CORS: a demo (Vercel/localhost:3000) chama esta API direto do navegador.
  const corsOrigin = process.env.CORS_ORIGIN?.split(",").filter(Boolean)
    ?? ["http://localhost:3000", "https://retirabox.vercel.app"];
  await app.register(cors, { origin: corsOrigin });
  // Notificacao ao morador apos confirmar (F3.3). Provedor plugavel; injetavel em testes.
  const notificadorAtivo = notificador ?? criarNotificador();

  // JSON invalido -> 400; corpo vazio -> {} (como no mock).
  app.addContentTypeParser("application/json", { parseAs: "string" }, (_req, body, done) => {
    const texto = typeof body === "string" ? body : "";
    if (!texto) {
      done(null, {});
      return;
    }
    try {
      done(null, JSON.parse(texto));
    } catch {
      done(new Error("json invalido"), undefined);
    }
  });

  app.setErrorHandler((err, _req, reply: FastifyReply) => {
    if (err instanceof ApiError) {
      return reply.code(err.code).send(err.detalhe ? { erro: err.erro, detalhe: err.detalhe } : { erro: err.erro });
    }
    const e = err as Error & { statusCode?: number; message?: string };
    if (e.message === "json invalido" || e.statusCode === 400) {
      return reply.code(400).send({ erro: "Payload inválido", detalhe: "corpo não é JSON válido" });
    }
    return reply.code(500).send({ erro: "Erro interno", detalhe: e.message ?? String(err) });
  });

  app.setNotFoundHandler((req, reply) => {
    return reply.code(404).send({ erro: "Rota não encontrada", detalhe: `${req.method} ${req.url}` });
  });

  // ---- Auth usuarios (JWT) ----
  app.post("/api/auth/login", async (req, reply) => {
    const b = corpo(req);
    const email = typeof b.email === "string" ? b.email : "";
    const senha = typeof b.senha === "string" ? b.senha : "";
    if (!email || !senha) falha(400, "Payload inválido", "campos obrigatórios: email, senha");
    const usuario = await prisma.usuario.findUnique({ where: { email } });
    if (!usuario || !verificarSenha(senha, usuario.senhaHash)) falha(401, "Credenciais inválidas");
    const token = signJwt({
      sub: usuario.id,
      nome: usuario.nome,
      papel: usuario.papel,
      condominioId: usuario.condominioId,
      unidade: usuario.unidade,
    });
    return reply.code(200).send({ token, papel: usuario.papel });
  });

  // ---- Contrato item 1: registro e identidade ----

  // POST /api/lockers/registrar (gestao: sindico/admin JWT)
  app.post("/api/lockers/registrar", async (req, reply) => {
    exigirGestao(req, ["sindico", "admin"]);
    const b = corpo(req);
    const nome = typeof b.nome === "string" ? b.nome : "";
    const condominioId = typeof b.condominioId === "string" ? b.condominioId : "";
    const quantidadePortas = b.quantidadePortas;
    const tamanhos = Array.isArray(b.tamanhos) ? (b.tamanhos as string[]) : undefined;

    if (!nome || !condominioId || !quantidadePortas) {
      falha(400, "Payload inválido", "campos obrigatórios: nome, condominioId, quantidadePortas");
    }
    if (!Number.isInteger(quantidadePortas) || (quantidadePortas as number) < 1) {
      falha(400, "Payload inválido", "quantidadePortas deve ser inteiro >= 1");
    }
    const condominio = await prisma.condominio.findUnique({ where: { id: condominioId } });
    if (!condominio) falha(400, "Payload inválido", "condominioId inexistente");

    const duplicado = await prisma.locker.findFirst({ where: { nome } });
    if (duplicado) falha(409, "Locker já registrado", `nome ${nome} já possui lockerId ${duplicado.id}`);

    const lockerId = `lock-${(await prisma.locker.count()) + 1}`;
    const apiKey = randomBytes(16).toString("hex");
    const qtd = quantidadePortas as number;

    await prisma.$transaction(async (tx) => {
      await tx.locker.create({
        data: { id: lockerId, nome, condominioId, apiKey, ttlRetiradaMs: TTL_RETIRADA_MS },
      });
      for (let i = 1; i <= qtd; i++) {
        const tamanho =
          tamanhos && tamanhos[i - 1] ? tamanhos[i - 1] : i <= 3 ? "P" : i <= 6 ? "M" : "G";
        await tx.porta.create({ data: { lockerId, id: i, tamanho, estado: "livre" } });
      }
    });

    return reply.code(201).send({ lockerId, apiKey });
  });

  // GET /api/lockers/{lockerId}/config (device)
  app.get("/api/lockers/:lockerId/config", async (req, reply) => {
    const locker = await exigirDevice(req, (req.params as { lockerId: string }).lockerId);
    return reply.code(200).send({
      lockerId: locker.id,
      nome: locker.nome,
      condominioId: locker.condominioId,
      ttlRetiradaHoras: locker.ttlRetiradaMs / 3600000,
      portas: locker.portas.map((p) => ({ id: p.id, tamanho: p.tamanho })),
    });
  });

  // ---- Contrato item 2: ciclo da entrega ----

  // POST /api/coletas (entregador)
  app.post("/api/coletas", async (req, reply) => {
    const b = corpo(req);
    const condominioId = typeof b.condominioId === "string" ? b.condominioId : "";
    const unidade = typeof b.unidade === "string" ? b.unidade : "";
    const entregadorNome = typeof b.entregadorNome === "string" ? b.entregadorNome : "";
    if (!condominioId || !unidade || !entregadorNome) {
      falha(400, "Payload inválido", "campos obrigatórios: condominioId, unidade, entregadorNome");
    }
    const condominio = await prisma.condominio.findUnique({ where: { id: condominioId } });
    if (!condominio) falha(404, "Condomínio não encontrado");
    const unidades = JSON.parse(condominio.unidades) as string[];
    const unidadeUpper = unidade.toUpperCase();
    if (!unidades.includes(unidadeUpper)) {
      falha(422, "Unidade não cadastrada", `unidade ${unidade} não consta em ${condominio.nome}`);
    }

    const sigla = siglaCondominio(condominio.nome);
    const entrega = await prisma.$transaction(async (tx) => {
      const idSeq = await proximoValorTx(tx, "seqEntrega");
      const entregaId = `ent-${idSeq}`;
      const codigoSeq = await proximoValorTx(tx, "seqEntrega");
      // codigoUso 4 digitos unico entre entregas aguardando retirada no locker.
      const codigoUso = await gerarCodigoUsoTx(tx);
      const criada = await tx.entrega.create({
        data: {
          id: entregaId,
          codigoEntrega: `${sigla}-${codigoSeq}`,
          condominioId,
          condominioNome: condominio.nome,
          enderecoEntrega: condominio.endereco,
          unidade: unidadeUpper,
          entregadorNome,
          codigoUso,
        },
      });
      return criada;
    });

    return reply.code(201).send({
      entregaId: entrega.id,
      codigoEntrega: entrega.codigoEntrega,
      codigoUso: entrega.codigoUso,
      condominio: { id: condominio.id, nome: condominio.nome, endereco: condominio.endereco },
      unidade: entrega.unidade,
    });
  });

  // POST /api/lockers/{lockerId}/portas/{portaId}/abrir (device)
  app.post("/api/lockers/:lockerId/portas/:portaId/abrir", async (req, reply) => {
    const params = req.params as { lockerId: string; portaId: string };
    const locker = await exigirDevice(req, params.lockerId);
    const b = corpo(req);
    const entregaId = typeof b.entregaId === "string" ? b.entregaId : "";
    const tamanhoMin = typeof b.tamanhoMin === "string" ? b.tamanhoMin : undefined;
    if (!entregaId) falha(400, "Payload inválido", "campo obrigatório: entregaId");

    const entrega = await prisma.entrega.findUnique({ where: { id: entregaId } });
    if (!entrega) falha(404, "Entrega inexistente");
    if (entrega.portaId != null) {
      falha(409, "Porta já reservada", `entrega ${entrega.codigoEntrega} já tem porta ${entrega.portaId}`);
    }
    if (tamanhoMin && !(TAMANHOS as readonly string[]).includes(tamanhoMin)) {
      falha(400, "Payload inválido", "tamanhoMin deve ser P, M ou G");
    }

    const portaIdReq = Number(params.portaId);
    let porta = locker.portas.find((p) => p.id === portaIdReq);
    if (porta && porta.estado !== "livre") porta = undefined;
    if (!porta) porta = portaLivre(locker, tamanhoMin);
    if (!porta) falha(409, "Locker cheio", "nenhuma porta livre no tamanho mínimo solicitado");

    await prisma.$transaction(async (tx) => {
      await tx.porta.update({
        where: { lockerId_id: { lockerId: locker.id, id: porta!.id } },
        data: { estado: "reservada", entregaId: entrega.id },
      });
      await tx.entrega.update({
        where: { id: entrega.id },
        data: { portaId: porta!.id, lockerId: locker.id },
      });
    });
    await registrarComando(locker.id, "abrir_porta", { portaId: porta.id, entregaId });

    return reply.code(200).send({
      ok: true,
      portaId: porta.id,
      tamanho: porta.tamanho,
      estado: "reservada",
      entregaId,
      codigoEntrega: entrega.codigoEntrega,
    });
  });

  // POST /api/entregas/{entregaId}/confirmar
  app.post("/api/entregas/:entregaId/confirmar", async (req, reply) => {
    const { entregaId } = req.params as { entregaId: string };
    const entrega = await prisma.entrega.findUnique({ where: { id: entregaId } });
    if (!entrega) falha(404, "Entrega inexistente");
    if (entrega.portaId == null) falha(409, "Porta não reservada", "abra a porta antes de confirmar");
    if (entrega.depositadaEm) falha(409, "Entrega já confirmada", `porta ${entrega.portaId}`);

    const depositadaEm = new Date();
    let ttl = TTL_RETIRADA_MS;
    if (entrega.lockerId) {
      const locker = await prisma.locker.findUnique({ where: { id: entrega.lockerId } });
      if (locker) ttl = locker.ttlRetiradaMs;
    }
    const expiraEm = new Date(depositadaEm.getTime() + ttl);

    await prisma.$transaction(async (tx) => {
      await tx.entrega.update({ where: { id: entrega.id }, data: { depositadaEm, expiraEm } });
      if (entrega.lockerId) {
        await tx.porta.update({
          where: { lockerId_id: { lockerId: entrega.lockerId, id: entrega.portaId! } },
          data: { estado: "ocupada" },
        });
      }
    });

    // Notificacao assincrona ao morador; erros de envio nao falham o confirmar.
    // TTL de 72h ja foi fixado acima; mensagem no formato do mock.
    // Destino: WhatsApp do morador (usuario da unidade, com DDI). Sem cadastro,
    // cai no destino=unidade (provider log registra; Evolution responde 400 inofensivo).
    const mensagem = mensagemNotificacao(entrega);
    const morador = await prisma.usuario.findFirst({
      where: { condominioId: entrega.condominioId, unidade: entrega.unidade },
      orderBy: { id: "asc" },
    });
    const destino = morador?.telefone ?? entrega.unidade;
    notificarAsync(notificadorAtivo, destino, mensagem);

    return reply.code(200).send({
      ok: true,
      entregaId: entrega.id,
      portaId: entrega.portaId,
      depositadaEm: depositadaEm.toISOString(),
      expiraEm: expiraEm.toISOString(),
      notificacao: {
        moradorUnidade: entrega.unidade,
        mensagem,
      },
    });
  });

  // POST /api/retiradas (morador; valida codigoUso + TTL, libera porta)
  app.post("/api/retiradas", async (req, reply) => {
    const b = corpo(req);
    const codigoUso = b.codigoUso;
    const lockerId = typeof b.lockerId === "string" ? b.lockerId : "";
    if (codigoUso == null || codigoUso === "" || !lockerId) {
      falha(400, "Payload inválido", "campos obrigatórios: codigoUso, lockerId");
    }
    const locker = await prisma.locker.findUnique({
      where: { id: lockerId },
      include: { portas: { orderBy: { id: "asc" } } },
    });
    if (!locker) falha(404, "Locker não encontrado");

    const resultado = await retirarPorCodigo(locker, codigoUso);
    if (resultado.code !== 200) {
      falha(resultado.code, String(resultado.corpo.erro ?? "Código inválido"), resultado.corpo.detalhe as string | undefined);
    }
    await registrarComando(locker.id, "abrir_porta", { portaId: resultado.corpo.portaId, retirada: true });
    return reply.code(200).send(resultado.corpo);
  });

  // ---- Contrato item 3: telemetria e eventos ----

  // POST /api/lockers/{lockerId}/eventos (device)
  app.post("/api/lockers/:lockerId/eventos", async (req, reply) => {
    const { lockerId } = req.params as { lockerId: string };
    const locker = await exigirDevice(req, lockerId);
    const b = corpo(req);
    const eventos = b.eventos;
    if (!Array.isArray(eventos) || eventos.length === 0) {
      falha(400, "Payload inválido", "campo obrigatório: eventos (array)");
    }
    for (const ev of eventos as Array<Record<string, unknown>>) {
      if (!ev || typeof ev.tipo !== "string" || !TIPOS_EVENTO.includes(ev.tipo) || !ev.quando) {
        falha(400, "Payload inválido", `evento precisa de tipo válido (${TIPOS_EVENTO.join(", ")}) e quando`);
      }
    }
    const recebidoEm = new Date();
    for (const ev of eventos as Array<Record<string, unknown>>) {
      await prisma.evento.create({
        data: {
          id: `ev-${randomBytes(8).toString("hex")}`,
          lockerId: locker.id,
          tipo: ev.tipo as string,
          portaId: typeof ev.portaId === "number" ? ev.portaId : null,
          descricao: typeof ev.descricao === "string" ? ev.descricao : null,
          quando: new Date(ev.quando as string),
          recebidoEm,
        },
      });
    }
    const totalArmazenado = await prisma.evento.count();
    return reply.code(201).send({ aceitos: eventos.length, totalArmazenado });
  });

  // GET /api/lockers/{lockerId}/comandos (device)
  app.get("/api/lockers/:lockerId/comandos", async (req, reply) => {
    const { lockerId } = req.params as { lockerId: string };
    const locker = await exigirDevice(req, lockerId);
    const fila = await prisma.comando.findMany({ where: { lockerId: locker.id, pendente: true } });
    return reply.code(200).send({
      comandos: fila.map((c) => ({
        id: c.id,
        tipo: c.tipo,
        payload: JSON.parse(c.payload),
        pendente: c.pendente,
        criadoEm: c.criadoEm.toISOString(),
      })),
    });
  });

  // POST /api/comandos/{id}/executado (device confirma execucao)
  app.post("/api/comandos/:id/executado", async (req, reply) => {
    const { id } = req.params as { id: string };
    const cmd = await prisma.comando.findUnique({ where: { id } });
    if (!cmd) falha(404, "Comando não encontrado");
    await prisma.comando.update({ where: { id }, data: { pendente: false, executadoEm: new Date() } });
    return reply.code(200).send({ ok: true, comandoId: id });
  });

  // ---- Contrato item 4: operacao offline e sincronizacao ----

  // POST /api/lockers/{lockerId}/sync (device)
  app.post("/api/lockers/:lockerId/sync", async (req, reply) => {
    const { lockerId } = req.params as { lockerId: string };
    const locker = await exigirDevice(req, lockerId);
    const b = corpo(req);
    const eventos = Array.isArray(b.eventos) ? (b.eventos as Array<Record<string, unknown>>) : [];
    const retiradas = Array.isArray(b.retiradas) ? (b.retiradas as Array<Record<string, unknown>>) : [];
    if (eventos.length === 0 && retiradas.length === 0) {
      falha(400, "Payload inválido", "envie eventos e/ou retiradas");
    }

    // Processa tudo em ordem de `quando` (eventos e retiradas juntos).
    type Item = Record<string, unknown> & { _kind: "evento" | "retirada" };
    const itens: Item[] = [
      ...eventos.map((e): Item => ({ ...e, _kind: "evento" })),
      ...retiradas.map((r): Item => ({ ...r, _kind: "retirada" })),
    ].sort((a, b) => String(a.quando ?? "").localeCompare(String(b.quando ?? "")));

    const resultado = {
      eventosAceitos: 0,
      retiradasProcessadas: [] as Array<Record<string, unknown>>,
      retiradasRejeitadas: [] as Array<Record<string, unknown>>,
    };
    const recebidoEm = new Date();

    for (const item of itens) {
      if (item._kind === "evento") {
        if (!item.tipo || !item.quando) continue;
        await prisma.evento.create({
          data: {
            id: `ev-${randomBytes(8).toString("hex")}`,
            lockerId: locker.id,
            tipo: String(item.tipo),
            portaId: typeof item.portaId === "number" ? item.portaId : null,
            descricao: typeof item.descricao === "string" ? item.descricao : null,
            quando: new Date(String(item.quando)),
            recebidoEm,
          },
        });
        resultado.eventosAceitos += 1;
      } else {
        // Retirada offline. `quando` do device. Resolve conflitos por ordem.
        const quando = typeof item.quando === "string" ? item.quando : new Date().toISOString();

        // Codigo offline deterministico (HMAC-SHA256 por locker), validado no sync.
        if (item.codigoOffline != null) {
          const dia = typeof item.dia === "string" ? item.dia : diaUtc(quando);
          const contador = Number(item.contador);
          const ok = validarCodigoRetiradaOffline(locker.apiKey, dia, contador, String(item.codigoOffline));
          if (!ok) {
            resultado.retiradasRejeitadas.push({
              codigoUso: item.codigoUso ?? null,
              codigoOffline: item.codigoOffline,
              quando,
              code: 401,
              erro: "Código offline inválido",
              detalhe: "codigoOffline não confere com HMAC-SHA256 por locker",
            });
            continue;
          }
        }

        // Re-busca portas atualizadas (estado canonico muda a cada item).
        const lockerAtual = await prisma.locker.findUnique({
          where: { id: locker.id },
          include: { portas: { orderBy: { id: "asc" } } },
        });
        const resultadoRetirada = await retirarPorCodigo(lockerAtual!, item.codigoUso, quando);
        if (resultadoRetirada.code === 200) {
          resultado.retiradasProcessadas.push({
            codigoUso: item.codigoUso,
            portaId: resultadoRetirada.corpo.portaId,
            quando,
          });
        } else {
          resultado.retiradasRejeitadas.push({
            codigoUso: item.codigoUso,
            quando,
            code: resultadoRetirada.code,
            erro: resultadoRetirada.corpo.erro,
            detalhe: resultadoRetirada.corpo.detalhe,
          });
        }
      }
    }

    // Estado canonico das portas volta ao locker.
    const portas = await prisma.porta.findMany({ where: { lockerId: locker.id }, orderBy: { id: "asc" } });
    return reply.code(200).send({
      ok: true,
      sincronizadoEm: new Date().toISOString(),
      ...resultado,
      portas: portas.map((p) => ({ id: p.id, tamanho: p.tamanho, estado: p.estado, entregaId: p.entregaId })),
    });
  });

  // ---- Painéis por perfil (JWT) ----

  // GET /api/entregas (sindico/admin): entregas do condomínio do usuário.
  app.get("/api/entregas", async (req, reply) => {
    const usuario = exigirGestao(req, ["sindico", "admin"]);
    const where =
      usuario.papel === "sindico" && usuario.condominioId
        ? { condominioId: usuario.condominioId }
        : {};
    const entregas = await prisma.entrega.findMany({
      where,
      orderBy: { id: "desc" },
      take: 100,
    });
    return reply.code(200).send({
      entregas: entregas.map((e) => ({
        entregaId: e.id,
        codigoEntrega: e.codigoEntrega,
        condominioId: e.condominioId,
        condominioNome: e.condominioNome,
        unidade: e.unidade,
        entregadorNome: e.entregadorNome,
        lockerId: e.lockerId,
        portaId: e.portaId,
        depositadaEm: e.depositadaEm?.toISOString() ?? null,
        expiraEm: e.expiraEm?.toISOString() ?? null,
        retiradaEm: e.retiradaEm?.toISOString() ?? null,
      })),
    });
  });

  // GET /api/entregas/minhas (entregador): coletas do entregador autenticado.
  app.get("/api/entregas/minhas", async (req, reply) => {
    const usuario = exigirGestao(req, ["entregador", "admin"]);
    const entregas = await prisma.entrega.findMany({
      where: { entregadorNome: usuario.nome },
      orderBy: { id: "desc" },
      take: 100,
    });
    return reply.code(200).send({
      entregas: entregas.map((e) => ({
        entregaId: e.id,
        codigoEntrega: e.codigoEntrega,
        condominioNome: e.condominioNome,
        unidade: e.unidade,
        portaId: e.portaId,
        depositadaEm: e.depositadaEm?.toISOString() ?? null,
        retiradaEm: e.retiradaEm?.toISOString() ?? null,
      })),
    });
  });

  // GET /api/entregas/unidade (morador): entregas da unidade do usuário.
  app.get("/api/entregas/unidade", async (req, reply) => {
    const usuario = exigirGestao(req, ["morador", "admin"]);
    if (!usuario.condominioId || !usuario.unidade) {
      falha(422, "Usuário sem unidade", "morador precisa de condomínio e unidade cadastrados");
    }
    const entregas = await prisma.entrega.findMany({
      where: { condominioId: usuario.condominioId, unidade: usuario.unidade },
      orderBy: { id: "desc" },
      take: 100,
    });
    return reply.code(200).send({
      entregas: entregas.map((e) => ({
        entregaId: e.id,
        codigoEntrega: e.codigoEntrega,
        condominioNome: e.condominioNome,
        unidade: e.unidade,
        lockerId: e.lockerId,
        portaId: e.portaId,
        depositadaEm: e.depositadaEm?.toISOString() ?? null,
        expiraEm: e.expiraEm?.toISOString() ?? null,
        retiradaEm: e.retiradaEm?.toISOString() ?? null,
      })),
    });
  });

  // GET /api/usuarios (admin): lista usuários para gestão.
  app.get("/api/usuarios", async (req, reply) => {
    exigirGestao(req, ["admin"]);
    const usuarios = await prisma.usuario.findMany({
      orderBy: { id: "asc" },
      select: {
        id: true,
        nome: true,
        email: true,
        papel: true,
        condominioId: true,
        unidade: true,
        telefone: true,
      },
    });
    return reply.code(200).send({ usuarios });
  });

  return app;
}

// ---- helpers de transacao ----
async function proximoValorTx(tx: Prisma.TransactionClient, nome: string): Promise<number> {
  const atual = await tx.contador.findUnique({ where: { nome } });
  const novo = (atual?.valor ?? 0) + 1;
  await tx.contador.upsert({
    where: { nome },
    update: { valor: novo },
    create: { nome, valor: novo },
  });
  return novo;
}

async function gerarCodigoUsoTx(tx: Prisma.TransactionClient): Promise<string> {
  // 4 digitos; unico entre entregas aguardando retirada no locker.
  const usadas = new Set<string>(
    (
      await tx.entrega.findMany({
        where: { retiradaEm: null },
        select: { codigoUso: true },
      })
    ).map((e) => e.codigoUso),
  );
  const livre = (c: string) => !usadas.has(c);
  if (livre("1234")) return "1234"; // preferencia demo, como no mock
  let c: string;
  do {
    c = String(1000 + Math.floor(Math.random() * 9000));
  } while (!livre(c));
  return c;
}

// Seed + app para start.
export async function createApp(): Promise<FastifyInstance> {
  await seed();
  return buildApp();
}
