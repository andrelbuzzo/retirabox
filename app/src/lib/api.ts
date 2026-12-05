// Cliente da API real do RetiraBox (backend Fastify na porta 4000).
// A demo conversa com o locker fixo `lock-1` (seed do server) via x-api-key.
// Sessoes de gestao (sindico) usam login JWT admin@retirabox.local (seed).

// Caminho da API: na produção usa o proxy próprio (mesma origem, sem mixed
// content); local conversa com o server direto na porta 4000.
const PROXY = "/api-backend";
const DIRETO = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const BASE = process.env.NODE_ENV === "production" ? PROXY : DIRETO;

export type ApiErro = { erro: string; detalhe?: string };

async function chamar<T>(
  metodo: string,
  caminho: string,
  opcoes: { corpo?: unknown; token?: string } = {},
): Promise<{ ok: boolean; status: number; dados: T | ApiErro }> {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (apiKeyCache) headers["x-api-key"] = apiKeyCache;
  if (opcoes.token) headers.authorization = `Bearer ${opcoes.token}`;
  try {
    const resp = await fetch(`${BASE}${caminho}`, {
      method: metodo,
      headers,
      body: opcoes.corpo === undefined ? undefined : JSON.stringify(opcoes.corpo),
      cache: "no-store",
    });
    const dados = (await resp.json()) as T | ApiErro;
    return { ok: resp.ok, status: resp.status, dados };
  } catch {
    return {
      ok: false,
      status: 0,
      dados: { erro: "Backend inacessível", detalhe: `Não respondendo em ${BASE}` },
    };
  }
}

// ---- Sessao demo (JWT do admin seed, papel admin) ----
// Caches em memoria + espelho em sessionStorage para sobreviver a recargas da aba
// (o locker da sessao precisa ser o mesmo entre entregador e morador).
let tokenCache: string | null = null;
let apiKeyCache: string | null = null;
let lockerIdCache: string | null = null;

const SESSAO_KEY = "retirabox-demo-sessao";

function carregarSessao(): void {
  if (typeof window === "undefined") return;
  try {
    const bruto = sessionStorage.getItem(SESSAO_KEY);
    if (bruto && !apiKeyCache) {
      const s = JSON.parse(bruto) as { apiKey: string; lockerId: string };
      apiKeyCache = s.apiKey;
      lockerIdCache = s.lockerId;
    }
  } catch {
    // sessao corrompida: recomeca com locker novo
  }
}

function salvarSessao(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(
      SESSAO_KEY,
      JSON.stringify({ apiKey: apiKeyCache, lockerId: lockerIdCache }),
    );
  } catch {
    // sem storage: sessao vive so na memoria da aba
  }
}

export async function tokenDemo(): Promise<string> {
  if (tokenCache) return tokenCache;
  const r = await chamar<{ token: string }>("POST", "/api/auth/login", {
    corpo: { email: "admin@retirabox.local", senha: "admin" },
  });
  if (!r.ok || !("token" in r.dados)) {
    throw new Error("Falha no login da demo");
  }
  tokenCache = r.dados.token;
  return tokenCache;
}

export function limparToken(): void {
  tokenCache = null;
  apiKeyCache = null;
  lockerIdCache = null;
  if (typeof window !== "undefined") {
    try {
      sessionStorage.removeItem(SESSAO_KEY);
    } catch {
      // ignore
    }
  }
}

// Garante a sessao demo (JWT admin) e o locker da demo.
// Na primeira chamada registra um locker exclusivo da sessao, guarda apiKey e id;
// "Reiniciar demo" limpa a sessao e um novo locker e criado na proxima coleta.
export async function garantirSessaoDemo(): Promise<string> {
  carregarSessao();
  if (apiKeyCache && lockerIdCache) return lockerIdCache;
  const token = await tokenDemo();
  const nome = `Locker demo ${Date.now()}`;
  const r = await chamar<{ lockerId: string; apiKey: string }>("POST", "/api/lockers/registrar", {
    corpo: { nome, condominioId: "c-1", quantidadePortas: 8 },
    token,
  });
  if (!r.ok || !("apiKey" in r.dados)) {
    throw new Error("Falha ao registrar o locker da demo");
  }
  apiKeyCache = r.dados.apiKey;
  lockerIdCache = r.dados.lockerId;
  salvarSessao();
  return lockerIdCache;
}

export async function registrarLockerDemo(nome: string, quantidadePortas: number) {
  const token = await tokenDemo();
  return chamar<{ lockerId: string; apiKey: string }>("POST", "/api/lockers/registrar", {
    corpo: { nome, condominioId: "c-1", quantidadePortas },
    token,
  });
}

export async function criarColeta(corpo: {
  condominioId: string;
  unidade: string;
  entregadorNome: string;
}) {
  return chamar<{
    entregaId: string;
    codigoEntrega: string;
    codigoUso: string;
    condominio: { id: string; nome: string; endereco: string };
    unidade: string;
  }>("POST", "/api/coletas", { corpo });
}

export async function abrirPortaApi(lockerId: string, entregaId: string, tamanhoMin: string) {
  return chamar<{
    ok: true;
    portaId: number;
    tamanho: string;
    estado: string;
    entregaId: string;
    codigoEntrega: string;
  }>("POST", `/api/lockers/${lockerId}/portas/0/abrir`, { corpo: { entregaId, tamanhoMin } });
}

export async function confirmarEntregaApi(entregaId: string) {
  return chamar<{
    ok: true;
    entregaId: string;
    portaId: number;
    depositadaEm: string;
    expiraEm: string;
    notificacao: { moradorUnidade: string; mensagem: string };
  }>("POST", `/api/entregas/${entregaId}/confirmar`, { corpo: {} });
}

export async function retirarApi(codigoUso: string, lockerId: string) {
  return chamar<{
    ok: true;
    entregaId: string;
    codigoEntrega: string;
    portaId: number;
    portaAberta: number;
    moradorUnidade: string;
    retiradaEm: string;
  }>("POST", "/api/retiradas", { corpo: { codigoUso, lockerId } });
}

export async function estadoLocker(lockerId: string) {
  return chamar<{
    lockerId: string;
    nome: string;
    condominioId: string;
    ttlRetiradaHoras: number;
    portas: Array<{ id: number; tamanho: string }>;
  }>("GET", `/api/lockers/${lockerId}/config`);
}

// Id do locker da sessao demo atual (nulo antes da primeira coleta).
export function lockerDemoAtual(): string | null {
  carregarSessao();
  return lockerIdCache;
}

// ---- Sessao autenticada (painel por perfil) ----

export type Papel = "admin" | "sindico" | "morador" | "entregador";

export interface SessaoUsuario {
  token: string;
  nome: string;
  email: string;
  papel: Papel;
  condominioId: string | null;
  unidade: string | null;
}

const SESSAO_USUARIO_KEY = "retirabox-usuario";
let usuarioCache: SessaoUsuario | null = null;

function decodificarJwt(token: string): Record<string, unknown> | null {
  try {
    const parte = token.split(".")[1];
    const bin = atob(parte.replace(/-/g, "+").replace(/_/g, "/"));
    // atob produz latin1; os bytes sao UTF-8 do backend. Decodifica de verdade.
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const json = new TextDecoder("utf-8").decode(bytes);
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

// Login com email/senha. Guarda a sessao em localStorage (sobrevive a abas).
export async function loginUsuario(
  email: string,
  senha: string,
): Promise<{ ok: boolean; erro?: string; sessao?: SessaoUsuario }> {
  const r = await chamar<{ token: string; papel: Papel }>("POST", "/api/auth/login", {
    corpo: { email, senha },
  });
  if (!r.ok || !("token" in r.dados)) {
    const e = r.dados as ApiErro;
    return { ok: false, erro: e.detalhe ? `${e.erro}: ${e.detalhe}` : e.erro ?? "Falha no login" };
  }
  const payload = decodificarJwt(r.dados.token);
  const sessao: SessaoUsuario = {
    token: r.dados.token,
    nome: String(payload?.nome ?? ""),
    email,
    papel: (payload?.papel as Papel) ?? r.dados.papel,
    condominioId: (payload?.condominioId as string | null) ?? null,
    unidade: (payload?.unidade as string | null) ?? null,
  };
  usuarioCache = sessao;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(SESSAO_USUARIO_KEY, JSON.stringify(sessao));
    } catch {
      // sem storage: sessao so na memoria
    }
  }
  return { ok: true, sessao };
}

export function usuarioAtual(): SessaoUsuario | null {
  if (usuarioCache) return usuarioCache;
  if (typeof window === "undefined") return null;
  try {
    const bruto = localStorage.getItem(SESSAO_USUARIO_KEY);
    if (!bruto) return null;
    const s = JSON.parse(bruto) as SessaoUsuario;
    // token expirado: sessao invalida
    const payload = decodificarJwt(s.token);
    if (!payload || typeof payload.exp !== "number" || payload.exp * 1000 < Date.now()) {
      localStorage.removeItem(SESSAO_USUARIO_KEY);
      return null;
    }
    usuarioCache = s;
    return s;
  } catch {
    return null;
  }
}

export function logoutUsuario(): void {
  usuarioCache = null;
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(SESSAO_USUARIO_KEY);
    } catch {
      // ignore
    }
  }
}

// Rotas por papel (redirect pos-login).
export function rotaPorPapel(papel: Papel): string {
  switch (papel) {
    case "admin":
      return "/dashboard";
    case "sindico":
      return "/painel-sindico";
    case "morador":
      return "/minhas-entregas";
    case "entregador":
      return "/coletas";
  }
}

// ---- Leituras dos paineis (JWT por perfil) ----

export interface EntregaResumo {
  entregaId: string;
  codigoEntrega: string;
  condominioId?: string;
  condominioNome: string;
  unidade: string;
  entregadorNome?: string;
  lockerId: string | null;
  portaId: number | null;
  depositadaEm: string | null;
  expiraEm?: string | null;
  retiradaEm: string | null;
}

async function chamarAutenticado<T>(
  metodo: string,
  caminho: string,
  token: string,
): Promise<{ ok: boolean; status: number; dados: T | ApiErro }> {
  const headers: Record<string, string> = { "content-type": "application/json", authorization: `Bearer ${token}` };
  try {
    const resp = await fetch(`${BASE}${caminho}`, { method: metodo, headers, cache: "no-store" });
    const dados = (await resp.json()) as T | ApiErro;
    return { ok: resp.ok, status: resp.status, dados };
  } catch {
    return { ok: false, status: 0, dados: { erro: "Backend inacessível", detalhe: `Não respondendo em ${BASE}` } };
  }
}

export function listarEntregas(token: string) {
  return chamarAutenticado<{ entregas: EntregaResumo[] }>("GET", "/api/entregas", token);
}

export function minhasColetas(token: string) {
  return chamarAutenticado<{ entregas: EntregaResumo[] }>("GET", "/api/entregas/minhas", token);
}

export function entregasDaUnidade(token: string) {
  return chamarAutenticado<{ entregas: EntregaResumo[] }>("GET", "/api/entregas/unidade", token);
}

export function listarUsuarios(token: string) {
  return chamarAutenticado<{
    usuarios: Array<{
      id: string;
      nome: string;
      email: string;
      papel: Papel;
      condominioId: string | null;
      unidade: string | null;
      telefone: string | null;
    }>;
  }>("GET", "/api/usuarios", token);
}
