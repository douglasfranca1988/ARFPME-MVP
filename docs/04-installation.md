# ARFPME - Guia de Instalação e Configuração

## Pré-requisitos

- Docker 24+ e Docker Compose 2.20+

## Instalação Rápida

```bash
# 1. Copie variáveis de ambiente
cp .env.example .env

# 2. Suba os containers (desenvolvimento)
docker-compose -f docker-compose.yml -f docker-compose.override.yml up -d

# 3. Execute migrations e seed
docker-compose exec backend npm run prisma:migrate
docker-compose exec backend npm run prisma:seed

# 4. Acesse a aplicação
# Frontend: http://localhost:5173
# API Docs: http://localhost:3000/api/v1/docs
```

## Credenciais Iniciais

- **Email**: admin@arfpme.org.br
- **Senha**: Senha@123
- ⚠️ Altere imediatamente no primeiro acesso