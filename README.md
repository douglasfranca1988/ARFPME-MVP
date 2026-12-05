# ARFPME - Sistema de Gestão de Associados (MVP Fase 1)

Associação Recreativa dos Familiares dos Policiais Militares de Ecoporanga-ES
CNPJ: 02.184.559/0001-44

## Funcionalidades (Fase 1)

- **Sócios:** Cadastro completo com CPF validado, vínculo PM, desconto em folha, histórico de status
- **Dependentes:** Vinculados ao sócio, limite de idade configurável com alertas
- **Planos:** Categorias com valor mensal, regras de dependente, reajuste
- **Cobranças:** Geração idempotente por competência, consulta, cancelamento e cálculo por dependentes
- **Pagamentos:** Registro manual, pagamentos parciais e atualização do saldo da cobrança
- **Relatórios:** Dashboard, cobranças por competência e recebimentos por forma de pagamento
- **Usuários:** RBAC (Administrador, Financeiro, Secretaria, Consulta), 2FA, auditoria
- **LGPD:** Consentimentos, exportação de dados e acompanhamento de solicitações

Integrações externas de boleto/PIX e exclusão física de dados não são simuladas; precisam de credenciais de gateway e validação das regras de retenção aplicáveis.

## Tecnologias

- **Backend:** NestJS 10 + PostgreSQL 15 + Prisma ORM + Redis + BullMQ + JWT + Argon2
- **Frontend:** React 18 + Vite + Tailwind CSS + Radix UI + TanStack Query + Zustand
- **DevOps:** Docker + Docker Compose

## Instalação Rápida

```bash
# Prepare o ambiente
cp .env.example .env
bash start-all.sh

# Alternativa: stack completa em Docker
docker compose up --build -d
```

O inicializador imprime os endereços disponíveis e escolhe portas livres. Como ainda não há migrations versionadas, o ambiente de desenvolvimento usa `prisma db push` antes do seed.

### Ou via Codespace (GitHub)

1. Abra o Codespace no navegador
2. No terminal, execute `cp .env.example .env` e `bash start-all.sh`
3. Use as URLs impressas pelo inicializador; os serviços também gravam logs em `/tmp/arfpme-backend.log` e `/tmp/arfpme-frontend.log`.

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
├── start-all.sh       # Inicialização completa local/Codespace
└── ESTABILIZAR.sh     # Instalação de dependências e banco