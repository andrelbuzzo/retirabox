# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# RetiraBox backend (server/): Node 26 slim, multi-stage.
# Estagio 1 "build": instala deps, gera o Prisma Client e compila TypeScript.
# Estagio 2 "runtime": imagem slim so com o necessario para `node dist/src/server.js`.
# ---------------------------------------------------------------------------

FROM node:26-slim AS build

WORKDIR /app

# Engines do Prisma precisam de OpenSSL no Debian slim.
RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Dependencias primeiro (camada cacheada).
COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json ./
COPY prisma ./prisma
COPY src ./src
COPY test ./test

# Build do Prisma + tsc -> dist/
RUN npm run build

# ------------------------------- runtime -----------------------------------

FROM node:26-slim AS runtime

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=4000

RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir -p /data

# node_modules (com Prisma Client gerado no build e CLI do Prisma para db push).
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/dist ./dist

COPY docker-entrypoint.sh /app/docker-entrypoint.sh
RUN sed -i 's/\r$//' /app/docker-entrypoint.sh && chmod +x /app/docker-entrypoint.sh

# SQLite em /data (monte um volume para persistir; ver docker-compose.yml).
ENV DATABASE_URL=file:/data/retirabox.db

EXPOSE 4000

ENTRYPOINT ["/app/docker-entrypoint.sh"]
CMD ["node", "dist/src/server.js"]
