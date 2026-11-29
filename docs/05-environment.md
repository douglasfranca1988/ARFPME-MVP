# ARFPME - Referência Completa de Variáveis de Ambiente

## Tabela Completa

| Variável | Obrigatória | Padrão | Descrição |
|----------|-------------|--------|-----------|
| **Aplicação** |
| `NODE_ENV` | Não | `development` | Ambiente: `development`, `production`, `test` |
| `API_PREFIX` | Não | `api/v1` | Prefixo da API |
| `BACKEND_PORT` | Não | `3000` | Porta do backend |
| `FRONTEND_PORT` | Não | `5173` | Porta do frontend |
| `FRONTEND_URL` | Não | `http://localhost:5173` | URL do frontend (CORS) |
| `ENABLE_SWAGGER` | Não | `true` | Habilitar Swagger UI |
| `ENABLE_BULL_BOARD` | Não | `true` | Habilitar Bull Board |
| `ENABLE_MOCK_GATEWAY` | Não | `true` | Habilitar gateway mock |
| **Banco de Dados** |
| `DATABASE_URL` | **Sim** | - | URL completa PostgreSQL |
| `POSTGRES_HOST` | Não | `localhost` | Host do PostgreSQL |
| `POSTGRES_PORT` | Não | `5432` | Porta do PostgreSQL |
| `POSTGRES_USER` | Não | `arfpme` | Usuário do PostgreSQL |
| `POSTGRES_PASSWORD` | Não | `arfpme123` | Senha do PostgreSQL |
| `POSTGRES_DB` | Não | `arfpme` | Nome do banco |
| `DATABASE_SSL` | Não | `false` | Usar SSL na conexão |
| `DATABASE_POOL_SIZE` | Não | `10` | Tamanho do pool de conexões |
| **Redis** |
| `REDIS_URL` | Não | `redis://localhost:6379` | URL do Redis |
| `REDIS_HOST` | Não | `localhost` | Host do Redis |
| `REDIS_PORT` | Não | `6379` | Porta do Redis |
| `REDIS_PASSWORD` | Não | `` | Senha do Redis (opcional) |
| `REDIS_DB` | Não | `0` | Database number |
| `REDIS_TLS` | Não | `false` | Usar TLS |
| **JWT** |
| `JWT_SECRET` | **Sim** | - | Secret do access token (min 32 chars) |
| `JWT_EXPIRES_IN` | Não | `15m` | Expiração access token |
| `JWT_REFRESH_SECRET` | **Sim** | - | Secret do refresh token (min 32 chars) |
| `JWT_REFRESH_EXPIRES_IN` | Não | `7d` | Expiração refresh token |
| **Storage (MinIO/S3)** |
| `MINIO_ENDPOINT` | Não | `localhost:9000` | Endpoint MinIO |
| `MINIO_ACCESS_KEY` | Não | `minioadmin` | Access Key |
| `MINIO_SECRET_KEY` | Não | `minioadmin123` | Secret Key |
| `MINIO_BUCKET` | Não | `arfpme` | Bucket padrão |
| `MINIO_USE_SSL` | Não | `false` | Usar HTTPS |
| `AWS_REGION` | Não | `us-east-1` | Região AWS |
| **Email (SMTP)** |
| `MAIL_HOST` | Não | `smtp.gmail.com` | Host SMTP |
| `MAIL_PORT` | Não | `587` | Porta SMTP |
| `MAIL_SECURE` | Não | `false` | Usar SSL/TLS |
| `MAIL_USER` | Não | `` | Usuário SMTP |
| `MAIL_PASS` | Não | `` | Senha SMTP |
| `MAIL_FROM` | Não | `ARFPME <noreply@arfpme.org.br>` | Remetente padrão |
| **WhatsApp Business API** |
| `WHATSAPP_API_URL` | Não | `` | URL da API (ex: graph.facebook.com/v18.0/...) |
| `WHATSAPP_API_TOKEN` | Não | `` | Access Token |
| `WHATSAPP_PHONE_NUMBER_ID` | Não | `` | Phone Number ID |
| **Gateway - Asaas** |
| `ASAAS_API_KEY` | Não | `` | API Key Asaas |
| `ASAAS_ENV` | Não | `sandbox` | `sandbox` ou `production` |
| `ASAAS_WEBHOOK_SECRET` | Não | `` | Secret para validar webhook |
| **Gateway - Efí (Gerencianet)** |
| `EFI_CLIENT_ID` | Não | `` | Client ID |
| `EFI_CLIENT_SECRET` | Não | `` | Client Secret |
| `EFI_ENV` | Não | `sandbox` | `sandbox` ou `production` |
| `EFI_WEBHOOK_SECRET` | Não | `` | Secret para validar webhook |
| **Upload de Arquivos** |
| `MAX_FILE_SIZE_MB` | Não | `10` | Tamanho máximo em MB |
| `ALLOWED_MIME_TYPES` | Não | `application/pdf,image/jpeg,image/png` | Tipos MIME permitidos |
| `UPLOAD_DESTINATION` | Não | `uploads` | Pasta destino (local) |
| **Backup** |
| `BACKUP_SCHEDULE` | Não | `0 2 * * *` | Cron do backup (diário 2h) |
| `BACKUP_RETENTION_DAYS` | Não | `30` | Dias de retenção |
| `BACKUP_S3_BUCKET` | Não | `` | Bucket S3 para backups |
| `AWS_ACCESS_KEY_ID` | Não | `` | AWS Access Key |
| `AWS_SECRET_ACCESS_KEY` | Não | `` | AWS Secret Key |
| **Logging** |
| `LOG_LEVEL` | Não | `debug` | Nível: `error`, `warn`, `info`, `debug`, `verbose` |
| `LOG_FORMAT` | Não | `json` | Formato: `json`, `pretty` |
| **Feature Flags** |
| `ENABLE_2FA` | Não | `true` | Habilitar 2FA |
| **LGPD** |
| `LGPD_POLICY_VERSION` | Não | `1.0` | Versão da política de privacidade |
| `LGPD_POLICY_URL` | Não | `https://arfpme.org.br/politica-privacidade` | URL da política |
| `LGPD_CONTACT_EMAIL` | Não | `dpo@arfpme.org.br` | E-mail do DPO |
| **Ferramentas de Dev** |
| `PGADMIN_EMAIL` | Não | `admin@arfpme.org.br` | Email pgAdmin |
| `PGADMIN_PASSWORD` | Não | `admin123` | Senha pgAdmin |

---

## Geração de Secrets Seguros

### JWT Secrets
```bash
# Gere DOIS secrets diferentes (access + refresh)
openssl rand -base64 32
# Exemplo: kJ8s9fD2kL1mN3pQ4rS5tU6vW7xY8zA9bC0dE1fG2hI3jK4lM5nO6pQ7rS8tU9

# Ou use Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### MinIO Credentials
```bash
# Access Key (20 chars)
openssl rand -hex 10

# Secret Key (40 chars)
openssl rand -hex 20
```

### Database Password
```bash
# 32 chars alfanuméricos
openssl rand -base64 24 | tr -d "=+/" | cut -c1-32
```

---

## Configuração por Ambiente

### Development (.env)
```bash
NODE_ENV=development
ENABLE_SWAGGER=true
ENABLE_BULL_BOARD=true
ENABLE_MOCK_GATEWAY=true
LOG_LEVEL=debug
LOG_FORMAT=pretty
DATABASE_URL=postgresql://arfpme_dev:arfpme_dev_123@localhost:5432/arfpme_dev
REDIS_URL=redis://localhost:6379
MINIO_ENDPOINT=localhost:9000
JWT_SECRET=dev-jwt-secret-change-in-production-min-32-chars
JWT_REFRESH_SECRET=dev-refresh-secret-change-in-production-min-32-chars
MAIL_HOST=mailhog
MAIL_PORT=1025
MAIL_USER=
MAIL_PASS=
ASAAS_ENV=sandbox
EFI_ENV=sandbox
```

### Production (.env.production)
```bash
NODE_ENV=production
ENABLE_SWAGGER=false
ENABLE_BULL_BOARD=false
ENABLE_MOCK_GATEWAY=false
LOG_LEVEL=info
LOG_FORMAT=json
DATABASE_URL=postgresql://arfpme:STRONG_PASSWORD@db-host:5432/arfpme?sslmode=require
REDIS_URL=redis://:REDIS_PASSWORD@redis-host:6379
MINIO_ENDPOINT=minio-host:9000
MINIO_USE_SSL=true
JWT_SECRET=PRODUCTION_JWT_SECRET_32_CHARS_MIN
JWT_REFRESH_SECRET=PRODUCTION_REFRESH_SECRET_32_CHARS_MIN
MAIL_HOST=smtp.sendgrid.net
MAIL_PORT=587
MAIL_USER=apikey
MAIL_PASS=SG.xxxxx
MAIL_FROM="ARFPME <noreply@arfpme.org.br>"
WHATSAPP_API_URL=https://graph.facebook.com/v18.0/PHONE_ID/messages
WHATSAPP_API_TOKEN=PRODUCTION_WHATSAPP_TOKEN
ASAAS_API_KEY=PRODUCTION_ASAAS_KEY
ASAAS_ENV=production
ASAAS_WEBHOOK_SECRET=PRODUCTION_WEBHOOK_SECRET
EFI_CLIENT_ID=PRODUCTION_EFI_CLIENT_ID
EFI_CLIENT_SECRET=PRODUCTION_EFI_CLIENT_SECRET
EFI_ENV=production
EFI_WEBHOOK_SECRET=PRODUCTION_EFI_WEBHOOK_SECRET
BACKUP_S3_BUCKET=arfpme-backups-prod
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY=...
AWS_REGION=us-east-1
```

### Test (.env.test)
```bash
NODE_ENV=test
DATABASE_URL=postgresql://arfpme_test:arfpme_test@localhost:5432/arfpme_test
REDIS_URL=redis://localhost:6379/1
JWT_SECRET=test-jwt-secret-32-characters-min
JWT_REFRESH_SECRET=test-refresh-secret-32-chars-min
LOG_LEVEL=error
ENABLE_SWAGGER=false
ENABLE_MOCK_GATEWAY=true
```

---

## Validação em Runtime

A aplicação valida as variáveis na inicialização usando Joi. Variáveis obrigatórias faltando causarão falha no startup:

```bash
# Erro típico:
ValidationError: "JWT_SECRET" is required
ValidationError: "DATABASE_URL" must be a valid uri
```

---

## Docker Compose - Variáveis por Serviço

### postgres
```yaml
environment:
  POSTGRES_DB: ${POSTGRES_DB}
  POSTGRES_USER: ${POSTGRES_USER}
  POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
```

### redis
```yaml
environment: {}  # Configurado via REDIS_URL
```

### minio
```yaml
environment:
  MINIO_ROOT_USER: ${MINIO_ROOT_USER}
  MINIO_ROOT_PASSWORD: ${MINIO_ROOT_PASSWORD}
```

### backend
```yaml
environment:
  NODE_ENV: ${NODE_ENV}
  DATABASE_URL: ${DATABASE_URL}
  REDIS_URL: ${REDIS_URL}
  JWT_SECRET: ${JWT_SECRET}
  JWT_REFRESH_SECRET: ${JWT_REFRESH_SECRET}
  # ... todas as outras
```

### frontend
```yaml
environment:
  VITE_API_URL: ${VITE_API_URL}
  VITE_APP_NAME: ${VITE_APP_NAME}
```

---

## Segurança - Boas Práticas

1. **NUNCA** commite arquivos `.env` no Git
2. Use **diferentes secrets** para cada ambiente
3. Rotacione secrets periodicamente (90 dias)
4. Use **secret managers** em produção (AWS Secrets Manager, HashiCorp Vault)
5. Restrinja acesso às variáveis por princípio de menor privilégio
6. Audite quem tem acesso às credenciais de produção
7. Use `docker-compose.override.yml` (gitignored) para desenvolvimento local

---

## Troubleshooting de Variáveis

### Variável não carregada
```bash
# Verifique se o arquivo .env existe no diretório correto
ls -la .env

# Verifique sintaxe (sem espaços ao redor do =)
# ERRADO: KEY = value
# CERTO: KEY=value

# Verifique encoding (UTF-8 sem BOM)
file .env
```

### Docker não vê variáveis
```bash
# Use docker-compose config para ver variáveis resolvidas
docker-compose config

# Verifique se .env está no mesmo diretório do docker-compose.yml
# Ou especifique: docker-compose --env-file /path/to/.env up
```

### Validação falha em produção
```bash
# Teste localmente com variáveis de produção
NODE_ENV=production node -e "
const Joi = require('joi');
const schema = require('./src/config/validation').validationSchema;
const { error } = schema.validate(process.env);
if (error) console.error(error.details);
else console.log('OK');
"
```