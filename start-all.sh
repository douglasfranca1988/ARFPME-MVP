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
# PASSO 7: Detectar URL da porta 3000 (Codespace)
# ============================================================
echo ""
echo "🌐 Passo 7: Detectando URLs do Codespace..."

# Aguardar o backend estar disponível para pegar a URL
sleep 3

# Tentar obter a URL via endpoint de health do próprio localhost
API_URL="http://localhost:3000/api/v1"

# Se estiver no Codespace, tentar descobrir a URL pública
if [ -n "$CODESPACE_NAME" ]; then
  CODESPACE_NAME_FULL=$(echo "$CODESPACE_NAME" | tr '[:upper:]' '[:lower:]')
  # Tentar descobrir via gh (GitHub CLI) se disponível
  if command -v gh &> /dev/null; then
    CODESPACE_URL=$(gh codespace list --json name,url -q ".[] | select(.name==\"$CODESPACE_NAME\") | .url" 2>/dev/null || true)
    if [ -n "$CODESPACE_URL" ]; then
      API_URL="https://${CODESPACE_NAME}-3000.${CODESPACE_URL#https://}/api/v1"
    fi
  fi
fi

# Criar .env.local do frontend
echo "VITE_API_URL=$API_URL" > /workspaces/ARFPME-MVP/frontend/.env.local
echo "   ✅ VITE_API_URL=$API_URL"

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
echo "   Frontend:  http://localhost:5173"
echo "   Backend:   http://localhost:3000/api/v1"
echo "   Swagger:   http://localhost:3000/api/v1/docs"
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