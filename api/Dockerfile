# ===== build =====
FROM node:20-slim AS builder
WORKDIR /app

# OpenSSL é exigido pelos engines do Prisma
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm ci

COPY prisma ./prisma
COPY prisma.config.ts ./
RUN npx prisma generate

COPY . .
RUN npm run build

# ===== runtime =====
FROM node:20-slim AS runner
WORKDIR /app
ENV NODE_ENV=production

RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./

# Apenas dependências de produção (o CLI `prisma` foi movido para dependencies
# para que `prisma migrate deploy` funcione no entrypoint)
RUN npm ci --omit=dev && npx prisma generate && npm cache clean --force

COPY --from=builder /app/dist ./dist
COPY docker-entrypoint.sh ./
RUN chmod +x docker-entrypoint.sh

# Volume do docker compose local (segredo JWT gerado)
RUN mkdir -p data && chown node:node data

# Roda como usuário não-privilegiado
USER node

EXPOSE 3005
ENTRYPOINT ["./docker-entrypoint.sh"]
