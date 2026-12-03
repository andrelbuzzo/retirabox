#!/bin/sh
# Entrypoint do container: cria/atualiza o schema SQLite no volume e sobe o app.
set -e

DATABASE_URL="${DATABASE_URL:-file:/data/retirabox.db}"
export DATABASE_URL

mkdir -p /data

npx prisma db push --skip-generate

exec "$@"
