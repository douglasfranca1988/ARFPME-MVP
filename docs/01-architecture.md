# ARFPME - Arquitetura do Sistema de Gestão de Associados

## Stack Tecnológica

### Backend
- **Framework**: NestJS 10+ (TypeScript)
- **Database**: PostgreSQL 15+ com Prisma ORM
- **Cache/Queue**: Redis 7+ com BullMQ
- **Auth**: JWT + Argon2 + 2FA (TOTP)
- **Documentação**: Swagger/OpenAPI 3
- **Validação**: class-validator + class-transformer
- **Testes**: Jest + Supertest
- **Logs**: Pino

### Frontend
- **Framework**: React 18+ com TypeScript
- **Build**: Vite 5+
- **UI**: Radix UI + Tailwind CSS
- **Forms**: React Hook Form + Zod
- **State**: TanStack Query + Zustand
- **Routing**: React Router 6
- **Charts**: Recharts
- **PDF/Excel**: jsPDF + SheetJS (xlsx)
- **i18n**: react-i18next (pt-BR)

### DevOps
- **Container**: Docker + Docker Compose
- **Backup**: pg_dump agendado

## Estrutura de Pastas

```
ARFPME-MVP/
├── backend/           # NestJS API
├── frontend/          # React App
├── docs/              # Documentação
├── scripts/           # Backup, restore, init-db
├── docker-compose.yml # Orquestração
└── .env.example       # Variáveis de ambiente
```

## Princípios de Design

- Domain-Driven Design (DDD) leve
- Clean Architecture nas camadas
- Command/Query Separation
- Event-Driven para side effects
- Estratégia (Strategy Pattern) para gateways de pagamento
- Soft Delete para auditoria e recuperação
- Observabilidade com structured logging