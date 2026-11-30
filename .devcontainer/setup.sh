#!/bin/bash
set -e

echo "🚀 ARFPME - Instalando PostgreSQL e Redis..."

sudo apt-get update -qq
sudo apt-get install -y -qq postgresql postgresql-client redis-server

echo "🐘 Configurando PostgreSQL..."
sudo service postgresql start
sudo -u postgres psql -c "ALTER USER postgres WITH PASSWORD 'arfpme123';" 2>/dev/null || true
sudo -u postgres psql -c "CREATE USER arfpme WITH PASSWORD 'arfpme123';" 2>/dev/null || true
sudo -u postgres psql -c "CREATE DATABASE arfpme OWNER arfpme;" 2>/dev/null || true
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE arfpme TO arfpme;" 2>/dev/null || true

echo "🔴 Iniciando Redis..."
sudo service redis-server start

echo "📦 Instalando dependências do Backend..."
cd /workspaces/ARFPME-MVP/backend
npm ci
npx prisma generate
npx prisma migrate deploy
npx prisma db seed

echo "🎨 Instalando dependências do Frontend..."
cd /workspaces/ARFPME-MVP/frontend
npm ci

echo "✅ SETUP CONCLUÍDO!"
