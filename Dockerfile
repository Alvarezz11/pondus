# ---------- 1) build del frontend ----------
FROM node:22-bookworm-slim AS web
WORKDIR /app/web
COPY web/package.json web/package-lock.json* ./
RUN npm ci --no-audit --no-fund || npm install --no-audit --no-fund
COPY web/ ./
RUN npm run build

# ---------- 2) dependencias del servidor (compila better-sqlite3 si no hay binario para la arquitectura) ----------
FROM node:22-bookworm-slim AS deps
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*
WORKDIR /app/server
COPY server/package.json server/package-lock.json* ./
RUN npm ci --omit=dev --no-audit --no-fund || npm install --omit=dev --no-audit --no-fund

# ---------- 3) imagen final ----------
FROM node:22-bookworm-slim
ENV NODE_ENV=production \
    PORT=8080 \
    DATA_DIR=/data \
    WEB_DIR=/app/web/dist
WORKDIR /app/server
COPY --from=deps --chown=root:root /app/server/node_modules ./node_modules
COPY --chown=root:root server/ ./
COPY --from=web --chown=root:root /app/web/dist /app/web/dist
# el código es de root y solo lectura; la app corre como "node" (ver docker-entrypoint.sh)
RUN chmod -R a-w /app && chmod 755 /app/server/docker-entrypoint.sh && mkdir -p /data \
    && rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx /usr/local/lib/node_modules/corepack /usr/local/bin/corepack
EXPOSE 8080
VOLUME ["/data"]
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/api/auth/status').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["/app/server/docker-entrypoint.sh"]
CMD ["node", "src/index.js"]
