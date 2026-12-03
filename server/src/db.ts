import { PrismaClient } from "@prisma/client";

// Banco via DATABASE_URL. Em dev local: Postgres no container `irmana-db`
// (localhost:5432, database `retirabox`), ver server/.env.example.
// Sem DATABASE_URL, cai para SQLite local (server/dev.db), comportamento antigo preservado.
const SQLITE_FALLBACK = "file:dev.db";

const databaseUrl = process.env.DATABASE_URL || SQLITE_FALLBACK;

process.env.DATABASE_URL = databaseUrl;

// Passamos `datasources` explicito para nao depender de .env em runtime.
export const prisma = new PrismaClient({
  datasources: { db: { url: databaseUrl } },
});
