#!/bin/sh
set -e

# Garante o schema antes do servidor subir (funciona para Postgres e SQLite).
npx prisma db push --skip-generate

exec node dist/src/server.js
