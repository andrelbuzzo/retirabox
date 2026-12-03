import path from "node:path";
import { PrismaClient } from "@prisma/client";

// Banco SQLite em dev: arquivo server/dev.db (via Prisma).
// Resolvemos caminho absoluto para nao depender do diretorio de trabalho.
const dbPath = path.resolve(process.cwd(), "dev.db").replace(/\\/g, "/");
const databaseUrl =
  process.env.DATABASE_URL && process.env.DATABASE_URL !== "file:../dev.db"
    ? process.env.DATABASE_URL
    : `file:${dbPath}`;

process.env.DATABASE_URL = databaseUrl;

// Passamos `datasources` explicito para nao depender de .env em runtime.
export const prisma = new PrismaClient({
  datasources: { db: { url: databaseUrl } },
});
