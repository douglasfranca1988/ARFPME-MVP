#!/bin/bash
set -e

echo "╔══════════════════════════════════════════════════════════════╗"
echo "║  ARFPME - INICIALIZAÇÃO COMPLETA AUTOMÁTICA                   ║"
echo "╚══════════════════════════════════════════════════════════════╝"

cd /workspaces/ARFPME-MVP

if [[ ! -f .env ]]; then
  echo "Erro: arquivo .env não encontrado. Copie .env.example para .env e configure DATABASE_URL."
  exit 1
fi

set -a
source .env
set +a

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "Erro: DATABASE_URL não está definida no arquivo .env."
  exit 1
fi

# ============================================================
# PASSO 1: Atualizar código
# ============================================================
echo ""
echo "📥 Passo 1: Atualizando código do GitHub..."
git pull || echo "⚠️  Aviso: falha no git pull (pode ser primeiro uso)"

# ============================================================
# PASSO 2: Instalar dependências Backend
# ============================================================
echo ""
echo "📦 Passo 2: Instalando dependências do Backend..."
cd /workspaces/ARFPME-MVP/backend
npm install --silent
echo "   ✅ Backend dependências instaladas"

# ============================================================
# PASSO 3: Gerar Prisma Client
# ============================================================
echo ""
echo "🔧 Passo 3: Gerando Prisma Client..."
npx prisma generate
echo "   ✅ Prisma Client gerado"

cd /workspaces/ARFPME-MVP
docker compose up -d --wait postgres redis
cd /workspaces/ARFPME-MVP/backend

# ============================================================
# PASSO 4: Rodar migrations
# ============================================================
echo ""
echo "🗄️ Passo 4: Executando migrations do banco..."
if [[ -d prisma/migrations ]] && find prisma/migrations -mindepth 2 -maxdepth 2 -name migration.sql -print -quit | grep -q .; then
  npx prisma migrate deploy
else
  npx prisma db push
fi
echo "   ✅ Migrations executadas"

# ============================================================
# PASSO 5: Rodar Seed
# ============================================================
echo ""
echo "🌱 Passo 5: Executando seed (dados iniciais)..."
npx prisma db seed
echo "   ✅ Seed executado"

# ============================================================
# PASSO 6: Instalar dependências Frontend
# ============================================================
echo ""
echo "📦 Passo 6: Instalando dependências do Frontend..."
cd /workspaces/ARFPME-MVP/frontend
npm install --silent
echo "   ✅ Frontend dependências instaladas"

# ============================================================
# PASSO 7: Detectar URLs do Codespace
# ============================================================
echo ""
echo "🌐 Passo 7: Detectando URLs do Codespace..."

CODESPACE_NAME=$(printf '%s' "${CODESPACE_NAME:-}" | tr '[:upper:]' '[:lower:]')
GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN="${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}"

find_free_port() {
  local candidate="$1"
  while lsof -nP -iTCP:"$candidate" -sTCP:LISTEN >/dev/null 2>&1; do
    candidate=$((candidate + 1))
  done
  printf '%s\n' "$candidate"
}

BACKEND_PORT=$(find_free_port "${BACKEND_PORT:-3000}")
FRONTEND_PORT=$(find_free_port "${FRONTEND_PORT:-5173}")
LOCAL_FRONTEND_URL="http://localhost:${FRONTEND_PORT}"

if [[ -n "$CODESPACE_NAME" ]]; then
  BACKEND_URL="https://${CODESPACE_NAME}-${BACKEND_PORT}.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}"
  FRONTEND_URL="https://${CODESPACE_NAME}-${FRONTEND_PORT}.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}"
  CORS_FRONTEND_URL="${FRONTEND_URL},${LOCAL_FRONTEND_URL}"
else
  BACKEND_URL="http://localhost:${BACKEND_PORT}"
  FRONTEND_URL="$LOCAL_FRONTEND_URL"
  CORS_FRONTEND_URL="$FRONTEND_URL"
fi

echo "   Backend URL:  $BACKEND_URL"
echo "   Frontend URL: $FRONTEND_URL"

# Usar o proxy local do Vite para evitar CORS entre as portas encaminhadas.
printf 'VITE_API_URL=/api/v1\n' > /workspaces/ARFPME-MVP/frontend/.env.local
echo "   ✅ VITE_API_URL configurado pelo proxy local"

# ============================================================
# PASSO 8: Iniciar Backend em background
# ============================================================
echo ""
echo "🚀 Passo 8: Iniciando Backend na porta 3000..."
cd /workspaces/ARFPME-MVP/backend
nohup env PORT="$BACKEND_PORT" FRONTEND_URL="$CORS_FRONTEND_URL" npm run start:dev > /tmp/arfpme-backend.log 2>&1 &
BACKEND_PID=$!
echo "   PID do Backend: $BACKEND_PID"

# Aguardar backend ficar pronto
echo "   Aguardando backend ficar pronto..."
for i in {1..30}; do
  if curl -fsS "http://localhost:${BACKEND_PORT}/api/v1/docs" > /dev/null 2>&1; then
    echo "   ✅ Backend está rodando na porta 3000"
    break
  fi
  echo "   Aguardando... ($i/30)"
  sleep 2
done

if ! curl -fsS "http://localhost:${BACKEND_PORT}/api/v1/docs" > /dev/null 2>&1; then
  echo "   ⚠️  Backend ainda não respondeu. Verifique os logs: cat /tmp/arfpme-backend.log"
fi

# ============================================================
# PASSO 9: Iniciar Frontend em background
# ============================================================
echo ""
echo "🚀 Passo 9: Iniciando Frontend na porta 5173..."
cd /workspaces/ARFPME-MVP/frontend
nohup env API_PROXY_TARGET="http://localhost:${BACKEND_PORT}" npm run dev -- --host 0.0.0.0 --port "$FRONTEND_PORT" --strictPort > /tmp/arfpme-frontend.log 2>&1 &
FRONTEND_PID=$!
echo "   PID do Frontend: $FRONTEND_PID"

# Aguardar frontend ficar pronto
echo "   Aguardando frontend ficar pronto..."
for i in {1..30}; do
  if curl -fsS "http://localhost:${FRONTEND_PORT}" > /dev/null 2>&1; then
    echo "   ✅ Frontend está rodando na porta 5173"
    break
  fi
  echo "   Aguardando... ($i/30)"
  sleep 2
done

if ! curl -fsS "http://localhost:${FRONTEND_PORT}" > /dev/null 2>&1; then
  echo "   ⚠️  Frontend ainda não respondeu. Verifique os logs: cat /tmp/arfpme-frontend.log"
fi

# ============================================================
# PASSO 10: Resumo final
# ============================================================
echo ""
echo "╔══════════════════════════════════════════════════════════════╗"
echo "║  ✅ ARFPME ESTÁ RODANDO!                                      ║"
echo "╚══════════════════════════════════════════════════════════════╝"
echo ""
echo "🌐 ACESSO AO SISTEMA:"
echo ""
echo "   Frontend:  $FRONTEND_URL"
echo "   Backend:   $BACKEND_URL/api/v1"
echo "   Swagger:   $BACKEND_URL/api/v1/docs"
echo ""
echo "🔐 CREDENCIAIS DE LOGIN:"
echo "   E-mail:    admin@arfpme.org.br"
echo "   Senha:     Senha@123"
echo ""
echo "📋 LOGS:"
echo "   Backend:   tail -f /tmp/arfpme-backend.log"
echo "   Frontend:  tail -f /tmp/arfpme-frontend.log"
echo ""
echo "🛑 Para parar tudo:"
echo "   pkill -f 'npm run start:dev'"
echo "   pkill -f 'npm run dev'"
echo ""
echo "═══════════════════════════════════════════════════════════════"