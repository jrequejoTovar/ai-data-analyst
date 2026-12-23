# First, build the application in the `/app` directory.
FROM ghcr.io/astral-sh/uv:python3.12-bookworm-slim AS builder

ENV UV_COMPILE_BYTECODE=1
ENV UV_LINK_MODE=copy
ENV UV_PYTHON_DOWNLOADS=0

WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends gcc libpq-dev python3-dev \
  && rm -rf /var/lib/apt/lists/*

# Copy dependency files first
COPY pg-airman-mcp/pyproject.toml pg-airman-mcp/uv.lock ./

# Install dependencies without using mount-based caching
RUN uv sync --frozen --no-install-project --no-dev

# Copy the rest of the source code
COPY pg-airman-mcp/ /app/

# Install the project itself
RUN uv sync --frozen --no-dev


FROM python:3.12-slim-bookworm

RUN apt-get update && apt-get install -y --no-install-recommends \
  dnsutils \
  iputils-ping \
  libpq5 \
  net-tools \
  && rm -rf /var/lib/apt/lists/* \
  && pip install --no-cache-dir --upgrade pip \
  && groupadd -r app --gid=1000 \
  && useradd -r -g app --uid=1000 --home-dir=/app --shell=/bin/bash app \
  && mkdir -p /app \
  && chown -R app:app /app

COPY --from=builder --chown=app:app /app /app

ENV PATH="/app/.venv/bin:$PATH"

LABEL org.opencontainers.image.description="Pg Airman MCP Server - AI Data Analyst"
LABEL org.opencontainers.image.source="https://github.com/EnterpriseDB/pg-airman-mcp"
LABEL org.opencontainers.image.licenses="MIT"
LABEL org.opencontainers.image.vendor="EnterpriseDB"
LABEL org.opencontainers.image.url="https://www.enterprisedb.com"

COPY --chown=app:app --chmod=755 infrastructure/postgres-mcp/docker-entrypoint.sh /app/

USER app
WORKDIR /app

EXPOSE 8001

ENTRYPOINT ["/app/docker-entrypoint.sh", "pg-airman-mcp"]
CMD []
