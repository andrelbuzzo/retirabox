// Proxy da demo para o backend da nuvem (contorno do mixed content).
// A demo roda em HTTPS (Vercel) e o backend ainda responde em HTTP puro no IP
// da VM GCP; o navegador bloqueia fetch de HTTPS para HTTP. Este handler
// encaminha as chamadas no server-side, onde o bloqueio não existe. Quando o
// backend ganhar HTTPS (domínio + Caddy), trocar NEXT_PUBLIC_API_URL direto e
// remover esta rota.

const BASE = process.env.API_PROXY_TARGET ?? "http://34.10.122.31:4000";

// Cabeçalhos que fazem sentido encaminhar (autenticação da demo).
const REPASSAR = ["content-type", "authorization", "x-api-key"];

async function encaminhar(request: Request): Promise<Response> {
  // Remove o prefixo do proxy: /api-backend/api/... -> /api/...
  const caminho = new URL(request.url).pathname.replace(/^\/api-backend/, "");
  const destino = BASE + caminho;
  const headers = new Headers();
  for (const nome of REPASSAR) {
    const valor = request.headers.get(nome);
    if (valor) headers.set(nome, valor);
  }
  try {
    const corpo =
      request.method === "GET" || request.method === "HEAD"
        ? undefined
        : await request.text();
    const resp = await fetch(destino, {
      method: request.method,
      headers,
      body: corpo,
      cache: "no-store",
    });
    return new Response(resp.body, {
      status: resp.status,
      headers: { "content-type": resp.headers.get("content-type") ?? "application/json" },
    });
  } catch {
    return Response.json(
      { erro: "Backend inacessível", detalhe: `Não respondendo em ${BASE}` },
      { status: 502 },
    );
  }
}

export const GET = encaminhar;
export const POST = encaminhar;
export const PUT = encaminhar;
export const PATCH = encaminhar;
export const DELETE = encaminhar;
