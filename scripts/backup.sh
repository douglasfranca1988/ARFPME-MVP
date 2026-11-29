#!/bin/bash
# ARFPME - Backup Script
# Usage: ./scripts/backup.sh [environment]

set -e

ENVIRONMENT=${1:-production}
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/tmp/arfpme_backups"
BACKUP_FILE="arfpme_backup_${ENVIRONMENT}_${DATE}.sql"
COMPRESSED_FILE="${BACKUP_FILE}.gz"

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

BACKUP_S3_BUCKET=${BACKUP_S3_BUCKET}
AWS_REGION=${AWS_REGION:-us-east-1}
MINIO_ENDPOINT=${MINIO_ENDPOINT}

RETENTION_DAYS=${BACKUP_RETENTION_DAYS:-30}

echo "🔄 Iniciando backup do banco de dados..."
echo "   Ambiente: ${ENVIRONMENT}"
echo "   Host: ${POSTGRES_HOST}:${POSTGRES_PORT}"
echo "   Database: ${POSTGRES_DB}"

# Create backup directory
mkdir -p ${BACKUP_DIR}

# Perform backup
echo "📦 Fazendo dump do banco..."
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

# Compress
echo "🗜️ Comprimindo..."
gzip "${BACKUP_DIR}/${BACKUP_FILE}"

# Verify backup
BACKUP_SIZE=$(du -h "${BACKUP_DIR}/${COMPRESSED_FILE}" | cut -f1)
echo "✅ Backup criado: ${COMPRESSED_FILE} (${BACKUP_SIZE})"

# Upload to S3/MinIO if configured
if [ -n "${BACKUP_S3_BUCKET}" ] && [ -n "${MINIO_ENDPOINT}" ]; then
    echo "☁️ Enviando para storage..."
    
    # Configure AWS CLI for MinIO
    export AWS_ACCESS_KEY_ID=${MINIO_ACCESS_KEY:-${AWS_ACCESS_KEY_ID}}
    export AWS_SECRET_ACCESS_KEY=${MINIO_SECRET_KEY:-${AWS_SECRET_ACCESS_KEY}}
    export AWS_DEFAULT_REGION=${AWS_REGION}
    
    aws s3 cp \
        "${BACKUP_DIR}/${COMPRESSED_FILE}" \
        "s3://${BACKUP_S3_BUCKET}/${ENVIRONMENT}/${COMPRESSED_FILE}" \
        --endpoint-url "http${MINIO_USE_SSL:-false}://${MINIO_ENDPOINT}" \
        --storage-class STANDARD
    
    echo "✅ Upload concluído"
    
    # Cleanup old backups from S3
    echo "🧹 Limpando backups antigos (>${RETENTION_DAYS} dias)..."
    aws s3 ls "s3://${BACKUP_S3_BUCKET}/${ENVIRONMENT}/" \
        --endpoint-url "http${MINIO_USE_SSL:-false}://${MINIO_ENDPOINT}" \
        | while read -r line; do
            FILE_DATE=$(echo $line | awk '{print $1" "$2}')
            FILE_NAME=$(echo $line | awk '{print $4}')
            
            if [ -n "$FILE_NAME" ] && [[ "$FILE_NAME" == arfpme_backup_* ]]; then
                FILE_TIMESTAMP=$(date -d "$FILE_DATE" +%s 2>/dev/null || date -j -f "%Y-%m-%d %H:%M:%S" "$FILE_DATE" +%s 2>/dev/null)
                CUTOFF_TIMESTAMP=$(date -d "-${RETENTION_DAYS} days" +%s 2>/dev/null || date -j -v-${RETENTION_DAYS}d +%s 2>/dev/null)
                
                if [ -n "$FILE_TIMESTAMP" ] && [ -n "$CUTOFF_TIMESTAMP" ] && [ "$FILE_TIMESTAMP" -lt "$CUTOFF_TIMESTAMP" ]; then
                    echo "   Removendo: $FILE_NAME"
                    aws s3 rm "s3://${BACKUP_S3_BUCKET}/${ENVIRONMENT}/${FILE_NAME}" \
                        --endpoint-url "http${MINIO_USE_SSL:-false}://${MINIO_ENDPOINT}"
                fi
            fi
        done
fi

# Cleanup local old backups
echo "🧹 Limpando backups locais antigos..."
find ${BACKUP_DIR} -name "arfpme_backup_${ENVIRONMENT}_*.sql.gz" -mtime +${RETENTION_DAYS} -delete

echo "✅ Backup finalizado com sucesso!"
echo "   Arquivo: ${BACKUP_DIR}/${COMPRESSED_FILE}"
echo "   Tamanho: ${BACKUP_SIZE}"