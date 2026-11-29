# ARFPME - Especificação da API (OpenAPI/Swagger)

## Visão Geral

A API segue padrões REST com versionamento na URL (`/api/v1`). Todas as respostas seguem o formato:

```json
{
  "success": true,
  "data": {},
  "meta": {
    "timestamp": "2024-01-15T10:30:00.000Z",
    "path": "/api/v1/associates",
    "method": "GET"
  }
}
```

## Autenticação

- **JWT Bearer Token** no header: `Authorization: Bearer <token>`
- **Refresh Token** para renovação
- **2FA** opcional para administradores

## Endpoints Principais

### Auth
```
POST   /api/v1/auth/login           # Login
POST   /api/v1/auth/register        # Registro (primeiro admin)
POST   /api/v1/auth/refresh         # Renovar token
POST   /api/v1/auth/logout          # Logout
POST   /api/v1/auth/change-password # Alterar senha
POST   /api/v1/auth/forgot-password # Solicitar reset
POST   /api/v1/auth/reset-password  # Reset com token

# 2FA
GET    /api/v1/auth/2fa/setup       # Configurar 2FA (QR Code)
POST   /api/v1/auth/2fa/verify      # Verificar e ativar
POST   /api/v1/auth/2fa/disable     # Desativar 2FA
GET    /api/v1/auth/me              # Usuário logado
```

### Users (Admin)
```
GET    /api/v1/users                # Listar (paginado, filtros)
POST   /api/v1/users                # Criar
GET    /api/v1/users/:id            # Obter
PUT    /api/v1/users/:id            # Atualizar
DELETE /api/v1/users/:id            # Excluir (soft)
POST   /api/v1/users/:id/profiles   # Atribuir perfil
DELETE /api/v1/users/:id/profiles/:perfilId  # Remover perfil
```

### Associates (Sócios)
```
GET    /api/v1/associates                    # Listar (paginado, filtros)
POST   /api/v1/associates                    # Cadastrar
GET    /api/v1/associates/dashboard          # Estatísticas dashboard
GET    /api/v1/associates/:id                # Obter
PUT    /api/v1/associates/:id                # Atualizar
PUT    /api/v1/associates/:id/status         # Alterar status
PUT    /api/v1/associates/:id/desconto-folha # Atualizar desconto folha
POST   /api/v1/associates/:id/foto           # Upload foto
POST   /api/v1/associates/:id/termo-autorizacao # Upload termo
DELETE /api/v1/associates/:id                # Excluir (soft)

# Dependentes
GET    /api/v1/associates/:socioId/dependents           # Listar dependentes
POST   /api/v1/associates/:socioId/dependents           # Cadastrar dependente
GET    /api/v1/associates/:socioId/dependents/age-limits # Verificar limites idade
GET    /api/v1/associates/:socioId/dependents/:id       # Obter dependente
PUT    /api/v1/associates/:socioId/dependents/:id       # Atualizar
PUT    /api/v1/associates/:socioId/dependents/:id/status # Alterar status
POST   /api/v1/associates/:socioId/dependents/:id/foto  # Upload foto
DELETE /api/v1/associates/:socioId/dependents/:id       # Excluir

# Cobranças do sócio
GET    /api/v1/associates/:id/cobrancas         # Listar cobranças
```

### Plans (Planos/Categorias)
```
GET    /api/v1/plans                    # Listar
POST   /api/v1/plans                    # Criar
GET    /api/v1/plans/:id                # Obter
PUT    /api/v1/plans/:id                # Atualizar
DELETE /api/v1/plans/:id                # Excluir

# Regras de dependentes
POST   /api/v1/plans/:id/dependent-rules           # Criar regra
PUT    /api/v1/plans/dependent-rules/:ruleId       # Atualizar regra
DELETE /api/v1/plans/dependent-rules/:ruleId       # Excluir regra

# Configurações
GET    /api/v1/plans/:id/config           # Obter config
PUT    /api/v1/plans/:id/config           # Atualizar config
```

### Billings (Cobranças)
```
GET    /api/v1/billings                           # Listar
POST   /api/v1/billings/generate                  # Gerar mensal (job)
POST   /api/v1/billings/generate-manual           # Gerar avulsa
GET    /api/v1/billings/:id                       # Obter
PUT    /api/v1/billings/:id                       # Atualizar
POST   /api/v1/billings/:id/emitir                # Emitir boleto/PIX
POST   /api/v1/billings/:id/cancelar              # Cancelar
POST   /api/v1/billings/:id/segunda-via           # Segunda via
GET    /api/v1/billings/:id/pdf                   # PDF do boleto
```

### Payments (Pagamentos)
```
GET    /api/v1/payments                           # Listar
POST   /api/v1/payments                           # Baixa manual
GET    /api/v1/payments/:id                       # Obter
PUT    /api/v1/payments/:id                       # Atualizar
POST   /api/v1/payments/:id/confirmar             # Confirmar
POST   /api/v1/payments/:id/estornar              # Estornar
POST   /api/v1/payments/:id/comprovante           # Upload comprovante
```

### Payment Gateway (Webhooks)
```
POST   /api/v1/webhooks/asaas          # Webhook Asaas
POST   /api/v1/webhooks/efi            # Webhook Efí
POST   /api/v1/webhooks/mock           # Webhook Mock (testes)
```

### Reports (Relatórios)
```
GET    /api/v1/reports/socios-forma-cobranca    # Sócios por forma de cobrança
GET    /api/v1/reports/repass-folha             # Repasse desconto folha
GET    /api/v1/reports/inadimplencia            # Inadimplência
GET    /api/v1/reports/recebimentos             # Recebimentos
GET    /api/v1/reports/socios-dependentes       # Sócios e dependentes
GET    /api/v1/reports/dashboard                # Dashboard

# Exportação
GET    /api/v1/reports/:type/export?format=pdf|excel|csv
```

### Configuration
```
GET    /api/v1/config                       # Listar configs
GET    /api/v1/config/:key                  # Obter config
PUT    /api/v1/config/:key                  # Atualizar config
```

### Audit
```
GET    /api/v1/audit                        # Log auditoria (paginado)
GET    /api/v1/audit/:id                    # Detalhe
```

### LGPD
```
GET    /api/v1/lgpd/consentimentos/:socioId     # Consentimentos
POST   /api/v1/lgpd/consentimentos              # Registrar consentimento
POST   /api/v1/lgpd/solicitacoes                # Nova solicitação
GET    /api/v1/lgpd/solicitacoes                # Listar solicitações
GET    /api/v1/lgpd/solicitacoes/:id            # Detalhe
PUT    /api/v1/lgpd/solicitacoes/:id/processar  # Processar
GET    /api/v1/lgpd/export/:socioId             # Exportar dados
POST   /api/v1/lgpd/anonymize/:socioId          # Anonimizar
```

## Filtros Comuns (Query Params)

### Paginação
- `page` (default: 1)
- `limit` (default: 20, max: 100)
- `sortBy` (default: createdAt)
- `sortOrder` (asc|desc, default: desc)

### Filtros de Sócio
- `search` - busca por nome, CPF, matrícula, email
- `status` - ATIVO, INADIMPLENTE, SUSPENSO, CANCELADO
- `categoria` - TITULAR, CONTRIBUINTE, HONORARIO
- `descontoFolha` - TODOS, SIM, NAO
- `postoGraduacao` - filtro textual
- `lotacaoUnidade` - filtro textual

### Filtros de Cobrança
- `status` - PENDENTE, VENCIDA, PAGA, PARCIAL, CANCELADA, DESCONTO_FOLHA
- `formaCobranca` - BOLETO, PIX, FOLHA, MANUAL
- `competenciaId` - UUID
- `socioId` - UUID
- `vencimentoInicio` / `vencimentoFim` - ISO date

### Filtros de Pagamento
- `status` - CONFIRMADO, PENDENTE, ESTORNADO, REJEITADO
- `formaPagamento` - BOLETO, PIX, DINHEIRO, TRANSFERENCIA, FOLHA
- `cobrancaId` - UUID
- `dataPagamentoInicio` / `dataPagamentoFim` - ISO date

## Códigos de Erro

| Código | HTTP | Descrição |
|--------|------|-----------|
| VALIDATION_ERROR | 400 | Dados de entrada inválidos |
| DUPLICATE_ENTRY | 409 | Violação de unique constraint |
| FOREIGN_KEY_VIOLATION | 400 | Referência inválida |
| NOT_FOUND | 404 | Registro não encontrado |
| UNAUTHORIZED | 401 | Token inválido/expirado |
| FORBIDDEN | 403 | Sem permissão |
| INTERNAL_ERROR | 500 | Erro interno |

## Rate Limiting

- 100 requests/minuto por IP
- Headers de resposta: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`

## Versionamento

- v1: Atual (estável)
- URLs: `/api/v1/...`
- Headers: `Accept: application/vnd.arfpme.v1+json`

## Webhooks

### Asaas
```
POST /api/v1/webhooks/asaas
Headers: asaas-signature: <signature>
Eventos: PAYMENT_RECEIVED, PAYMENT_DELETED, PAYMENT_OVERDUE
```

### Efí (Gerencianet)
```
POST /api/v1/webhooks/efi
Headers: x-sender: <sender>, x-signature: <signature>
Eventos: pix.payment, pix.refund, charge.paid
```

## Exemplos de Uso

### Login
```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@arfpme.org.br", "password": "Senha@123"}'
```

### Criar Sócio
```bash
curl -X POST http://localhost:3000/api/v1/associates \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "nomeCompleto": "João Silva",
    "cpf": "123.456.789-00",
    "dataNascimento": "1980-05-15",
    "sexo": "M",
    "estadoCivil": "CASADO",
    "telefone": "(27) 99999-9999",
    "email": "joao@email.com",
    "dataAdmissao": "2020-01-15",
    "categoria": "TITULAR",
    "categoriaPlanoId": "uuid-do-plano",
    "endereco": {
      "cep": "29980-000",
      "rua": "Rua A",
      "numero": "100",
      "bairro": "Centro",
      "cidade": "Ecoporanga",
      "uf": "ES"
    }
  }'
```

### Listar Sócios com Filtros
```bash
curl -G http://localhost:3000/api/v1/associates \
  -H "Authorization: Bearer <token>" \
  -d status=ATIVO \
  -d categoria=TITULAR \
  -d page=1 \
  -d limit=20
```