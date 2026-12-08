# syntax=docker/dockerfile:1

# ---- Etapa 1: instala só as dependências de produção ----
FROM node:22-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# O script "prepare" ativa o Husky, que é dependência de desenvolvimento e não existe aqui.
RUN npm pkg delete scripts.prepare \
  && npm ci --omit=dev \
  && npm cache clean --force

# ---- Etapa 2: imagem final ----
FROM node:22-slim
WORKDIR /app

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000 \
    DB_PATH=/app/data/encurtador.db

COPY --from=deps /app/node_modules ./node_modules
COPY package.json index.js server.js register.js ./
COPY config ./config
COPY database ./database
COPY routes ./routes
COPY services ./services

# O banco SQLite fica num volume para não se perder ao recriar o container.
RUN mkdir -p /app/data && chown node:node /app/data
VOLUME ["/app/data"]

# Não roda como root.
USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/healthcheck').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "index.js"]
