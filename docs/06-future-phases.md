# ARFPME - Plano de Próximas Fases (Pós-MVP)

## Visão Geral da Evolução

```
FASE 1 (MVP)          FASE 2              FASE 3              FASE 4
┌─────────────┐      ┌─────────────┐      ┌─────────────┐      ┌─────────────┐
│  Sócios     │ ───► │  Clube      │ ───► │  Cantina/   │ ───► │  Eventos &  │
│  Dependents │      │  Reservas   │      │  PDV        │      │  Locação    │
│  Mensalidade│      │  Piscina    │      │  Estoque    │      │  Contratos  │
│  Cobrança   │      │  Campo      │      │  Vendas     │      │  Checklists │
│  Relatórios │      │  Salão      │      │  Comandas   │      │  Calendário │
└─────────────┘      └─────────────┘      └─────────────┘      └─────────────┘
```

---

## FASE 2: Clube e Reservas (Q2 2025)

### Módulos Novos

#### 1. Reservas de Espaços (`ReservationModule`)
- **Entidades**: `Espaco`, `Reserva`, `RegraReserva`, `Bloqueio`
- **Espaços**: Piscina, Campo de Futebol, Salão de Festas, Churrasqueira
- **Funcionalidades**:
  - Calendário visual (disponibilidade em tempo real)
  - Regras por tipo de sócio (titular, dependente, não-sócio)
  - Limite de horário, antecedência, duração máxima
  - Conflitos automáticos
  - Aprovação automática ou manual (secretaria)
  - Check-in/Check-out (QR Code na entrada)
  - Histórico de uso por sócio

#### 2. Piscina (`PoolModule`)
- **Controle de Acesso**: Catraca/QR Code, limite de capacidade
- **Horários**: Livre, Aulas (natação, hidroginástica), Manutenção
- **Convites**: Sócio pode convidar não-sócios (limite configurável)
- **Vestiários**: Controle de armários (aluguel mensal/diário)

#### 3. Campo de Futebol (`FieldModule`)
- **Tipos**: Society, Grama Sintética, Futsal
- **Agendamento**: Recorrente (peladas semanais) ou avulso
- **Equipamentos**: Golas, bolas, redes (empréstimo/controle)
- **Iluminação**: Controle automático por horário

#### 4. Salão de Festas (`HallModule`)
- **Capacidades**: Múltiplos salões com capacidades diferentes
- **Pacotes**: Básico, Completo (mesas, cadeiras, som, cozinha)
- **Fornecedores**: Lista de buffets/decoração credenciados
- **Vistoria**: Checklist pré e pós-evento (fotos, assinaturas)

### Modelo de Dados Adicional

```prisma
model Espaco {
  id              String   @id @default(uuid())
  nome            String   @unique
  tipo            EspacoTipo  // PISCINA, CAMPO, SALAO, CHURRASQUEIRA, VESTIARIO
  capacidade      Int
  descricao       String?
  ativo           Boolean  @default(true)
  regras          RegraReserva[]
  reservas        Reserva[]
  fotos           EspacoFoto[]
}

model RegraReserva {
  id                String   @id @default(uuid())
  espacoId          String
  categoriaPlanoId  String?  // Null = todas
  antecedenciaMin   Int      // Horas mínimas
  antecedenciaMax   Int      // Dias máximos
  duracaoMin        Int      // Minutos
  duracaoMax        Int      // Minutos
  limitePorPeriodo  Int      // Ex: 2 por semana
  permiteNaoSocio   Boolean  @default(false)
  valorNaoSocio     Decimal  @db.Decimal(10,2)
  requerAprovacao   Boolean  @default(false)
  diasSemana        Int[]    // 0-6 (dom-sab)
  horaInicio        String   // HH:MM
  horaFim           String   // HH:MM
}

model Reserva {
  id            String   @id @default(uuid())
  espacoId      String
  socioId       String
  dependenteId  String?  // Se dependente faz a reserva
  dataInicio    DateTime
  dataFim       DateTime
  status        ReservaStatus  // PENDENTE, CONFIRMADA, CANCELADA, CONCLUIDA, NO_SHOW
  valor         Decimal  @db.Decimal(10,2)
  observacoes   String?
  checkInEm     DateTime?
  checkOutEm    DateTime?
  criadoPorId   String
  recorrenciaId String?    // Para reservas recorrentes
}

model RecorrenciaReserva {
  id           String   @id @default(uuid())
  reservaId    String   @unique
  frequencia   RecorrenciaFreq  // SEMANAL, QUINZENAL, MENSAL
  diaSemana    Int?     // 0-6
  diaMes       Int?     // 1-31
  dataFim      DateTime
  ativa        Boolean  @default(true)
}

enum EspacoTipo {
  PISCINA
  CAMPO
  SALAO
  CHURRASQUEIRA
  VESTIARIO
  OUTRO
}

enum ReservaStatus {
  PENDENTE
  CONFIRMADA
  CANCELADA
  CONCLUIDA
  NO_SHOW
}
```

### API Endpoints Fase 2
```
GET    /api/v1/spaces                    # Listar espaços
GET    /api/v1/spaces/:id/calendar       # Calendário disponibilidade
POST   /api/v1/reservations              # Criar reserva
GET    /api/v1/reservations              # Listar (filtros: espaço, sócio, data, status)
GET    /api/v1/reservations/:id          # Detalhe
PUT    /api/v1/reservations/:id          # Atualizar
POST   /api/v1/reservations/:id/confirm  # Confirmar (secretaria)
POST   /api/v1/reservations/:id/cancel   # Cancelar
POST   /api/v1/reservations/:id/checkin  # Check-in (QR Code)
POST   /api/v1/reservations/:id/checkout # Check-out
GET    /api/v1/reservations/my           # Minhas reservas
POST   /api/v1/reservations/recurring    # Criar recorrência
```

### Frontend Fase 2
- **Calendário Interativo** (FullCalendar/React Big Calendar)
- **Mapa do Clube** (SVG interativo)
- **App Mobile** (React Native) para check-in QR Code
- **Notificações Push** (lembrete de reserva, confirmação)

---

## FASE 3: Cantina/PDV e Estoque (Q3 2025)

### Módulos Novos

#### 1. Produtos e Estoque (`ProductModule`, `StockModule`)
- **Entidades**: `Produto`, `CategoriaProduto`, `Estoque`, `MovimentoEstoque`, `Fornecedor`
- **Funcionalidades**:
  - Cadastro de produtos (bebidas, alimentos, souvenirs)
  - Controle de estoque mínimo/máximo
  - Alertas de reposição automáticos
  - Inventário periódico
  - Validade (Perecíveis)
  - Composição (combos, porções)
  - Fornecedores e pedidos de compra

#### 2. PDV (Ponto de Venda) (`PosModule`)
- **Interface**: Touch-friendly para tablet/celular
- **Funcionalidades**:
  - Venda rápida (scan código de barras / busca por nome)
  - Comanda eletrônica (mesa/área)
  - Pagamento: Dinheiro, Cartão, PIX, **Conta do Sócio** (débito em mensalidade)
  - Impressão de comanda/cozinha (cozinha/bar)
  - Fechamento de caixa (sangria, conferência)
  - Relatórios: Vendas por produto, hora, operador, forma pagamento

#### 3. Comandas (`ComandaModule`)
- **Tipos**: Individual, Mesa, Área (piscina, campo)
- **Abertura**: QR Code na mesa, app do sócio, PDV
- **Controle**: Itens, valor parcial, gorjeta, divisão
- **Fechamento**: Pagamento integrado, nota fiscal (NFC-e)

#### 4. Integração com Sócio
- **Conta Corrente**: Limite de crédito configurável por categoria
- **Débito Automático**: Lança na próxima mensalidade
- **Bloqueio**: Sócio inadimplente não compra a prazo
- **Dependentes**: Permissão de compra por dependente (configurável)

### Modelo de Dados Adicional

```prisma
model Produto {
  id              String   @id @default(uuid())
  codigo          String   @unique  // Código de barras/SKU
  nome            String
  descricao       String?
  categoriaId     String
  precoVenda      Decimal  @db.Decimal(10,2)
  precoCusto      Decimal  @db.Decimal(10,2)
  unidade         String   // UN, KG, L, CX
  estoqueMinimo   Int      @default(0)
  estoqueMaximo   Int?
  perecivel       Boolean  @default(false)
  diasValidade    Int?     // Para perecíveis
  permiteCredito  Boolean  @default(true)  // Venda na conta do sócio
  ativo           Boolean  @default(true)
  fotoUrl         String?
  composicao      ProdutoComposicao[]  // Para combos
}

model Estoque {
  id            String   @id @default(uuid())
  produtoId     String   @unique
  quantidade    Int      @default(0)
  reservado     Int      @default(0)  // Em comandas abertas
  atualizadoEm  DateTime @updatedAt
}

model MovimentoEstoque {
  id            String   @id @default(uuid())
  produtoId     String
  tipo          MovimentoTipo  // ENTRADA, SAIDA, AJUSTE, PERDA, TRANSFERENCIA
  quantidade    Int
  motivo        String?
  documentoId   String?    // NF entrada, comanda saída, inventário
  usuarioId     String
  criadoEm      DateTime   @default(now())
}

model Comanda {
  id            String   @id @default(uuid())
  numero        String   @unique
  socioId       String?
  dependenteId  String?
  mesaArea      String?  // Ex: "Mesa 5", "Piscina - Cadeira 10"
  status        ComandaStatus  // ABERTA, FECHADA, CANCELADA
  valorTotal    Decimal  @db.Decimal(10,2)
  valorPago     Decimal  @db.Decimal(10,2)
  formaPagamento FormaPagamentoCodigo?
  observacoes   String?
  abertaEm      DateTime @default(now())
  fechadaEm     DateTime?
  itens         ComandaItem[]
}

model ComandaItem {
  id          String   @id @default(uuid())
  comandaId   String
  produtoId   String
  quantidade  Int
  precoUnit   Decimal  @db.Decimal(10,2)
  precoTotal  Decimal  @db.Decimal(10,2)
  observacao  String?  // "Sem gelo", "Bem passado"
  status      ItemStatus  // PENDENTE, PREPARANDO, PRONTO, ENTREGUE, CANCELADO
}

enum MovimentoTipo {
  ENTRADA
  SAIDA
  AJUSTE
  PERDA
  TRANSFERENCIA
}

enum ComandaStatus {
  ABERTA
  FECHADA
  CANCELADA
}

enum ItemStatus {
  PENDENTE
  PREPARANDO
  PRONTO
  ENTREGUE
  CANCELADO
}
```

### API Endpoints Fase 3
```
# Produtos
GET    /api/v1/products                  # Listar
POST   /api/v1/products                  # Criar
GET    /api/v1/products/:id              # Detalhe
PUT    /api/v1/products/:id              # Atualizar
GET    /api/v1/products/:id/stock        # Estoque atual
POST   /api/v1/products/:id/stock/adjust # Ajuste manual

# PDV
GET    /api/v1/pos/menu                  # Cardápio por categoria
POST   /api/v1/pos/sale                  # Nova venda
GET    /api/v1/pos/sales                 # Histórico vendas
POST   /api/v1/pos/cash-register/open    # Abrir caixa
POST   /api/v1/pos/cash-register/close   # Fechar caixa

# Comandas
POST   /api/v1/comandas                  # Abrir comanda
GET    /api/v1/comandas/:id              # Detalhe comanda
POST   /api/v1/comandas/:id/items        # Adicionar item
PUT    /api/v1/comandas/:id/items/:itemId # Atualizar item
DELETE /api/v1/comandas/:id/items/:itemId # Cancelar item
POST   /api/v1/comandas/:id/close        # Fechar comanda
POST   /api/v1/comandas/:id/print        # Imprimir (cozinha/cliente)

# Estoque
GET    /api/v1/stock/alerts              # Alertas de estoque baixo
POST   /api/v1/stock/inventory           # Iniciar inventário
POST   /api/v1/stock/movements           # Movimentar estoque
```

### Frontend Fase 3
- **PDV Touch** (interface otimizada para tablet 10")
- **KDS** (Kitchen Display System) - tela de cozinha/bar
- **App Garçom** (mobile para comanda na mesa)
- **Dashboard Vendas** (tempo real)
- **Controle de Validade** (alertas visuais)

---

## FASE 4: Eventos, Locação e Contratos (Q4 2025)

### Módulos Novos

#### 1. Eventos e Locação (`EventModule`, `RentalModule`)
- **Tipos**: Festa particular, Corporativo, Casamento, Aniversário, Formatura
- **Contratos**: Geração automática com dados do sócio/cliente
- **Checklists**: Vistoria pré-evento, durante, pós-evento
- **Fornecedores**: Cadastro, avaliação, contratos exclusivos
- **Cronograma**: Timeline do evento (montagem, evento, desmontagem)

#### 2. Gestão de Contratos (`ContractModule`)
- **Templates**: Editor visual de contratos (variáveis dinâmicas)
- **Assinatura Digital**: Integração com ICP-Brasil (Clicksign, DocuSign)
- **Parcelamento**: Geração de cobranças parceladas
- **Aditivos**: Termos aditivos, reajustes, cancelamentos
- **Vencimentos**: Alertas automáticos

#### 3. Módulo Financeiro Avançado (`AdvancedFinanceModule`)
- **Contas a Pagar**: Fornecedores, aluguel, manutenção
- **Fluxo de Caixa**: Projeção 12 meses
- **DRE**: Demonstrativo de Resultado do Exercício
- **Centros de Custo**: Por departamento/espaço
- **Conciliação Bancária**: Importação OFX/OFX

### Modelo de Dados Adicional

```prisma
model Evento {
  id              String   @id @default(uuid())
  nome            String
  tipo            EventoTipo
  dataInicio      DateTime
  dataFim         DateTime
  espacoId        String
  socioId         String?     // Se sócio aluga
  clienteId       String?     // Cliente externo
  status          EventoStatus  // ORCAMENTO, CONFIRMADO, EM_ANDAMENTO, CONCLUIDO, CANCELADO
  valorTotal      Decimal  @db.Decimal(10,2)
  valorPago       Decimal  @db.Decimal(10,2)
  contratoId      String?     @unique
  checklistId     String?
  observacoes     String?
  itens           EventoItem[]
  pagamentos      EventoPagamento[]
}

model Contrato {
  id              String   @id @default(uuid())
  numero          String   @unique
  templateId      String
  eventoId        String?  @unique
  clienteNome     String
  clienteCpfCnpj  String
  clienteEmail    String
  valorTotal      Decimal  @db.Decimal(10,2)
  parcelas        Int
  dataAssinatura  DateTime?
  status          ContratoStatus  // MINUTA, ENVIADO, ASSINADO, VENCIDO, CANCELADO
  arquivoUrl      String?   // PDF assinado
  assinaturas     ContratoAssinatura[]
}

model ChecklistEvento {
  id          String   @id @default(uuid())
  eventoId    String   @unique
  tipo        ChecklistTipo  // PRE, DURANTE, POS
  itens       ChecklistItem[]
  responsavel String?
  concluidoEm DateTime?
  observacoes String?
}

enum EventoTipo {
  FESTA_PARTICULAR
  CORPORATIVO
  CASAMENTO
  ANIVERSARIO
  FORMATURA
  OUTRO
}

enum EventoStatus {
  ORCAMENTO
  CONFIRMADO
  EM_ANDAMENTO
  CONCLUIDO
  CANCELADO
}

enum ContratoStatus {
  MINUTA
  ENVIADO
  ASSINADO
  VENCIDO
  CANCELADO
}

enum ChecklistTipo {
  PRE
  DURANTE
  POS
}
```

---

## FASE 5: App Mobile e Portal do Sócio (2026)

### App Mobile (React Native / Expo)
- **Autenticação**: Biometria, FaceID, PIN
- **Funcionalidades**:
  - 2ª via de boleto/PIX
  - Histórico de pagamentos
  - Reservas de espaços (calendário)
  - Abertura de comanda (QR Code na mesa)
  - Consulta de dependentes (validade, documentos)
  - Notificações push (vencimento, reservas, comunicados)
  - Carteirinha digital (QR Code para acesso ao clube)
  - Chat com secretaria/financeiro
  - Galeria de fotos do clube
  - Enquete/votação (assembleias)

### Portal Web do Sócio (React)
- Dashboard pessoal
- Autoatendimento completo
- Assinatura digital de termos
- Atualização cadastral (LGPD)
- Histórico completo

---

## FASE 6: Business Intelligence e IA (2026+)

### Analytics Avançado
- **Churn Prediction**: ML para prever cancelamentos
- **Cobrança Inteligente**: Melhor canal/horário por perfil
- **Precificação Dinâmica**: Eventos, alta temporada
- **Segmentação RFM**: Recência, Frequência, Valor
- **Dashboard Executivo**: KPIs estratégicos

### Integrações Externas
- **Contabilidade**: Exportação automática (SPED, ECF)
- **Banco**: API Pix, Boleto, Conciliação
- **Governo**: eSocial (funcionários), NF-e/NFC-e
- **Marketing**: WhatsApp Business API, Email Marketing (RD Station, Mailchimp)
- **Telefonia**: PABX IP, WhatsApp Business

---

## Arquitetura para Expansão

### Princípios Já Implementados no MVP
1. **Modularidade**: Cada fase = novo módulo NestJS independente
2. **Event-Driven**: Novos módulos comunicam via eventos (RabbitMQ/Kafka futuro)
3. **Multi-tenancy Ready**: `associationId` em todas as entidades (para federações)
4. **API Versioning**: `/api/v2/` para breaking changes
5. **Feature Flags**: Lançamento gradual por módulo

### Novos Serviços (Microsserviços Futuros)
```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Gateway   │────►│   Auth      │     │  Notification│
│   (Kong/    │     │  Service    │     │  Service    │
│   Traefik)  │     │             │     │  (Email,    │
└─────────────┘     └─────────────┘     │  WhatsApp,  │
       │                │               │  Push)      │
       ▼                ▼               └─────────────┘
┌─────────────┐  ┌─────────────┐  ┌─────────────┐
│  Associate  │  │  Billing    │  │  Club       │
│  Service    │  │  Service    │  │  Service    │
│  (Sócios,   │  │  (Cobrança, │  │  (Reservas, │
│  Depend.)   │  │  Pagamento) │  │  PDV, Event)│
└─────────────┘  └─────────────┘  └─────────────┘
       │                │               │
       └────────────────┼───────────────┘
                        ▼
              ┌─────────────────┐
              │  Event Bus      │
              │  (Kafka/        │
              │  RabbitMQ)      │
              └─────────────────┘
```

---

## Roadmap Resumido

| Fase | Período | Foco Principal | Entregas-Chave |
|------|---------|----------------|----------------|
| **1 - MVP** | Q1 2025 | Gestão de Sócios | Sócios, Dependentes, Mensalidades, Cobrança, Relatórios |
| **2 - Clube** | Q2 2025 | Reservas | Piscina, Campo, Salão, Calendário, Check-in QR |
| **3 - Cantina** | Q3 2025 | PDV/Estoque | Produtos, Comandas, Vendas, Conta Sócio |
| **4 - Eventos** | Q4 2025 | Locação | Contratos, Checklists, Fornecedores, Financeiro |
| **5 - Mobile** | 2026 | App Sócio | React Native, Portal Web, Carteirinha Digital |
| **6 - BI/IA** | 2026+ | Inteligência | Churn, Precificação, Integrações, Analytics |

---

## Estimativa de Esforço (Pontos de História)

| Módulo | Backend | Frontend | Mobile | DevOps | Total |
|--------|---------|----------|--------|--------|-------|
| Reservas/Clube | 80 | 60 | 40 | 20 | 200 |
| PDV/Cantina | 100 | 80 | 60 | 20 | 260 |
| Eventos/Locação | 90 | 70 | 30 | 20 | 210 |
| App Mobile | 40 | 20 | 150 | 30 | 240 |
| BI/Analytics | 60 | 50 | 20 | 20 | 150 |
| **Total Fases 2-6** | **370** | **280** | **300** | **110** | **1060** |

---

## Considerações Técnicas para Fases Futuras

### Pagamentos Recorrentes (Eventos)
- Integração com gateway para **assinaturas** (Asaas/Efí suportam)
- Retentativa automática (retry logic)
- Dunning management (régua de cobrança específica)

### LGPD Avançado
- **Data Mapping** automático
- **DPIA** (Data Protection Impact Assessment) para novos módulos
- **Consentimento Granular** por finalidade
- **Right to be Forgotten** automatizado

### Performance
- **Read Models** (CQRS) para relatórios complexos
- **Materialized Views** no PostgreSQL
- **Elasticsearch** para busca full-text (sócios, produtos, contratos)
- **Redis Cluster** para cache distribuído

### Observabilidade
- **Distributed Tracing** (Jaeger/Zipkin)
- **Centralized Logging** (ELK/Loki)
- **SLO/SLI** definidos por serviço
- **Chaos Engineering** (Litmus/Gremlin)