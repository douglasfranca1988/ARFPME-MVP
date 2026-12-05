#!/bin/bash
set -e

echo "╔══════════════════════════════════════════════════════════════╗"
echo "║  ARFPME - INSTALAÇÃO COMPLETA (Codespace / Docker)            ║"
echo "╚══════════════════════════════════════════════════════════════╝"

echo ""
echo "📦 Passo 1: Instalar dependências do Backend..."
cd backend
npm install

echo ""
echo "🔧 Passo 2: Gerar Prisma Client..."
npx prisma generate

echo ""
echo "🗄️ Passo 3: Executar migrations..."
npx prisma migrate deploy

echo ""
echo "🌱 Passo 4: Executar Seed (dados iniciais)..."
npx prisma db seed

echo ""
echo "📦 Passo 5: Instalar dependências do Frontend..."
cd ../frontend
npm install

echo ""
echo "╔══════════════════════════════════════════════════════════════╗"
echo "║  ✅ INSTALAÇÃO CONCLUÍDA!                                      ║"
echo "╚══════════════════════════════════════════════════════════════╝"
echo ""
echo "▶️ Para iniciar o Backend:"
echo "   cd /workspaces/ARFPME-MVP/backend && npm run start:dev"
echo ""
echo "▶️ Para iniciar o Frontend:"
echo "   cd /workspaces/ARFPME-MVP/frontend && npm run dev -- --host 0.0.0.0"
echo ""
echo "🔐 Login: admin@arfpme.org.br / Senha@123"
echo ""
echo "🌐 Portas:"
echo "   Backend API: 3000 (http://localhost:3000/api/v1)"
echo "   Frontend: 5173 (http://localhost:5173)"
echo "   Swagger: 3000 (http://localhost:3000/api/v1/docs)"