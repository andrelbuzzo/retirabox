// Autenticacao.
//  - Device (locker ESP32): API key por locker no header `x-api-key`.
//  - Usuarios: JWT (HS256) no header `Authorization: Bearer <token>`.
//    Papeis: sindico, morador, entregador, admin. Rotas de gestao exigem JWT.
//
// JWT minimalista com node:crypto (sem dependencia externa). HS256.
// Secret: env JWT_SECRET. Dev fallback "dev-secret-retirabox" (nao producao).

import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import type { Papel } from "@prisma/client";

const JWT_SECRET = process.env.JWT_SECRET ?? "dev-secret-retirabox";

function b64url(buf: Buffer | string): string {
  const b = Buffer.isBuffer(buf) ? buf : Buffer.from(buf, "utf8");
  return b.toString("base64url");
}

function b64urlJson(obj: unknown): string {
  return b64url(JSON.stringify(obj));
}

export interface JwtPayload {
  sub: string;
  nome: string;
  papel: Papel;
  condominioId?: string | null;
  unidade?: string | null;
  iat: number;
  exp: number;
}

export function signJwt(
  payload: Omit<JwtPayload, "iat" | "exp">,
  expiresInSec = 3600,
): string {
  const header = b64urlJson({ alg: "HS256", typ: "JWT" });
  const iat = Math.floor(Date.now() / 1000);
  const body = b64urlJson({ ...payload, iat, exp: iat + expiresInSec });
  const assinatura = createHmac("sha256", JWT_SECRET).update(`${header}.${body}`).digest();
  return `${header}.${body}.${b64url(assinatura)}`;
}

export function verifyJwt(token: string): JwtPayload {
  const partes = token.split(".");
  if (partes.length !== 3) throw new Error("token invalido");
  const [header, body, sig] = partes;
  const esperado = createHmac("sha256", JWT_SECRET).update(`${header}.${body}`).digest();
  const recebido = Buffer.from(sig, "base64url");
  if (esperado.length !== recebido.length || !timingSafeEqual(esperado, recebido)) {
    throw new Error("assinatura invalida");
  }
  let payload: JwtPayload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as JwtPayload;
  } catch {
    throw new Error("payload invalido");
  }
  if (typeof payload.exp !== "number" || payload.exp < Math.floor(Date.now() / 1000)) {
    throw new Error("token expirado");
  }
  return payload;
}

// Extrai e valida JWT do header Authorization. Lanca em token ausente/invalido.
export function autenticarUsuario(authorization: string | undefined): JwtPayload {
  if (!authorization) throw new Error("token ausente");
  const m = authorization.match(/^Bearer\s+(.+)$/i);
  if (!m) throw new Error("Authorization deve ser Bearer <token>");
  return verifyJwt(m[1]);
}

export function exigirRoles(usuario: JwtPayload, roles: Papel[]): void {
  if (!roles.includes(usuario.papel)) {
    throw new Error(`papel ${usuario.papel} sem permissao; exige ${roles.join(", ")}`);
  }
}

// Senhas com scrypt + salt aleatorio. Formato `saltHex:hashHex`.
export function hashSenha(senha: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(senha, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verificarSenha(senha: string, senhaHash: string): boolean {
  const [salt, hash] = senhaHash.split(":");
  if (!salt || !hash) return false;
  const calc = scryptSync(senha, salt, 64);
  const salvo = Buffer.from(hash, "hex");
  if (calc.length !== salvo.length) return false;
  return timingSafeEqual(calc, salvo);
}
