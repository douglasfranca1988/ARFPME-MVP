# ARFPME - Sistema de Gestão de Associados (MVP Fase 1)

Associação Recreativa dos Familiares dos Policiais Militares de Ecoporanga-ES
CNPJ: 02.184.559/0001-44

## Funcionalidades (Fase 1)

- **Sócios:** Cadastro completo com CPF validado, vínculo PM, desconto em folha, histórico de status
- **Dependentes:** Vinculados ao sócio, limite de idade configurável com alertas
- **Planos:** Categorias com valor mensal, regras de dependente, reajuste
- **Cobranças:** Geração automática mensal, boleto, PIX, desconto em folha, segunda via
- **Pagamentos:** Baixa manual, webhook automático, estorno, comprovante
- **Relatórios:** Sócios por forma de cobrança, repasse folha, inadimplência, recebimentos, dashboard
- **Usuários:** RBAC (Administrador, Financeiro, Secretaria, Consulta), 2FA, auditoria
- **LGPD:** Consentimento, exportação e exclusão de dados

## Tecnologias

- **Backend:** NestJS 10 + PostgreSQL 15 + Prisma ORM + Redis + BullMQ + JWT + Argon2
- **Frontend:** React 18 + Vite + Tailwind CSS + Radix UI + TanStack Query + Zustand
- **DevOps:** Docker + Docker Compose

## Instalação Rápida

```bash
# 1. Copie variáveis de ambiente
cp .env.example .env

# 2. Suba os containers (Docker)
docker-compose -f docker-compose.yml -f docker-compose.override.yml up -d

# 3. Execute migrations e seed
docker-compose exec backend npm run prisma:migrate
docker-compose exec backend npm run prisma:seed

# 4. Acesse a aplicação
# Frontend: http://localhost:5173
# API Docs: http://localhost:3000/api/v1/docs
```

### Ou via Codespace (GitHub)

1. Abra o Codespace no navegador
2. No terminal: `bash ESTABILIZAR.sh`
3. Terminal 1: `cd backend && npm run start:dev`
4. Terminal 2: `cd frontend && npm run dev -- --host 0.0.0.0`

## Credenciais Iniciais

- **Email:** admin@arfpme.org.br
- **Senha:** Senha@123
- ⚠️ Altere imediatamente no primeiro acesso

## Estrutura do Projeto

```
ARFPME-MVP/
├── backend/           # NestJS API
├── frontend/          # React App
├── docs/              # Documentação
├── scripts/           # Backup, restore, init-db
├── docker-compose.yml # Orquestração
├── .env.example       # Variáveis de ambiente
└── ESTABILIZAR.sh     # Script de instalação rápida