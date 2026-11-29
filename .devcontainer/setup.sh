#!/bin/bash
# ARFPME Codespaces - Post Create Setup
# Runs automatically after container creation

set -e

echo "🚀 Iniciando setup do ARFPME no Codespaces..."

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# ============================================================
# 1. Backend Setup
# ============================================================
echo -e "${YELLOW}📦 Configurando Backend...${NC}"
cd /workspaces/ARFPME-MVP/backend

# Install dependencies (if not cached)
if [ ! -d "node_modules" ]; then
  echo "  → Instalando dependências..."
  npm ci
fi

# Generate Prisma Client
echo "  → Gerando Prisma Client..."
npx prisma generate

# Wait for database to be ready
echo "  → Aguardando banco de dados..."
until npx prisma migrate status 2>/dev/null; do
  sleep 2
done

# Run migrations
echo "  → Executando migrations..."
npx prisma migrate deploy

# Run seed
echo "  → Populando dados iniciais (seed)..."
npx prisma db seed

echo -e "${GREEN}  ✅ Backend pronto!${NC}"

# ============================================================
# 2. Frontend Setup
# ============================================================
echo -e "${YELLOW}🎨 Configurando Frontend...${NC}"
cd /workspaces/ARFPME-MVP/frontend

if [ ! -d "node_modules" ]; then
  echo "  → Instalando dependências..."
  npm ci
fi

echo -e "${GREEN}  ✅ Frontend pronto!${NC}"

# ============================================================
# 3. Create MinIO bucket
# ============================================================
echo -e "${YELLOW}🪣 Criando bucket MinIO...${NC}"
sleep 5  # Wait for MinIO to be fully ready
mc alias set local http://minio:9000 minioadmin minioadmin123 2>/dev/null || true
mc mb local/arfpme --ignore-existing 2>/dev/null || true
echo -e "${GREEN}  ✅ Bucket criado!${NC}"

# ============================================================
# 4. Summary
# ============================================================
echo ""
echo -e "${GREEN}╔══════════════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║  🎉 ARFPME MVP PRONTO NO CODESPACES!                        ║${NC}"
echo -e "${GREEN}╠══════════════════════════════════════════════════════════════╣${NC}"
echo -e "${GREEN}║                                                              ║${NC}"
echo -e "${GREEN}║  🌐 Frontend:     https://\${CODESPACE_NAME}-5173.\${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}${NC}"
echo -e "${GREEN}║  🔧 Backend API:  https://\${CODESPACE_NAME}-3000.\${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}/api/v1${NC}"
echo -e "${GREEN}║  📚 Swagger:      https://\${CODESPACE_NAME}-3000.\${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}/api/v1/docs${NC}"
echo -e "${GREEN}║  📦 MinIO:        https://\${CODESPACE_NAME}-9001.\${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}${NC}"
echo -e "${GREEN}║  🗄️ pgAdmin:       https://\${CODESPACE_NAME}-5050.\${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}${NC}"
echo -e "${GREEN}║  📧 Mailhog:      https://\${CODESPACE_NAME}-8025.\${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}${NC}"
echo -e "${GREEN}║                                                              ║${NC}"
echo -e "${GREEN}║  👤 Login: admin@arfpme.org.br / Senha@123                  ║${NC}"
echo -e "${GREEN}║  ⚠️  ALTERE A SENHA NO PRIMEIRO LOGIN!                       ║${NC}"
echo -e "${GREEN}╚══════════════════════════════════════════════════════════════╝${NC}"
echo ""