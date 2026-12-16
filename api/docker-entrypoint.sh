#!/bin/sh
set -e

# Só quando JWT_SECRET_FILE está definido (docker compose local) e nenhum
# segredo veio do ambiente: gera um na primeira subida e reutiliza depois.
# Em hospedagem (Render) a variável do ambiente vence e nada muda.
if [ -z "$JWT_SECRET" ] && [ -z "$NEXTAUTH_SECRET" ] && [ -n "$JWT_SECRET_FILE" ]; then
  if [ ! -s "$JWT_SECRET_FILE" ]; then
    echo "Generating a new JWT secret..."
    (umask 077 && node -e "process.stdout.write(require('crypto').randomBytes(48).toString('hex'))" > "$JWT_SECRET_FILE.tmp")
    mv "$JWT_SECRET_FILE.tmp" "$JWT_SECRET_FILE"
  fi
  JWT_SECRET="$(cat "$JWT_SECRET_FILE")"
  export JWT_SECRET
fi

echo "Running database migrations..."
npx prisma migrate deploy

# Dados fictícios para experimentar o app. Só com SEED_DEMO=true e idempotente.
if [ "$SEED_DEMO" = "true" ]; then
  node dist/seed/demo-seed.js
fi

echo "Starting application..."
exec node dist/main
