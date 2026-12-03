#!/bin/sh
set -e

# Banco SQLite em volume: garante o schema antes do servidor subir
if [ "$DATABASE_URL" = "file:/data/retirabox.db" ]; then
  mkdir -p /data
  npx prisma db push --skip-generate
fi

exec node dist/src/server.js
