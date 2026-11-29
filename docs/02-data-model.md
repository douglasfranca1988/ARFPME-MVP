# ARFPME - Modelo de Dados (Fase 1)

## Diagrama Entidade-Relacionamento (Mermaid)

```mermaid
erDiagram
    %% ===================== USUÁRIOS E SEGURANÇA =====================
    usuario ||--o{ usuario_perfil : possui
    perfil ||--o{ usuario_perfil : atribuido
    perfil ||--o{ perfil_permissao : tem
    permissao ||--o{ perfil_permissao : concedida
    usuario ||--o{ log_auditoria : executa
    usuario }|--o{ sessao : possui
    usuario ||--o{ recuperacao_senha : solicita
    usuario }|--|| totp_secret : tem

    %% ===================== SÓCIOS =====================
    socio ||--o{ dependente : tem
    socio ||--o{ autorizacao_desconto_folha : possui
    socio ||--o{ cobranca : gera
    socio ||--o{ historico_status_socio : historico
    socio ||--o{ historico_desconto_folha : historico
    socio }|--|| endereco : tem
    socio }|--|| vinculo_pm : tem
    socio }|--|| categoria_plano : pertence
    socio }|--|| usuario : criado_por
    socio }|--|| usuario : atualizado_por

    %% ===================== DEPENDENTES =====================
    dependente }|--|| socio : titular
    dependente }|--|| parentesco_tipo : tipo
    dependente ||--o{ historico_status_dependente : historico

    %% ===================== PLANOS E COBRANÇAS =====================
    categoria_plano ||--o{ socio : categoriza
    categoria_plano ||--o{ regra_dependente : define
    categoria_plano }|--|| categoria_plano : pai (herança)
    cobranca }|--|| socio : titular
    cobranca }|--|| categoria_plano : plano_vigente
    cobranca }|--|| competencia : competencia
    cobranca ||--o{ pagamento : pagamentos
    cobranca ||--o{ tentativa_envio_cobranca : tentativas

    %% ===================== PAGAMENTOS =====================
    pagamento }|--|| cobranca : referencia
    pagamento }|--|| forma_pagamento : forma
    pagamento }|--|| usuario : registrado_por
    pagamento }|--|| gateway_pagamento : gateway
    pagamento ||--o{ pagamento_rateio : rateios

    %% ===================== GATEWAY E WEBHOOKS =====================
    gateway_pagamento ||--o{ webhook_evento : recebe
    webhook_evento }|--|| pagamento : processa
    webhook_evento ||--o{ webhook_reprocessamento : reprocessa

    %% ===================== CONFIGURAÇÕES =====================
    configuracao }|--|| usuario : alterado_por
    configuracao_plano }|--|| categoria_plano : plano
    regra_juros_multa }|--|| categoria_plano : plano

    %% ===================== RELATÓRIOS =====================
    relatorio_gerado }|--|| usuario : solicitado_por

    %% ===================== LGPD =====================
    consentimento_lgpd }|--|| socio : titular
    solicitacao_lgpd }|--|| socio : titular
    solicitacao_lgpd }|--|| usuario : processado_por

    %% ===================== ENTIDADES =====================

    usuario {
        uuid id PK
        string email UK
        string senha_hash
        string nome
        string telefone
        boolean ativo
        boolean dois_fatores_ativo
        datetime ultimo_login
        datetime criado_em
        datetime atualizado_em
        uuid criado_por_id FK
    }

    perfil {
        uuid id PK
        string nome UK
        string descricao
        boolean sistema
    }

    permissao {
        uuid id PK
        string codigo UK
        string descricao
        string recurso
        string acao
    }

    usuario_perfil {
        uuid usuario_id FK
        uuid perfil_id FK
        datetime atribuido_em
        uuid atribuido_por_id FK
    }

    perfil_permissao {
        uuid perfil_id FK
        uuid permissao_id FK
    }

    totp_secret {
        uuid usuario_id PK,FK
        string secret_encrypted
        datetime criado_em
    }

    sessao {
        uuid id PK
        uuid usuario_id FK
        string token_hash
        string ip
        string user_agent
        datetime expira_em
        datetime criado_em
        boolean revogada
    }

    recuperacao_senha {
        uuid id PK
        uuid usuario_id FK
        string token_hash
        datetime expira_em
        boolean usado
        datetime usado_em
    }

    log_auditoria {
        uuid id PK
        uuid usuario_id FK
        string entidade
        uuid entidade_id
        string acao
        json dados_anteriores
        json dados_novos
        string ip
        string user_agent
        datetime criado_em
    }

    %% ===================== SÓCIOS =====================

    socio {
        uuid id PK
        string numero_matricula UK
        string nome_completo
        string cpf UK
        string rg
        date data_nascimento
        string sexo
        string estado_civil
        string foto_url
        string telefone
        string whatsapp
        string email
        date data_admissao
        string categoria UK
        string status
        text observacoes
        boolean ativo
        boolean lgpd_consentimento
        datetime lgpd_consentimento_em
        uuid endereco_id FK
        uuid vinculo_pm_id FK
        uuid categoria_plano_id FK
        uuid criado_por_id FK
        uuid atualizado_por_id FK
        datetime criado_em
        datetime atualizado_em
        datetime deletado_em
    }

    endereco {
        uuid id PK
        string cep
        string rua
        string numero
        string complemento
        string bairro
        string cidade
        string uf
        datetime criado_em
        datetime atualizado_em
    }

    vinculo_pm {
        uuid id PK
        string posto_graduacao
        string matricula_funcional
        string lotacao_unidade
        string parentesco_policial
        datetime criado_em
        datetime atualizado_em
    }

    categoria_plano {
        uuid id PK
        string nome UK
        string descricao
        decimal valor_mensal
        integer dia_vencimento
        boolean permite_desconto_folha
        boolean ativo
        uuid categoria_pai_id FK
        datetime criado_em
        datetime atualizado_em
    }

    regra_dependente {
        uuid id PK
        uuid categoria_plano_id FK
        string parentesco_tipo
        integer idade_limite
        decimal valor_adicional
        decimal percentual_desconto
        boolean obrigatorio
        datetime criado_em
        datetime atualizado_em
    }

    historico_status_socio {
        uuid id PK
        uuid socio_id FK
        string status_anterior
        string status_novo
        string motivo
        uuid alterado_por_id FK
        datetime criado_em
    }

    autorizacao_desconto_folha {
        uuid id PK
        uuid socio_id FK UK
        boolean ativo
        string matricula_desconto
        date data_autorizacao
        string termo_arquivo_url
        string termo_arquivo_nome
        uuid criado_por_id FK
        uuid atualizado_por_id FK
        datetime criado_em
        datetime atualizado_em
    }

    historico_desconto_folha {
        uuid id PK
        uuid socio_id FK
        boolean autorizacao_anterior
        boolean autorizacao_nova
        string motivo
        uuid alterado_por_id FK
        datetime criado_em
    }

    %% ===================== DEPENDENTES =====================

    dependente {
        uuid id PK
        uuid socio_id FK
        string nome_completo
        string cpf
        date data_nascimento
        string parentesco_tipo
        string foto_url
        string status
        boolean ativo
        uuid criado_por_id FK
        uuid atualizado_por_id FK
        datetime criado_em
        datetime atualizado_em
        datetime deletado_em
    }

    parentesco_tipo {
        uuid id PK
        string codigo UK
        string descricao
        integer idade_limite_padrao
        boolean permite_maior_idade
        integer ordem
    }

    historico_status_dependente {
        uuid id PK
        uuid dependente_id FK
        string status_anterior
        string status_novo
        string motivo
        uuid alterado_por_id FK
        datetime criado_em
    }

    %% ===================== COMPETÊNCIA =====================

    competencia {
        uuid id PK
        integer ano
        integer mes
        date data_vencimento
        date data_geracao
        string status
        uuid gerado_por_id FK
        datetime criado_em
        datetime atualizado_em
    }

    %% ===================== COBRANÇAS =====================

    cobranca {
        uuid id PK
        uuid socio_id FK
        uuid competencia_id FK
        uuid categoria_plano_id FK
        decimal valor_original
        decimal valor_desconto_dependentes
        decimal valor_acrescimo_dependentes
        decimal valor_juros
        decimal valor_multa
        decimal valor_total
        date data_vencimento
        string status
        string forma_cobranca
        string nosso_numero
        string codigo_barras
        string pix_qrcode
        string pix_copia_cola
        string pix_txid
        uuid gateway_pagamento_id FK
        string gateway_cobranca_id
        datetime enviado_em
        datetime pago_em
        datetime cancelado_em
        string cancelado_motivo
        uuid criado_por_id FK
        uuid atualizado_por_id FK
        datetime criado_em
        datetime atualizado_em
    }

    tentativa_envio_cobranca {
        uuid id PK
        uuid cobranca_id FK
        string canal
        string destinatario
        string status
        string erro
        uuid template_id FK
        datetime tentado_em
        datetime entregue_em
    }

    template_cobranca {
        uuid id PK
        string nome UK
        string canal
        string assunto
        text corpo
        json variaveis
        boolean ativo
        boolean padrao
        datetime criado_em
        datetime atualizado_em
    }

    %% ===================== PAGAMENTOS =====================

    forma_pagamento {
        uuid id PK
        string codigo UK
        string descricao
        boolean ativo
        boolean requer_gateway
    }

    gateway_pagamento {
        uuid id PK
        string nome UK
        string provedor
        json configuracao_criptografada
        boolean ativo
        boolean homologacao
        datetime criado_em
        datetime atualizado_em
    }

    pagamento {
        uuid id PK
        uuid cobranca_id FK
        uuid forma_pagamento_id FK
        uuid gateway_pagamento_id FK
        decimal valor
        decimal valor_juros
        decimal valor_multa
        decimal valor_desconto
        decimal valor_liquido
        date data_pagamento
        datetime data_confirmacao
        string status
        string identificador_externo
        string comprovante_url
        string observacoes
        uuid registrado_por_id FK
        uuid confirmado_por_id FK
        datetime criado_em
        datetime atualizado_em
    }

    pagamento_rateio {
        uuid id PK
        uuid pagamento_id FK
        uuid cobranca_id FK
        decimal valor
    }

    %% ===================== WEBHOOKS =====================

    webhook_evento {
        uuid id PK
        uuid gateway_pagamento_id FK
        string evento_tipo
        string evento_id_externo
        json payload
        string assinatura
        string status_processamento
        string erro_processamento
        uuid pagamento_id FK
        datetime recebido_em
        datetime processado_em
        integer tentativas
    }

    webhook_reprocessamento {
        uuid id PK
        uuid webhook_evento_id FK
        string erro
        uuid reprocessado_por_id FK
        datetime criado_em
    }

    %% ===================== CONFIGURAÇÕES =====================

    configuracao {
        uuid id PK
        string chave UK
        json valor
        string descricao
        string tipo
        boolean sensivel
        uuid alterado_por_id FK
        datetime criado_em
        datetime atualizado_em
    }

    configuracao_plano {
        uuid id PK
        uuid categoria_plano_id FK
        integer dia_vencimento
        integer dias_para_inadimplencia
        decimal percentual_multa
        decimal percentual_juros_mensal
        decimal percentual_juros_diario
        boolean envia_lembrete_antecipado
        integer dias_lembrete_antecipado
        boolean envia_lembrete_vencimento
        boolean envia_lembrete_atraso
        integer dias_primeiro_lembrete_atraso
        integer dias_segundo_lembrete_atraso
        datetime criado_em
        datetime atualizado_em
    }

    regra_juros_multa {
        uuid id PK
        uuid categoria_plano_id FK
        integer dias_atraso_min
        integer dias_atraso_max
        decimal percentual_multa
        decimal percentual_juros_mensal
        datetime criado_em
        datetime atualizado_em
    }

    %% ===================== RELATÓRIOS =====================

    relatorio_gerado {
        uuid id PK
        string tipo
        json filtros
        string formato
        string arquivo_url
        string status
        uuid solicitado_por_id FK
        datetime solicitado_em
        datetime concluido_em
        string erro
    }

    %% ===================== LGPD =====================

    consentimento_lgpd {
        uuid id PK
        uuid socio_id FK
        string finalidade
        boolean concedido
        string versao_politica
        string ip
        string user_agent
        datetime concedido_em
        datetime revogado_em
    }

    solicitacao_lgpd {
        uuid id PK
        uuid socio_id FK
        string tipo
        string status
        text justificativa
        json dados_incluidos
        string arquivo_url
        uuid processado_por_id FK
        datetime solicitado_em
        datetime processado_em
        datetime concluido_em
    }

    %% ===================== ÍNDICES SUGERIDOS =====================
    %% socio: idx_cpf (unique), idx_status, idx_categoria, idx_desconto_folha, idx_data_admissao
    %% dependente: idx_socio_id, idx_cpf, idx_status, idx_data_nascimento
    %% cobranca: idx_socio_competencia (unique), idx_status, idx_vencimento, idx_forma_cobranca
    %% pagamento: idx_cobranca_id, idx_data_pagamento, idx_status, idx_identificador_externo
    %% webhook_evento: idx_gateway_evento_id (unique), idx_status_processamento
    %% log_auditoria: idx_entidade_entidade_id, idx_usuario_id, idx_criado_em
    %% usuario: idx_email (unique), idx_ativo
```

## Dicionário de Dados - Tabelas Principais

### 1. socio (Sócios Titulares)

| Campo | Tipo | Obrig. | Descrição |
|-------|------|--------|-----------|
| id | UUID | Sim | PK |
| numero_matricula | VARCHAR(20) | Sim | UK - Número do título/matrícula |
| nome_completo | VARCHAR(200) | Sim | Nome completo |
| cpf | VARCHAR(14) | Sim | UK - CPF formatado (000.000.000-00) |
| rg | VARCHAR(20) | Não | RG |
| data_nascimento | DATE | Sim | |
| sexo | CHAR(1) | Sim | M/F/O |
| estado_civil | VARCHAR(20) | Sim | solteiro, casado, divorciado, viúvo, união_estavel |
| foto_url | VARCHAR(500) | Não | URL da foto no storage |
| telefone | VARCHAR(20) | Sim | Telefone principal |
| whatsapp | VARCHAR(20) | Não | WhatsApp (pode ser igual ao telefone) |
| email | VARCHAR(150) | Não | E-mail |
| data_admissao | DATE | Sim | Data de admissão na associação |
| categoria | VARCHAR(30) | Sim | titular, contribuinte, honorario |
| status | VARCHAR(20) | Sim | ativo, inadimplente, suspenso, cancelado |
| observacoes | TEXT | Não | Observações livres |
| ativo | BOOLEAN | Sim | Soft delete flag |
| lgpd_consentimento | BOOLEAN | Sim | Consentimento LGPD |
| lgpd_consentimento_em | TIMESTAMP | Não | Quando consentiu |
| endereco_id | UUID | Sim | FK → endereco |
| vinculo_pm_id | UUID | Não | FK → vinculo_pm (nullable) |
| categoria_plano_id | UUID | Sim | FK → categoria_plano |
| criado_por_id | UUID | Sim | FK → usuario |
| atualizado_por_id | UUID | Sim | FK → usuario |
| criado_em | TIMESTAMP | Sim | |
| atualizado_em | TIMESTAMP | Sim | |
| deletado_em | TIMESTAMP | Não | Soft delete timestamp |

### 2. endereco

| Campo | Tipo | Obrig. | Descrição |
|-------|------|--------|-----------|
| id | UUID | Sim | PK |
| cep | VARCHAR(9) | Sim | 00000-000 |
| rua | VARCHAR(150) | Sim | |
| numero | VARCHAR(20) | Sim | |
| complemento | VARCHAR(100) | Não | |
| bairro | VARCHAR(100) | Sim | |
| cidade | VARCHAR(100) | Sim | |
| uf | CHAR(2) | Sim | ES, RJ, etc. |
| criado_em | TIMESTAMP | Sim | |
| atualizado_em | TIMESTAMP | Sim | |

### 3. vinculo_pm (Vínculo com Polícia Militar)

| Campo | Tipo | Obrig. | Descrição |
|-------|------|--------|-----------|
| id | UUID | Sim | PK |
| posto_graduacao | VARCHAR(50) | Sim | Ex: Cabo, Sargento, Tenente, etc. |
| matricula_funcional | VARCHAR(30) | Sim | Matrícula na PM |
| lotacao_unidade | VARCHAR(100) | Sim | Unidade/lotação |
| parentesco_policial | VARCHAR(30) | Sim | titular, conjuge, filho, pai, mae, outro |
| criado_em | TIMESTAMP | Sim | |
| atualizado_em | TIMESTAMP | Sim | |

### 4. autorizacao_desconto_folha

| Campo | Tipo | Obrig. | Descrição |
|-------|------|--------|-----------|
| id | UUID | Sim | PK |
| socio_id | UUID | Sim | FK → socio (UK - 1:1) |
| ativo | BOOLEAN | Sim | Se está ativo atualmente |
| matricula_desconto | VARCHAR(30) | Sim* | Matrícula para desconto em folha (*obrigatório se ativo=true) |
| data_autorizacao | DATE | Sim* | Data da autorização (*obrigatório se ativo=true) |
| termo_arquivo_url | VARCHAR(500) | Sim* | URL do termo assinado (*obrigatório se ativo=true) |
| termo_arquivo_nome | VARCHAR(200) | Sim* | Nome original do arquivo |
| criado_por_id | UUID | Sim | FK → usuario |
| atualizado_por_id | UUID | Sim | FK → usuario |
| criado_em | TIMESTAMP | Sim | |
| atualizado_em | TIMESTAMP | Sim | |

### 5. dependente

| Campo | Tipo | Obrig. | Descrição |
|-------|------|--------|-----------|
| id | UUID | Sim | PK |
| socio_id | UUID | Sim | FK → socio |
| nome_completo | VARCHAR(200) | Sim | |
| cpf | VARCHAR(14) | Não | Opcional para menores |
| data_nascimento | DATE | Sim | |
| parentesco_tipo | VARCHAR(30) | Sim | conjuge, filho, enteado, pai, mae, outro |
| foto_url | VARCHAR(500) | Não | |
| status | VARCHAR(20) | Sim | ativo, inativo, removido_limite_idade |
| ativo | BOOLEAN | Sim | Soft delete |
| criado_por_id | UUID | Sim | FK → usuario |
| atualizado_por_id | UUID | Sim | FK → usuario |
| criado_em | TIMESTAMP | Sim | |
| atualizado_em | TIMESTAMP | Sim | |
| deletado_em | TIMESTAMP | Não | Soft delete |

### 6. categoria_plano (Planos/Categorias)

| Campo | Tipo | Obrig. | Descrição |
|-------|------|--------|-----------|
| id | UUID | Sim | PK |
| nome | VARCHAR(50) | Sim | UK - Ex: Titular, Contribuinte, Honorário |
| descricao | TEXT | Não | |
| valor_mensal | DECIMAL(10,2) | Sim | Valor base da mensalidade |
| dia_vencimento | INTEGER | Sim | Dia do vencimento (1-31) |
| permite_desconto_folha | BOOLEAN | Sim | Se permite autorização desconto folha |
| ativo | BOOLEAN | Sim | |
| categoria_pai_id | UUID | Não | FK → categoria_plano (herança) |
| criado_em | TIMESTAMP | Sim | |
| atualizado_em | TIMESTAMP | Sim | |

### 7. regra_dependente (Regras por plano)

| Campo | Tipo | Obrig. | Descrição |
|-------|------|--------|-----------|
| id | UUID | Sim | PK |
| categoria_plano_id | UUID | Sim | FK → categoria_plano |
| parentesco_tipo | VARCHAR(30) | Sim | conjuge, filho, enteado, pai, mae, outro |
| idade_limite | INTEGER | Não | Idade limite (null = sem limite) |
| valor_adicional | DECIMAL(10,2) | Sim | Valor adicional por dependente |
| percentual_desconto | DECIMAL(5,2) | Não | % desconto (se aplicável) |
| obrigatorio | BOOLEAN | Sim | Se dependente é obrigatório no plano |
| criado_em | TIMESTAMP | Sim | |
| atualizado_em | TIMESTAMP | Sim | |

### 8. competencia (Competência mensal)

| Campo | Tipo | Obrig. | Descrição |
|-------|------|--------|-----------|
| id | UUID | Sim | PK |
| ano | INTEGER | Sim | Ex: 2025 |
| mes | INTEGER | Sim | 1-12 |
| data_vencimento | DATE | Sim | Data de vencimento calculada |
| data_geracao | DATE | Não | Quando as cobranças foram geradas |
| status | VARCHAR(20) | Sim | aberta, gerada, fechada |
| gerado_por_id | UUID | Não | FK → usuario |
| criado_em | TIMESTAMP | Sim | |
| atualizado_em | TIMESTAMP | Sim | |

### 9. cobranca

| Campo | Tipo | Obrig. | Descrição |
|-------|------|--------|-----------|
| id | UUID | Sim | PK |
| socio_id | UUID | Sim | FK → socio |
| competencia_id | UUID | Sim | FK → competencia |
| categoria_plano_id | UUID | Sim | FK → categoria_plano (snapshot do plano) |
| valor_original | DECIMAL(10,2) | Sim | Valor base do plano |
| valor_desconto_dependentes | DECIMAL(10,2) | Sim | Desconto por dependentes (negativo) |
| valor_acrescimo_dependentes | DECIMAL(10,2) | Sim | Acréscimo por dependentes |
| valor_juros | DECIMAL(10,2) | Sim | Juros calculados |
| valor_multa | DECIMAL(10,2) | Sim | Multa calculada |
| valor_total | DECIMAL(10,2) | Sim | Total a pagar |
| data_vencimento | DATE | Sim | |
| status | VARCHAR(20) | Sim | pendente, vencida, paga, parcial, cancelada, desconto_folha |
| forma_cobranca | VARCHAR(20) | Sim | boleto, pix, folha, manual |
| nosso_numero | VARCHAR(50) | Não | Nosso número do boleto |
| codigo_barras | VARCHAR(100) | Não | Linha digitável |
| pix_qrcode | TEXT | Não | Base64 do QR Code PIX |
| pix_copia_cola | TEXT | Não | PIX copia e cola |
| pix_txid | VARCHAR(50) | Não | TXID do PIX |
| gateway_pagamento_id | UUID | Não | FK → gateway_pagamento |
| gateway_cobranca_id | VARCHAR(100) | Não | ID no gateway |
| enviado_em | TIMESTAMP | Não | Quando enviado ao sócio |
| pago_em | TIMESTAMP | Não | Quando quitado |
| cancelado_em | TIMESTAMP | Não | |
| cancelado_motivo | TEXT | Não | |
| criado_por_id | UUID | Sim | FK → usuario |
| atualizado_por_id | UUID | Sim | FK → usuario |
| criado_em | TIMESTAMP | Sim | |
| atualizado_em | TIMESTAMP | Sim | |

**Constraint Unique**: (socio_id, competencia_id) - Uma cobrança por sócio por competência

### 10. pagamento

| Campo | Tipo | Obrig. | Descrição |
|-------|------|--------|-----------|
| id | UUID | Sim | PK |
| cobranca_id | UUID | Sim | FK → cobranca |
| forma_pagamento_id | UUID | Sim | FK → forma_pagamento |
| gateway_pagamento_id | UUID | Não | FK → gateway_pagamento |
| valor | DECIMAL(10,2) | Sim | Valor nominal pago |
| valor_juros | DECIMAL(10,2) | Sim | Juros pagos |
| valor_multa | DECIMAL(10,2) | Sim | Multa paga |
| valor_desconto | DECIMAL(10,2) | Sim | Desconto concedido |
| valor_liquido | DECIMAL(10,2) | Sim | Valor líquido recebido |
| data_pagamento | DATE | Sim | Data do pagamento |
| data_confirmacao | TIMESTAMP | Não | Quando confirmado (webhook/manual) |
| status | VARCHAR(20) | Sim | confirmado, pendente, estornado, rejeitado |
| identificador_externo | VARCHAR(100) | Não | ID no gateway/banco |
| comprovante_url | VARCHAR(500) | Não | Comprovante upload |
| observacoes | TEXT | Não | |
| registrado_por_id | UUID | Sim | FK → usuario |
| confirmado_por_id | UUID | Não | FK → usuario |
| criado_em | TIMESTAMP | Sim | |
| atualizado_em | TIMESTAMP | Sim | |

### 11. gateway_pagamento (Abstração de provedores)

| Campo | Tipo | Obrig. | Descrição |
|-------|------|--------|-----------|
| id | UUID | Sim | PK |
| nome | VARCHAR(50) | Sim | UK - Ex: Asaas Produção, Efí Homologação, Mock |
| provedor | VARCHAR(30) | Sim | asaas, efi, sicoob, bb, mock |
| configuracao_criptografada | JSONB | Sim | Credenciais criptografadas (API key, client_id, etc) |
| ativo | BOOLEAN | Sim | |
| homologacao | BOOLEAN | Sim | Se é ambiente de testes |
| criado_em | TIMESTAMP | Sim | |
| atualizado_em | TIMESTAMP | Sim | |

### 12. webhook_evento

| Campo | Tipo | Obrig. | Descrição |
|-------|------|--------|-----------|
| id | UUID | Sim | PK |
| gateway_pagamento_id | UUID | Sim | FK → gateway_pagamento |
| evento_tipo | VARCHAR(50) | Sim | payment.confirmed, payment.refunded, etc |
| evento_id_externo | VARCHAR(100) | Sim | ID do evento no gateway |
| payload | JSONB | Sim | Payload completo recebido |
| assinatura | VARCHAR(500) | Não | Assinatura para validação |
| status_processamento | VARCHAR(20) | Sim | pendente, processado, erro, duplicado |
| erro_processamento | TEXT | Não | |
| pagamento_id | UUID | Não | FK → pagamento (quando criado) |
| recebido_em | TIMESTAMP | Sim | |
| processado_em | TIMESTAMP | Não | |
| tentativas | INTEGER | Sim | Tentativas de processamento |

**Constraint Unique**: (gateway_pagamento_id, evento_id_externo) - Idempotência

### 13. configuracao (Configurações do sistema)

| Chave | Tipo | Descrição | Exemplo |
|-------|------|-----------|---------|
| sistema.nome | string | Nome do sistema | "ARFPME - Gestão de Associados" |
| sistema.cnpj | string | CNPJ da associação | "02.184.559/0001-44" |
| sistema.fundacao | date | Data de fundação | "1997-08-14" |
| cobranca.dias_para_inadimplencia | int | Dias de atraso para ficar inadimplente | 30 |
| cobranca.percentual_multa_padrao | decimal | % multa padrão | 2.00 |
| cobranca.percentual_juros_mensal_padrao | decimal | % juros ao mês padrão | 1.00 |
| cobranca.percentual_juros_diario_padrao | decimal | % juros ao dia padrão | 0.033 |
| cobranca.dias_lembrete_antecipado | int[] | Dias antes do vencimento | [3] |
| cobranca.dias_lembrete_atraso | int[] | Dias após vencimento | [5, 15] |
| dependente.idade_limite_filho | int | Idade limite para filho | 21 |
| dependente.idade_limite_enteado | int | Idade limite para enteado | 21 |
| dependente.alerta_antecedencia_dias | int | Dias antes do limite para alertar | 90 |
| arquivo.tamanho_maximo_mb | int | Tamanho máximo upload | 10 |
| arquivo.tipos_permitidos | string[] | MIME types permitidos | ["application/pdf", "image/jpeg", "image/png"] |
| email.smtp_host | string | Host SMTP | "smtp.gmail.com" |
| email.smtp_port | int | Porta SMTP | 587 |
| email.smtp_user | string | Usuário SMTP | - |
| email.smtp_pass_encrypted | string | Senha criptografada | - |
| email.remetente_nome | string | Nome remetente | "ARFPME" |
| email.remetente_email | string | E-mail remetente | "noreply@arfpme.org.br" |
| whatsapp.api_url | string | URL API WhatsApp | - |
| whatsapp.api_token_encrypted | string | Token criptografado | - |
| backup.schedule | string | Cron do backup | "0 2 * * *" |
| backup.retencao_dias | int | Dias de retenção | 30 |
| backup.s3_bucket | string | Bucket S3/MinIO | "arfpme-backups" |

### 14. usuario, perfil, permissao (RBAC)

**Perfis padrão**:
- `ADMIN` - Acesso total
- `FINANCEIRO` - Cobranças, pagamentos, relatórios financeiros
- `SECRETARIA` - Sócios, dependentes, emissão de cobranças
- `CONSULTA` - Apenas leitura, relatórios

**Permissões** (recurso:ação):
- socio:create, socio:read, socio:update, socio:delete, socio:export
- dependente:create, dependente:read, dependente:update, dependente:delete
- plano:create, plano:read, plano:update, plano:delete
- cobranca:create, cobranca:read, cobranca:update, cobranca:delete, cobranca:emitir, cobranca:cancelar
- pagamento:create, pagamento:read, pagamento:update, pagamento:delete, pagamento:estornar
- relatorio:read, relatorio:export
- usuario:create, usuario:read, usuario:update, usuario:delete
- configuracao:read, configuracao:update
- auditoria:read
- lgpd:read, lgpd:export, lgpd:anonymize

## Migrations - Ordem de Criação

1. **001** - Extensões (uuid-ossp, pgcrypto, citext)
2. **002** - Tabelas de segurança (usuario, perfil, permissao, sessao, totp, recuperacao_senha, log_auditoria)
3. **003** - Tabelas de endereço e vínculo PM
4. **004** - Tabelas de planos (categoria_plano, regra_dependente, parentesco_tipo)
5. **005** - Tabelas de sócios (socio, autorizacao_desconto_folha, historico_status_socio, historico_desconto_folha)
6. **006** - Tabela de dependentes
7. **007** - Tabelas de competência e cobranças
8. **008** - Tabelas de pagamentos e gateways
9. **009** - Tabelas de webhooks
10. **010** - Tabelas de templates e tentativas de envio
11. **011** - Tabelas de configurações
12. **012** - Tabelas de relatórios e LGPD
13. **013** - Índices compostos e constraints adicionais
14. **014** - Seed data (perfis, permissões, configurações padrão, plano base)
15. **015** - Views materializadas para relatórios (opcional)

## Views Sugeridas para Relatórios

```sql
-- View para relatório de repasse folha
CREATE VIEW v_repasso_folha AS
SELECT 
    c.id as competencia_id,
    c.ano,
    c.mes,
    s.id as socio_id,
    s.nome_completo,
    s.cpf,
    s.numero_matricula,
    vpm.posto_graduacao,
    vpm.matricula_funcional as matricula_pm,
    adf.matricula_desconto,
    adf.data_autorizacao,
    cp.nome as categoria_plano,
    cob.valor_total,
    COUNT(d.id) FILTER (WHERE d.ativo AND d.status = 'ativo') as qtd_dependentes
FROM competencia c
JOIN cobranca cob ON cob.competencia_id = c.id
JOIN socio s ON s.id = cob.socio_id
JOIN categoria_plano cp ON cp.id = cob.categoria_plano_id
LEFT JOIN vinculo_pm vpm ON vpm.id = s.vinculo_pm_id
LEFT JOIN autorizacao_desconto_folha adf ON adf.socio_id = s.id AND adf.ativo
LEFT JOIN dependente d ON d.socio_id = s.id AND d.ativo
WHERE cob.forma_cobranca = 'folha'
  AND cob.status IN ('pendente', 'vencida', 'desconto_folha')
  AND s.ativo
GROUP BY c.id, s.id, vpm.id, adf.id, cp.id, cob.id;

-- View para dashboard
CREATE VIEW v_dashboard_resumo AS
SELECT 
    (SELECT COUNT(*) FROM socio WHERE ativo AND status = 'ativo') as total_socios_ativos,
    (SELECT COUNT(*) FROM socio WHERE ativo AND status = 'inadimplente') as total_inadimplentes,
    (SELECT COUNT(*) FROM dependente WHERE ativo AND status = 'ativo') as total_dependentes_ativos,
    (SELECT COUNT(*) FROM socio WHERE ativo AND id IN (SELECT socio_id FROM autorizacao_desconto_folha WHERE ativo)) as total_desconto_folha,
    (SELECT COALESCE(SUM(valor_total), 0) FROM cobranca WHERE status IN ('pendente', 'vencida') AND data_vencimento <= CURRENT_DATE) as total_a_receber,
    (SELECT COALESCE(SUM(valor_liquido), 0) FROM pagamento WHERE status = 'confirmado' AND data_pagamento >= DATE_TRUNC('month', CURRENT_DATE)) as total_recebido_mes;
```

## Considerações de Performance

1. **Particionamento**: `cobranca` e `pagamento` por `competencia_id` (futuro)
2. **Índices Compostos Críticos**:
   - `cobranca(socio_id, competencia_id)` UNIQUE
   - `cobranca(status, data_vencimento)` 
   - `pagamento(cobranca_id, status)`
   - `webhook_evento(gateway_pagamento_id, evento_id_externo)` UNIQUE
   - `log_auditoria(entidade, entidade_id, criado_em)`
3. **Arquivamento**: Cobranças > 5 anos movidas para tabela archive (futuro)