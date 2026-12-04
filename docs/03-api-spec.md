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
```

### Users (Admin)
```
GET    /api/v1/users                # Listar (paginado, filtros)
POST   /api/v1/users                # Criar
GET    /api/v1/users/:id            # Obter
PUT    /api/v1/users/:id            # Atualizar
DELETE /api/v1/users/:id            # Excluir (soft)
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
DELETE /api/v1/associates/:id                # Excluir (soft)

# Dependentes
GET    /api/v1/associates/:socioId/dependents           # Listar dependentes
POST   /api/v1/associates/:socioId/dependents           # Cadastrar dependente
PUT    /api/v1/associates/:socioId/dependents/:id       # Atualizar
DELETE /api/v1/associates/:socioId/dependents/:id       # Excluir
```

### Plans (Planos/Categorias)
```
GET    /api/v1/plans                    # Listar
POST   /api/v1/plans                    # Criar
GET    /api/v1/plans/:id                # Obter
PUT    /api/v1/plans/:id                # Atualizar
DELETE /api/v1/plans/:id                # Excluir
```

## Códigos de Erro

| Código | HTTP | Descrição |
|--------|------|-----------|
| VALIDATION_ERROR | 400 | Dados de entrada inválidos |
| DUPLICATE_ENTRY | 409 | Violação de unique constraint |
| NOT_FOUND | 404 | Registro não encontrado |
| UNAUTHORIZED | 401 | Token inválido/expirado |
| FORBIDDEN | 403 | Sem permissão |
| INTERNAL_ERROR | 500 | Erro interno |