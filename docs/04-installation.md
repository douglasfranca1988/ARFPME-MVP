# ARFPME - Guia de Instalação e Configuração

## Pré-requisitos

### Sistema
- **Docker** 24+ e **Docker Compose** 2.20+
- **Node.js** 20+ (para desenvolvimento local)
- **PostgreSQL** 15+ (se não usar Docker)
- **Redis** 7+ (se não usar Docker)
- **MinIO** ou **AWS S3** (para armazenamento de arquivos)

### Contas Externas (Opcionais)
- **Asaas** ou **Efí (Gerencianet)** - Gateway de pagamento
- **SMTP** - Envio de e-mails (Gmail, SendGrid, etc.)
- **WhatsApp Business API** - Notificações WhatsApp
- **AWS S3** - Backup de banco de dados

---

## Instalação Rápida (Docker)

### 1. Clone o repositório
```bash
git clone <repository-url>
cd ARFPME-MVP
```

### 2. Configure variáveis de ambiente
```bash
cp .env.example .env
# Edite .env com suas configurações
```

### 3. Suba os containers
```bash
# Desenvolvimento (com hot reload)
docker-compose -f docker-compose.yml -f docker-compose.override.yml up -d

# Produção
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

### 4. Execute migrations e seed
```bash
# Aguarde o banco estar pronto (healthcheck)
docker-compose exec backend npm run prisma:migrate
docker-compose exec backend npm run prisma:seed
```

### 5. Acesse a aplicação
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3000/api/v1
- **Swagger Docs**: http://localhost:3000/api/v1/docs
- **Bull Board**: http://localhost:3001/admin/queues
- **MinIO Console**: http://localhost:9001 (minioadmin/minioadmin123)
- **pgAdmin**: http://localhost:5050 (admin@arfpme.org.br/admin123)
- **Mailhog**: http://localhost:8025

---

## Configuração Detalhada

### Variáveis de Ambiente Obrigatórias

```bash
# JWT (gere com: openssl rand -base64 32)
JWT_SECRET=sua-chave-super-secreta-com-pelo-menos-32-caracteres
JWT_REFRESH_SECRET=outra-chave-super-secreta-com-pelo-menos-32-caracteres

# Database
DATABASE_URL=postgresql://user:pass@host:5432/db?schema=public

# Redis
REDIS_URL=redis://host:6379

# Storage (MinIO)
MINIO_ENDPOINT=localhost:9000
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin123
MINIO_BUCKET=arfpme
MINIO_USE_SSL=false

# Email (configure para produção)
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USER=seu-email@gmail.com
MAIL_PASS=sua-senha-de-app
MAIL_FROM="ARFPME <noreply@arfpme.org.br>"
```

### Gateways de Pagamento

#### Asaas (Recomendado)
```bash
ASAAS_API_KEY=sua-api-key-asaas
ASAAS_ENV=sandbox  # ou production
ASAAS_WEBHOOK_SECRET=seu-webhook-secret
```

#### Efí (Gerencianet)
```bash
EFI_CLIENT_ID=seu-client-id
EFI_CLIENT_SECRET=seu-client-secret
EFI_ENV=sandbox  # ou production
EFI_WEBHOOK_SECRET=seu-webhook-secret
```

### WhatsApp Business API
```bash
WHATSAPP_API_URL=https://graph.facebook.com/v18.0/PHONE_NUMBER_ID/messages
WHATSAPP_API_TOKEN=seu-access-token
WHATSAPP_PHONE_NUMBER_ID=seu-phone-number-id
```

---

## Desenvolvimento Local (Sem Docker)

### Backend
```bash
cd backend

# Instalar dependências
npm install

# Configurar banco (PostgreSQL local)
cp ../.env.example .env
# Edite .env com DATABASE_URL local

# Gerar Prisma Client
npm run prisma:generate

# Executar migrations
npm run prisma:migrate

# Seed inicial
npm run prisma:seed

# Iniciar em modo desenvolvimento
npm run start:dev
```

### Frontend
```bash
cd frontend

# Instalar dependências
npm install

# Configurar
cp .env.example .env.local
# Edite VITE_API_URL

# Iniciar
npm run dev
```

---

## Estrutura de Dados Inicial (Seed)

O seed cria:
- **Perfis**: ADMIN, FINANCEIRO, SECRETARIA, CONSULTA
- **Permissões**: CRUD para cada módulo
- **Usuário Admin**: admin@arfpme.org.br / Senha@123 (configure no .env)
- **Plano Base**: "Titular Standard" - R$ 150,00 / dia 10
- **Configurações Padrão**: Juros 1%/mês, Multa 2%, Inadimplência 30 dias
- **Tipos de Parentesco**: Cônjuge, Filho, Enteado, Pai, Mãe, Outro

### Primeiro Acesso
1. Acesse http://localhost:5173
2. Login: `admin@arfpme.org.br` / `Senha@123`
3. **Altere a senha imediatamente**
4. Configure 2FA em Perfil > Segurança
5. Crie usuários para a equipe

---

## Configuração de Produção

### Docker Compose Production
Crie `docker-compose.prod.yml`:

```yaml
version: '3.8'

services:
  postgres:
    environment:
      POSTGRES_DB: arfpme
      POSTGRES_USER: arfpme
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    deploy:
      resources:
        limits:
          memory: 2G

  redis:
    command: redis-server --appendonly yes --maxmemory 512mb --maxmemory-policy allkeys-lru
    volumes:
      - redis_data:/data

  minio:
    environment:
      MINIO_ROOT_USER: ${MINIO_ROOT_USER}
      MINIO_ROOT_PASSWORD: ${MINIO_ROOT_PASSWORD}
    volumes:
      - minio_data:/data

  backend:
    build:
      target: production
    environment:
      NODE_ENV: production
      DATABASE_URL: postgresql://arfpme:${POSTGRES_PASSWORD}@postgres:5432/arfpme
      JWT_SECRET: ${JWT_SECRET}
      JWT_REFRESH_SECRET: ${JWT_REFRESH_SECRET}
      # ... outras vars
    deploy:
      replicas: 2
      resources:
        limits:
          memory: 1G

  frontend:
    build:
      target: production
    environment:
      NODE_ENV: production
    deploy:
      replicas: 2

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./ssl:/etc/nginx/ssl:ro
    depends_on:
      - frontend
      - backend
```

### Nginx Reverse Proxy (nginx.conf)
```nginx
events {
    worker_connections 1024;
}

http {
    upstream backend {
        server backend:3000;
    }

    upstream frontend {
        server frontend:5173;
    }

    server {
        listen 80;
        server_name arfpme.org.br www.arfpme.org.br;
        return 301 https://$server_name$request_uri;
    }

    server {
        listen 443 ssl http2;
        server_name arfpme.org.br;

        ssl_certificate /etc/nginx/ssl/cert.pem;
        ssl_certificate_key /etc/nginx/ssl/key.pem;

        # Frontend
        location / {
            proxy_pass http://frontend;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }

        # API Backend
        location /api/ {
            proxy_pass http://backend;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            
            # WebSocket support
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection "upgrade";
        }

        # Health checks
        location /health {
            proxy_pass http://backend/health;
            access_log off;
        }
    }
}
```

### SSL/TLS
```bash
# Let's Encrypt (Certbot)
sudo certbot --nginx -d arfpme.org.br -d www.arfpme.org.br

# Ou use certificados próprios em ./ssl/
```

---

## Backup e Restore

### Backup Automático (Diário às 2h)
```bash
# O script está em scripts/backup.sh
# Configurado via BACKUP_SCHEDULE no .env

# Backup manual
docker-compose exec backend npm run db:backup

# Restore
docker-compose exec backend npm run db:restore -- <backup-file>
```

### Script de Backup (scripts/backup.sh)
```bash
#!/bin/bash
set -e

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="arfpme_backup_${DATE}.sql"
S3_PATH="s3://${BACKUP_S3_BUCKET}/${BACKUP_FILE}"

# Dump do banco
pg_dump -h postgres -U arfpme -d arfpme --no-owner --no-privileges > /tmp/${BACKUP_FILE}

# Comprimir
gzip /tmp/${BACKUP_FILE}

# Upload para S3/MinIO
aws s3 cp /tmp/${BACKUP_FILE}.gz ${S3_PATH}.gz --endpoint-url ${MINIO_ENDPOINT}

# Limpeza local
rm -f /tmp/${BACKUP_FILE}.gz

# Limpeza antiga (retention)
aws s3 ls s3://${BACKUP_S3_BUCKET}/ | while read -r line; do
    FILE_DATE=$(echo $line | awk '{print $1" "$2}')
    FILE_NAME=$(echo $line | awk '{print $4}')
    if [[ $(date -d "$FILE_DATE" +%s) -lt $(date -d "-${BACKUP_RETENTION_DAYS} days" +%s) ]]; then
        aws s3 rm s3://${BACKUP_S3_BUCKET}/${FILE_NAME} --endpoint-url ${MINIO_ENDPOINT}
    fi
done
```

---

## Monitoramento e Logs

### Logs da Aplicação
```bash
# Ver logs do backend
docker-compose logs -f backend

# Ver logs do frontend
docker-compose logs -f frontend

# Ver todos os logs
docker-compose logs -f
```

### Health Checks
```bash
# Backend
curl http://localhost:3000/health

# Database
docker-compose exec postgres pg_isready -U arfpme

# Redis
docker-compose exec redis redis-cli ping
```

### Métricas (Prometheus - Futuro)
- `/metrics` endpoint no backend
- Grafana dashboards para: requests, latency, errors, queue depth

---

## Troubleshooting

### Problemas Comuns

#### 1. Banco não conecta
```bash
# Verifique se o postgres está healthy
docker-compose ps postgres

# Ver logs
docker-compose logs postgres

# Teste conexão manual
docker-compose exec backend npx prisma db pull
```

#### 2. Redis connection refused
```bash
docker-compose ps redis
docker-compose logs redis
# Verifique REDIS_URL no .env
```

#### 3. MinIO access denied
```bash
# Verifique credenciais no .env
# Acesse console em :9001 e verifique bucket
```

#### 4. Email não envia
```bash
# Teste SMTP
docker-compose exec backend node -e "
const nodemailer = require('nodemailer');
const t = nodemailer.createTransport({host:'smtp.gmail.com',port:587,secure:false,auth:{user:'${MAIL_USER}',pass:'${MAIL_PASS}'}});
t.verify(console.log);
"
```

#### 5. Webhook não recebe
- Verifique se a URL pública está acessível (ngrok para dev)
- Confira assinatura do webhook no gateway
- Verifique logs: `docker-compose logs backend | grep webhook`

---

## Comandos Úteis

```bash
# Reset completo (CUIDADO: apaga dados)
docker-compose down -v
docker-compose up -d

# Apenas rebuild backend
docker-compose build backend
docker-compose up -d backend

# Shell no container
docker-compose exec backend sh
docker-compose exec postgres psql -U arfpme -d arfpme

# Prisma Studio (GUI do banco)
docker-compose exec backend npx prisma studio

# Ver migrations
docker-compose exec backend npx prisma migrate status

# Criar nova migration
docker-compose exec backend npx prisma migrate dev --name nome-da-migration

# Deploy migrations (produção)
docker-compose exec backend npx prisma migrate deploy
```

---

## Checklist de Deploy em Produção

- [ ] Variáveis de ambiente configuradas (`.env.production`)
- [ ] JWT secrets fortes (32+ chars)
- [ ] SSL/TLS configurado no Nginx
- [ ] Domínio apontando para servidor
- [ ] Backup automático testado
- [ ] Monitoramento configurado
- [ ] Logs centralizados (Loki/ELK)
- [ ] Rate limiting ajustado
- [ ] CORS configurado para domínio real
- [ ] Webhooks de pagamento com URLs de produção
- [ ] Email SMTP de produção testado
- [ ] WhatsApp Business API aprovado
- [ ] Testes de carga realizados
- [ ] Documentação da API acessível apenas internamente
- [ ] pgAdmin/Mailhog desabilitados em produção