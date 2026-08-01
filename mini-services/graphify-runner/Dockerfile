# =============================================================================
# graphify-runner Dockerfile — production-ready
# Multi-stage: builder instala Python + graphify; runtime leve com Bun.
# =============================================================================

# -----------------------------------------------------------------------------
# Stage 1: builder — instala Python, pip e graphify em venv isolado
# -----------------------------------------------------------------------------
FROM oven/bun:1 AS builder

RUN apt-get update && apt-get install -y --no-install-recommends \
      python3 \
      python3-venv \
      python3-pip \
      ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Cria venv em /opt/venv e instala graphify (pure-python — sem build-essential)
RUN python3 -m venv /opt/venv \
    && /opt/venv/bin/pip install --no-cache-dir --upgrade pip \
    && /opt/venv/bin/pip install --no-cache-dir graphify

# -----------------------------------------------------------------------------
# Stage 2: runtime — apenas Bun + venv copiado do builder
# -----------------------------------------------------------------------------
FROM oven/bun:1 AS runtime

# tar é usado pelo index.ts para extrair tarballs; coreutils (ls, mv, rm)
# já vêm na imagem base.
RUN apt-get update && apt-get install -y --no-install-recommends \
      tar \
      ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && rm -rf /var/cache/apt/*

# Copia venv com graphify instalado
COPY --from=builder /opt/venv /opt/venv

# Configura env vars com defaults seguros (override em runtime via -e/--env-file)
ENV PATH="/opt/venv/bin:${PATH}"
ENV PYTHON_BIN=/opt/venv/bin/python3
ENV PORT=3030
ENV ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
ENV RUNNER_AUTH_TOKEN=
ENV RATE_LIMIT_PER_HOUR=20
ENV GRAPHIFY_TIMEOUT_MS=120000
ENV DOWNLOAD_TIMEOUT_MS=30000
ENV MAX_REPO_SIZE_MB=100
ENV LOG_LEVEL=info

WORKDIR /app

# Copia apenas o necessário (package.json + index.ts)
COPY --chown=bun:bun package.json index.ts ./

# Usuário não-root (oven/bun:1 já provê usuário `bun` UID 1000)
USER bun

EXPOSE 3030

# Healthcheck: consulta /health a cada 30s, 3 falhas consecutivas = unhealthy
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD bun -e "fetch('http://localhost:' + (process.env.PORT || '3030') + '/health').then(r => r.ok ? process.exit(0) : process.exit(1)).catch(() => process.exit(1))"

CMD ["bun", "index.ts"]
