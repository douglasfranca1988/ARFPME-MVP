# .devcontainer/Dockerfile
# Imagem base para Codespaces (mais rápida que buildar do zero)

FROM mcr.microsoft.com/devcontainers/typescript-node:20-bookworm

# Install additional tools
RUN apt-get update && apt-get install -y \
    postgresql-client \
    redis-tools \
    curl \
    jq \
    && rm -rf /var/lib/apt/lists/*

# Install MinIO client (mc)
RUN curl -fsSL https://dl.min.io/client/mc/release/linux-amd64/mc \
    -o /usr/local/bin/mc && chmod +x /usr/local/bin/mc

# Install Prisma CLI globally
RUN npm install -g prisma@latest

# Set up node user
USER node
WORKDIR /workspaces/ARFPME-MVP