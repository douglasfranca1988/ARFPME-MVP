#!/bin/bash
set -e
ENVIRONMENT=${1:-production}
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/tmp/arfpme_backups"
BACKUP_FILE="arfpme_backup_${ENVIRONMENT}_${DATE}.sql"
COMPRESSED_FILE="${BACKUP_FILE}.gz"

if [ -f ".env.${ENVIRONMENT}" ]; then
    export $(cat .env.${ENVIRONMENT} | grep -v '^#' | xargs)
elif [ -f ".env" ]; then
    export $(cat .env | grep -v '^#' | xargs)
fi

POSTGRES_HOST=${POSTGRES_HOST:-localhost}
POSTGRES_PORT=${POSTGRES_PORT:-5432}
POSTGRES_USER=${POSTGRES_USER:-arfpme}
POSTGRES_DB=${POSTGRES_DB:-arfpme}
POSTGRES_PASSWORD=${POSTGRES_PASSWORD}

BACKUP_S3_BUCKET=${BACKUP_S3_BUCKET}
AWS_REGION=${AWS_REGION:-us-east-1}
MINIO_ENDPOINT=${MINIO_ENDPOINT}
RETENTION_DAYS=${BACKUP_RETENTION_DAYS:-30}

echo "🔄 Iniciando backup do banco de dados..."
echo "   Ambiente: ${ENVIRONMENT}"
echo "   Host: ${POSTGRES_HOST}:${POSTGRES_PORT}"
echo "   Database: ${POSTGRES_DB}"

mkdir -p ${BACKUP_DIR}

PGPASSWORD="${POSTGRES_PASSWORD}" pg_dump \
    -h "${POSTGRES_HOST}" \
    -p "${POSTGRES_PORT}" \
    -U "${POSTGRES_USER}" \
    -d "${POSTGRES_DB}" \
    --no-owner \
    --no-privileges \
    --clean \
    --if-exists \
    --format=plain \
    --encoding=UTF-8 \
    > "${BACKUP_DIR}/${BACKUP_FILE}"

gzip "${BACKUP_DIR}/${BACKUP_FILE}"

BACKUP_SIZE=$(du -h "${BACKUP_DIR}/${COMPRESSED_FILE}" | cut -f1)
echo "✅ Backup criado: ${COMPRESSED_FILE} (${BACKUP_SIZE})"

if [ -n "${BACKUP_S3_BUCKET}" ] && [ -n "${MINIO_ENDPOINT}" ]; then
    echo "☁️ Enviando para storage..."
    export AWS_ACCESS_KEY_ID=${MINIO_ACCESS_KEY:-${AWS_ACCESS_KEY_ID}}
    export AWS_SECRET_ACCESS_KEY=${MINIO_SECRET_KEY:-${AWS_SECRET_ACCESS_KEY}}
    export AWS_DEFAULT_REGION=${AWS_REGION}

    aws s3 cp \
        "${BACKUP_DIR}/${COMPRESSED_FILE}" \
        "s3://${BACKUP_S3_BUCKET}/${ENVIRONMENT}/${COMPRESSED_FILE}" \
        --endpoint-url "http${MINIO_USE_SSL:-false}://${MINIO_ENDPOINT}" \
        --storage-class STANDARD

    echo "✅ Upload concluído"
fi

find ${BACKUP_DIR} -name "arfpme_backup_${ENVIRONMENT}_*.sql.gz" -mtime +${RETENTION_DAYS} -delete

echo "✅ Backup finalizado com sucesso!"
echo "   Arquivo: ${BACKUP_DIR}/${COMPRESSED_FILE}"
echo "   Tamanho: ${BACKUP_SIZE}"