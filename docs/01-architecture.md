# ARFPME - Arquitetura do Sistema de Gestão de Associados

## Visão Geral da Arquitetura

```
┌─────────────────────────────────────────────────────────────────────┐
│                         FRONTEND (React)                            │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐  │
│  │  Login   │ │ Dashboard│ │  Sócios  │ │Dependents│ │Cobranças │  │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘  │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐                             │
│  │ Relatórios│ │ Config. │ │ Usuários │                             │
│  └──────────┘ └──────────┘ └──────────┘                             │
└───────────────────────────┬─────────────────────────────────────────┘
                            │ HTTPS/REST + WebSocket
┌───────────────────────────▼─────────────────────────────────────────┐
│                      BACKEND (NestJS)                               │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐  │
│  │   Auth      │ │  Sócios     │ │ Dependentes │ │  Planos     │  │
│  │  Module     │ │  Module     │ │  Module     │ │  Module     │  │
│  └─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘  │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐  │
│  │ Cobranças   │ │ Pagamentos  │ │  Relatórios │ │  Config     │  │
│  │  Module     │ │  Module     │ │  Module     │ │  Module     │  │
│  └─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘  │
│  ┌─────────────────────────────────────────────────────────────┐  │
│  │           Cross-cutting: Guards, Interceptors, Pipes        │  │
│  │           Queue (BullMQ), Events, Audit Log, LGPD           │  │
│  └─────────────────────────────────────────────────────────────┘  │
└───────────────────────────┬─────────────────────────────────────────┘
                            │
        ┌───────────────────┼───────────────────┐
        ▼                   ▼                   ▼
┌───────────────┐  ┌───────────────┐  ┌───────────────┐
│  PostgreSQL   │  │   Redis       │  │  Storage      │
│  (Dados)      │  │   (Cache/     │  │  (S3/MinIO/   │
│               │  │   Queue/      │  │   Local)      │
│               │  │   Sessions)   │  │  Termos/Comps │
└───────────────┘  └───────────────┘  └───────────────┘
        │                   │
        ▼                   ▼
┌───────────────┐  ┌───────────────┐
│  Backup Job   │  │  Gateway      │
│  (pg_dump)    │  │  Pagamento    │
│               │  │  (Asaas/Efí/  │
│               │  │   Mock)       │
└───────────────┘  └───────────────┘
```

## Stack Tecnológica

### Backend
- **Framework**: NestJS 10+ (TypeScript)
- **Database**: PostgreSQL 15+ com Prisma ORM
- **Cache/Queue**: Redis 7+ com BullMQ
- **Auth**: JWT + Argon2 + 2FA (TOTP)
- **Documentação**: Swagger/OpenAPI 3
- **Validação**: class-validator + class-transformer
- **Testes**: Jest + Supertest
- **Logs**: Pino + Loki/Grafana (futuro)

### Frontend
- **Framework**: React 18+ com TypeScript
- **Build**: Vite 5+
- **UI**: Radix UI + Tailwind CSS
- **Forms**: React Hook Form + Zod
- **State**: TanStack Query (React Query) + Zustand
- **Routing**: React Router 6
- **Charts**: Recharts
- **PDF/Excel**: jsPDF + SheetJS (xlsx)
- **i18n**: react-i18next (pt-BR)

### DevOps
- **Container**: Docker + Docker Compose
- **CI/CD**: GitHub Actions
- **Backup**: pg_dump agendado + S3

## Estrutura de Pastas

```
arfpme-mvp/
├── docker-compose.yml
├── docker-compose.override.yml.example
├── .env.example
├── README.md
├── docs/
│   ├── 01-architecture.md
│   ├── 02-data-model.md
│   ├── 03-api-spec.md
│   ├── 04-installation.md
│   ├── 05-environment.md
│   └── 06-future-phases.md
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   ├── nest-cli.json
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   ├── src/
│   │   ├── main.ts
│   │   ├── app.module.ts
│   │   ├── common/
│   │   │   ├── decorators/
│   │   │   ├── guards/
│   │   │   ├── interceptors/
│   │   │   ├── pipes/
│   │   │   ├── filters/
│   │   │   ├── dto/
│   │   │   └── utils/
│   │   ├── config/
│   │   │   ├── configuration.ts
│   │   │   └── validation.ts
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── users/
│   │   │   ├── associates/          # Sócios
│   │   │   ├── dependents/          # Dependentes
│   │   │   ├── plans/               # Planos/Categorias
│   │   │   ├── billings/            # Cobranças
│   │   │   ├── payments/            # Pagamentos
│   │   │   ├── payment-gateway/     # Abstração gateway
│   │   │   ├── reports/             # Relatórios
│   │   │   ├── audit/               # Log auditoria
│   │   │   ├── lgpd/                # LGPD
│   │   │   ├── notifications/       # Email/WhatsApp
│   │   │   ├── scheduler/           # Jobs agendados
│   │   │   └── configuration/       # Configurações sistema
│   │   └── shared/
│   │       ├── prisma/
│   │       ├── queue/
│   │       └── storage/
│   └── test/
│       ├── unit/
│       ├── integration/
│       └── e2e/
├── frontend/
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   ├── public/
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── routes.tsx
│       ├── styles/
│       ├── components/
│       │   ├── ui/                  # Componentes base (Radix + Tailwind)
│       │   ├── forms/
│       │   ├── tables/
│       │   ├── modals/
│       │   └── layout/
│       ├── pages/
│       │   ├── auth/
│       │   ├── dashboard/
│       │   ├── associates/
│       │   ├── dependents/
│       │   ├── billings/
│       │   ├── payments/
│       │   ├── reports/
│       │   ├── users/
│       │   └── settings/
│       ├── hooks/
│       ├── services/
│       │   ├── api.ts
│       │   ├── auth.ts
│       │   └── storage.ts
│       ├── store/
│       ├── types/
│       ├── utils/
│       └── i18n/
└── scripts/
    ├── backup.sh
    ├── restore.sh
    └── seed.ts
```

## Princípios de Design

### 1. Domain-Driven Design (DDD) Leve
- Módulos por domínio de negócio
- Aggregates claros (Sócio, Dependente, Cobrança, Pagamento)
- Value Objects para CPF, CEP, Telefone, Money

### 2. Clean Architecture nas Camadas
```
Controller → Service → Repository (Prisma) → Database
     │                                        ▲
     ▼                                        │
  DTOs                              Migrations/Schema
```

### 3. Separação de Responsabilidades
- **Command/Query Separation** para operações complexas
- **Event-Driven** para side effects (auditoria, notificações, status)
- **Strategy Pattern** para gateways de pagamento

### 4. Segurança por Design
- RBAC em Guards (Admin, Financeiro, Secretaria, Consulta)
- Rate limiting por IP/usuário
- Validação rigorosa de entrada
- Sanitização de saída (XSS)
- CSP headers
- Audit log imutável

### 5. Observabilidade
- Structured logging (JSON)
- Correlation IDs
- Health checks (/health, /ready)
- Metrics (Prometheus-ready)

## Padrões de Código

### Naming Conventions
- **Arquivos**: kebab-case (`associate.service.ts`)
- **Classes**: PascalCase (`AssociateService`)
- **Métodos/Variáveis**: camelCase (`createAssociate`)
- **Constantes**: UPPER_SNAKE_CASE (`MAX_DEPENDENTS`)
- **Interfaces**: PascalCase com sufixo `Interface` ou prefixo `I`
- **Enums**: PascalCase singular (`BillingStatus`)

### Git Conventions
- **Commits**: Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`)
- **Branches**: `feature/`, `fix/`, `hotfix/`, `release/`
- **PR**: Template com checklist

## Decisões Técnicas Importantes

| Decisão | Justificativa |
|---------|---------------|
| Prisma ORM | Type-safety, migrations versionadas, DX excelente |
| BullMQ + Redis | Jobs confiáveis, retry, scheduling, dashboard |
| Strategy Pattern (Gateway) | Trocar provedor sem alterar negócio |
| Soft Delete | Auditoria, LGPD, recuperação |
| Value Objects | Encapsular validação (CPF, CEP, Money) |
| Zod no Frontend | Validação compartilhada com backend (schemas) |
| TanStack Query | Cache, dedup, retry, optimistic updates |

## Escalabilidade Futura (Fases 2+)

Módulos preparados para expansão:
- **Reservas**: `ReservationModule` (quadra, piscina, salão)
- **PDV/Cantina**: `PosModule` (produtos, vendas, estoque)
- **Eventos/Locação**: `EventModule` (contratos, calendário, checklists)
- **Comunicação**: `CommunicationModule` (templates, campanhas, WhatsApp Business API)
- **App Mobile**: React Native compartilhando `types` e `services`