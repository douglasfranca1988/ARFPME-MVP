#!/bin/bash
set -e

echo "╔══════════════════════════════════════════════════════════════╗"
echo "║  ARFPME - INICIALIZAÇÃO COMPLETA AUTOMÁTICA                   ║"
echo "╚══════════════════════════════════════════════════════════════╝"

cd /workspaces/ARFPME-MVP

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

# ============================================================
# PASSO 4: Rodar migrations
# ============================================================
echo ""
echo "🗄️ Passo 4: Executando migrations do banco..."
npx prisma migrate deploy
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

CODESPACE_NAME=$(echo "${CODESPACE_NAME}" | tr '[:upper:]' '[:lower:]')
GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN="${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}"

# URL do backend (porta 3000)
BACKEND_URL="https://${CODESPACE_NAME}-3000.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}"
# URL do frontend (porta 5173)
FRONTEND_URL="https://${CODESPACE_NAME}-5173.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}"

echo "   Backend URL:  $BACKEND_URL"
echo "   Frontend URL: $FRONTEND_URL"

# Criar .env.local do frontend com a URL correta do BACKEND (porta 3000)
echo "VITE_API_URL=${BACKEND_URL}/api/v1" > /workspaces/ARFPME-MVP/frontend/.env.local
echo "   ✅ VITE_API_URL configurado para o backend (porta 3000)"

# ============================================================
# PASSO 8: Iniciar Backend em background
# ============================================================
echo ""
echo "🚀 Passo 8: Iniciando Backend na porta 3000..."
cd /workspaces/ARFPME-MVP/backend
nohup npm run start:dev > /tmp/arfpme-backend.log 2>&1 &
BACKEND_PID=$!
echo "   PID do Backend: $BACKEND_PID"

# Aguardar backend ficar pronto
echo "   Aguardando backend ficar pronto..."
for i in {1..30}; do
  if curl -s http://localhost:3000/health > /dev/null 2>&1; then
    echo "   ✅ Backend está rodando na porta 3000"
    break
  fi
  echo "   Aguardando... ($i/30)"
  sleep 2
done

if ! curl -s http://localhost:3000/health > /dev/null 2>&1; then
  echo "   ⚠️  Backend ainda não respondeu. Verifique os logs: cat /tmp/arfpme-backend.log"
fi

# ============================================================
# PASSO 9: Iniciar Frontend em background
# ============================================================
echo ""
echo "🚀 Passo 9: Iniciando Frontend na porta 5173..."
cd /workspaces/ARFPME-MVP/frontend
nohup npm run dev -- --host 0.0.0.0 > /tmp/arfpme-frontend.log 2>&1 &
FRONTEND_PID=$!
echo "   PID do Frontend: $FRONTEND_PID"

# Aguardar frontend ficar pronto
echo "   Aguardando frontend ficar pronto..."
for i in {1..30}; do
  if curl -s http://localhost:5173 > /dev/null 2>&1; then
    echo "   ✅ Frontend está rodando na porta 5173"
    break
  fi
  echo "   Aguardando... ($i/30)"
  sleep 2
done

if ! curl -s http://localhost:5173 > /dev/null 2>&1; then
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