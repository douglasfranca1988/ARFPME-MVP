#!/bin/bash
# ARFPME - Restore Script
# Usage: ./scripts/restore.sh [backup_file] [environment]

set -e

BACKUP_FILE=${1}
ENVIRONMENT=${2:-production}

if [ -z "${BACKUP_FILE}" ]; then
    echo "❌ Uso: $0 <arquivo_backup.sql.gz> [environment]"
    echo "   Exemplo: $0 arfpme_backup_production_20240115_020000.sql.gz production"
    exit 1
fi

if [ ! -f "${BACKUP_FILE}" ]; then
    echo "❌ Arquivo não encontrado: ${BACKUP_FILE}"
    exit 1
fi

# Load environment variables
if [ -f ".env.${ENVIRONMENT}" ]; then
    export $(cat .env.${ENVIRONMENT} | grep -v '^#' | xargs)
elif [ -f ".env" ]; then
    export $(cat .env | grep -v '^#' | xargs)
fi

# Default values
POSTGRES_HOST=${POSTGRES_HOST:-localhost}
POSTGRES_PORT=${POSTGRES_PORT:-5432}
POSTGRES_USER=${POSTGRES_USER:-arfpme}
POSTGRES_DB=${POSTGRES_DB:-arfpme}
POSTGRES_PASSWORD=${POSTGRES_PASSWORD}

echo "🔄 Iniciando restore do banco de dados..."
echo "   Ambiente: ${ENVIRONMENT}"
echo "   Arquivo: ${BACKUP_FILE}"
echo "   Host: ${POSTGRES_HOST}:${POSTGRES_PORT}"
echo "   Database: ${POSTGRES_DB}"

# Confirm
read -p "⚠️  ATENÇÃO: Isso irá SUBSTITUIR o banco atual. Continuar? (s/N): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Ss]$ ]]; then
    echo "❌ Operação cancelada"
    exit 1
fi

# Check if file is compressed
if [[ "${BACKUP_FILE}" == *.gz ]]; then
    echo "🗜️ Descomprimindo..."
    gunzip -c "${BACKUP_FILE}" | PGPASSWORD="${POSTGRES_PASSWORD}" psql \
        -h "${POSTGRES_HOST}" \
        -p "${POSTGRES_PORT}" \
        -U "${POSTGRES_USER}" \
        -d "${POSTGRES_DB}" \
        --quiet \
        --no-psqlrc
else
    PGPASSWORD="${POSTGRES_PASSWORD}" psql \
        -h "${POSTGRES_HOST}" \
        -p "${POSTGRES_PORT}" \
        -U "${POSTGRES_USER}" \
        -d "${POSTGRES_DB}" \
        --quiet \
        --no-psqlrc \
        -f "${BACKUP_FILE}"
fi

echo "✅ Restore concluído com sucesso!"

# Run migrations to ensure schema is up to date
echo "🔧 Executando migrations..."
cd backend
npm run prisma:migrate:deploy

echo "✅ Processo finalizado!"