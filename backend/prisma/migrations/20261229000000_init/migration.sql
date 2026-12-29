-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "citext";

-- CreateEnum
CREATE TYPE "Sexo" AS ENUM ('M', 'F', 'O');

-- CreateEnum
CREATE TYPE "EstadoCivil" AS ENUM ('SOLTEIRO', 'CASADO', 'DIVORCIADO', 'VIUVO', 'UNIAO_ESTAVEL');

-- CreateEnum
CREATE TYPE "CategoriaSocio" AS ENUM ('TITULAR', 'CONTRIBUINTE', 'HONORARIO');

-- CreateEnum
CREATE TYPE "StatusSocio" AS ENUM ('ATIVO', 'INADIMPLENTE', 'SUSPENSO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "StatusDependente" AS ENUM ('ATIVO', 'INATIVO', 'REMOVIDO_LIMITE_IDADE');

-- CreateEnum
CREATE TYPE "ParentescoTipo" AS ENUM ('CONJUGE', 'FILHO', 'ENTEADO', 'PAI', 'MAE', 'OUTRO');

-- CreateEnum
CREATE TYPE "ParentescoPolicial" AS ENUM ('TITULAR', 'CONJUGE', 'FILHO', 'PAI', 'MAE', 'OUTRO');

-- CreateEnum
CREATE TYPE "FormaCobranca" AS ENUM ('BOLETO', 'PIX', 'FOLHA', 'MANUAL');

-- CreateEnum
CREATE TYPE "StatusCobranca" AS ENUM ('PENDENTE', 'VENCIDA', 'PAGA', 'PARCIAL', 'CANCELADA', 'DESCONTO_FOLHA');

-- CreateEnum
CREATE TYPE "FormaPagamentoCodigo" AS ENUM ('BOLETO', 'PIX', 'DINHEIRO', 'TRANSFERENCIA', 'FOLHA', 'CARTAO_CREDITO', 'CARTAO_DEBITO');

-- CreateEnum
CREATE TYPE "StatusPagamento" AS ENUM ('CONFIRMADO', 'PENDENTE', 'ESTORNADO', 'REJEITADO');

-- CreateEnum
CREATE TYPE "GatewayProvedor" AS ENUM ('ASAAS', 'EFI', 'SICOOB', 'SICREDI', 'BANCO_DO_BRASIL', 'MOCK');

-- CreateEnum
CREATE TYPE "WebhookStatus" AS ENUM ('PENDENTE', 'PROCESSADO', 'ERRO', 'DUPLICADO');

-- CreateEnum
CREATE TYPE "TipoRelatorio" AS ENUM ('SOCIOS_FORMA_COBRANCA', 'REPASSE_FOLHA', 'INADIMPLENCIA', 'RECEBIMENTOS', 'SOCIOS_DEPENDENTES', 'DASHBOARD');

-- CreateEnum
CREATE TYPE "FormatoRelatorio" AS ENUM ('PDF', 'EXCEL', 'CSV');

-- CreateEnum
CREATE TYPE "StatusRelatorio" AS ENUM ('SOLICITADO', 'PROCESSANDO', 'CONCLUIDO', 'ERRO');

-- CreateEnum
CREATE TYPE "SolicitacaoLGPDTipo" AS ENUM ('ACESSO', 'RETIFICACAO', 'EXCLUSAO', 'ANONIMIZACAO', 'PORTABILIDADE', 'OPOSICAO');

-- CreateEnum
CREATE TYPE "SolicitacaoLGPDStatus" AS ENUM ('SOLICITADA', 'EM_ANALISE', 'APROVADA', 'REJEITADA', 'CONCLUIDA');

-- CreateEnum
CREATE TYPE "CanalEnvio" AS ENUM ('EMAIL', 'WHATSAPP', 'SMS', 'PUSH');

-- CreateEnum
CREATE TYPE "StatusEnvio" AS ENUM ('PENDENTE', 'ENVIADO', 'ENTREGUE', 'FALHOU', 'CANCELADO');

-- CreateEnum
CREATE TYPE "AuditoriaAcao" AS ENUM ('CREATE', 'UPDATE', 'DELETE', 'SOFT_DELETE', 'RESTORE', 'LOGIN', 'LOGOUT', 'PASSWORD_CHANGE', 'EXPORT', 'IMPORT', 'MANUAL_BAIXA', 'STATUS_CHANGE', 'DESCONTO_FOLHA_CHANGE');

-- CreateTable
CREATE TABLE "usuario" (
    "id" TEXT NOT NULL,
    "email" CITEXT NOT NULL,
    "senha_hash" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "telefone" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "dois_fatores_ativo" BOOLEAN NOT NULL DEFAULT false,
    "ultimo_login" TIMESTAMP(3),
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,
    "criado_por_id" TEXT,
    "atualizado_por_id" TEXT,
    "deletado_em" TIMESTAMP(3),

    CONSTRAINT "usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "endereco" (
    "id" TEXT NOT NULL,
    "cep" TEXT NOT NULL,
    "rua" TEXT NOT NULL,
    "numero" TEXT NOT NULL,
    "complemento" TEXT,
    "bairro" TEXT NOT NULL,
    "cidade" TEXT NOT NULL,
    "uf" TEXT NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "endereco_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vinculo_pm" (
    "id" TEXT NOT NULL,
    "posto_graduacao" TEXT NOT NULL,
    "matricula_funcional" TEXT NOT NULL,
    "lotacao_unidade" TEXT NOT NULL,
    "parentesco_policial" "ParentescoPolicial" NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vinculo_pm_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categoria_plano" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT,
    "valor_mensal" DECIMAL(10,2) NOT NULL,
    "dia_vencimento" INTEGER NOT NULL,
    "permite_desconto_folha" BOOLEAN NOT NULL DEFAULT false,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "categoria_pai_id" TEXT,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "categoria_plano_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "regra_dependente" (
    "id" TEXT NOT NULL,
    "categoria_plano_id" TEXT NOT NULL,
    "parentesco_tipo" "ParentescoTipo" NOT NULL,
    "idade_limite" INTEGER,
    "valor_adicional" DECIMAL(10,2) NOT NULL,
    "percentual_desconto" DECIMAL(5,2),
    "obrigatorio" BOOLEAN NOT NULL DEFAULT false,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "regra_dependente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parentesco_tipo_config" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "idade_limite_padrao" INTEGER,
    "permite_maior_idade" BOOLEAN NOT NULL DEFAULT false,
    "ordem" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "parentesco_tipo_config_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "socio" (
    "id" TEXT NOT NULL,
    "numero_matricula" TEXT NOT NULL,
    "nome_completo" TEXT NOT NULL,
    "cpf" TEXT NOT NULL,
    "rg" TEXT,
    "data_nascimento" DATE NOT NULL,
    "sexo" "Sexo" NOT NULL,
    "estado_civil" "EstadoCivil" NOT NULL,
    "foto_url" TEXT,
    "telefone" TEXT NOT NULL,
    "whatsapp" TEXT,
    "email" CITEXT,
    "data_admissao" DATE NOT NULL,
    "categoria" "CategoriaSocio" NOT NULL,
    "status" "StatusSocio" NOT NULL,
    "observacoes" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "lgpd_consentimento" BOOLEAN NOT NULL DEFAULT false,
    "lgpd_consentimento_em" TIMESTAMP(3),
    "endereco_id" TEXT NOT NULL,
    "vinculo_pm_id" TEXT,
    "categoria_plano_id" TEXT NOT NULL,
    "criado_por_id" TEXT NOT NULL,
    "atualizado_por_id" TEXT NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,
    "deletado_em" TIMESTAMP(3),

    CONSTRAINT "socio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "autorizacao_desconto_folha" (
    "id" TEXT NOT NULL,
    "socio_id" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT false,
    "matricula_desconto" TEXT,
    "data_autorizacao" DATE,
    "termo_arquivo_url" TEXT,
    "termo_arquivo_nome" TEXT,
    "criado_por_id" TEXT NOT NULL,
    "atualizado_por_id" TEXT NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "autorizacao_desconto_folha_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "historico_status_socio" (
    "id" TEXT NOT NULL,
    "socio_id" TEXT NOT NULL,
    "status_anterior" "StatusSocio" NOT NULL,
    "status_novo" "StatusSocio" NOT NULL,
    "motivo" TEXT,
    "alterado_por_id" TEXT NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "historico_status_socio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "historico_desconto_folha" (
    "id" TEXT NOT NULL,
    "socio_id" TEXT NOT NULL,
    "autorizacao_anterior" BOOLEAN NOT NULL,
    "autorizacao_nova" BOOLEAN NOT NULL,
    "motivo" TEXT,
    "alterado_por_id" TEXT NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "historico_desconto_folha_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dependente" (
    "id" TEXT NOT NULL,
    "socio_id" TEXT NOT NULL,
    "nome_completo" TEXT NOT NULL,
    "cpf" TEXT,
    "data_nascimento" DATE NOT NULL,
    "parentesco_tipo" "ParentescoTipo" NOT NULL,
    "foto_url" TEXT,
    "status" "StatusDependente" NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criado_por_id" TEXT NOT NULL,
    "atualizado_por_id" TEXT NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,
    "deletado_em" TIMESTAMP(3),

    CONSTRAINT "dependente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "historico_status_dependente" (
    "id" TEXT NOT NULL,
    "dependente_id" TEXT NOT NULL,
    "status_anterior" "StatusDependente" NOT NULL,
    "status_novo" "StatusDependente" NOT NULL,
    "motivo" TEXT,
    "alterado_por_id" TEXT NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "historico_status_dependente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "competencia" (
    "id" TEXT NOT NULL,
    "ano" INTEGER NOT NULL,
    "mes" INTEGER NOT NULL,
    "data_vencimento" DATE NOT NULL,
    "data_geracao" DATE,
    "status" TEXT NOT NULL DEFAULT 'aberta',
    "gerado_por_id" TEXT,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "competencia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cobranca" (
    "id" TEXT NOT NULL,
    "socio_id" TEXT NOT NULL,
    "competencia_id" TEXT NOT NULL,
    "categoria_plano_id" TEXT NOT NULL,
    "valor_original" DECIMAL(10,2) NOT NULL,
    "valor_desconto_dependentes" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "valor_acrescimo_dependentes" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "valor_juros" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "valor_multa" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "valor_total" DECIMAL(10,2) NOT NULL,
    "data_vencimento" DATE NOT NULL,
    "status" "StatusCobranca" NOT NULL DEFAULT 'PENDENTE',
    "forma_cobranca" "FormaCobranca" NOT NULL,
    "nosso_numero" TEXT,
    "codigo_barras" TEXT,
    "pix_qrcode" TEXT,
    "pix_copia_cola" TEXT,
    "pix_txid" TEXT,
    "gateway_pagamento_id" TEXT,
    "gateway_cobranca_id" TEXT,
    "enviado_em" TIMESTAMP(3),
    "pago_em" TIMESTAMP(3),
    "cancelado_em" TIMESTAMP(3),
    "cancelado_motivo" TEXT,
    "criado_por_id" TEXT NOT NULL,
    "atualizado_por_id" TEXT NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cobranca_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tentativa_envio_cobranca" (
    "id" TEXT NOT NULL,
    "cobranca_id" TEXT NOT NULL,
    "canal" "CanalEnvio" NOT NULL,
    "destinatario" TEXT NOT NULL,
    "status" "StatusEnvio" NOT NULL DEFAULT 'PENDENTE',
    "erro" TEXT,
    "template_id" TEXT,
    "tentado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "entregue_em" TIMESTAMP(3),

    CONSTRAINT "tentativa_envio_cobranca_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "template_cobranca" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "canal" "CanalEnvio" NOT NULL,
    "assunto" TEXT,
    "corpo" TEXT NOT NULL,
    "variaveis" JSONB,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "padrao" BOOLEAN NOT NULL DEFAULT false,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "template_cobranca_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "forma_pagamento" (
    "id" TEXT NOT NULL,
    "codigo" "FormaPagamentoCodigo" NOT NULL,
    "descricao" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "requer_gateway" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "forma_pagamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gateway_pagamento" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "provedor" "GatewayProvedor" NOT NULL,
    "configuracao_criptografada" JSONB NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "homologacao" BOOLEAN NOT NULL DEFAULT true,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "gateway_pagamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pagamento" (
    "id" TEXT NOT NULL,
    "cobranca_id" TEXT NOT NULL,
    "forma_pagamento_id" TEXT NOT NULL,
    "gateway_pagamento_id" TEXT,
    "valor" DECIMAL(10,2) NOT NULL,
    "valor_juros" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "valor_multa" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "valor_desconto" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "valor_liquido" DECIMAL(10,2) NOT NULL,
    "data_pagamento" DATE NOT NULL,
    "data_confirmacao" TIMESTAMP(3),
    "status" "StatusPagamento" NOT NULL DEFAULT 'PENDENTE',
    "identificador_externo" TEXT,
    "comprovante_url" TEXT,
    "observacoes" TEXT,
    "registrado_por_id" TEXT NOT NULL,
    "confirmado_por_id" TEXT,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pagamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pagamento_rateio" (
    "id" TEXT NOT NULL,
    "pagamento_id" TEXT NOT NULL,
    "cobranca_id" TEXT NOT NULL,
    "valor" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "pagamento_rateio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "webhook_evento" (
    "id" TEXT NOT NULL,
    "gateway_pagamento_id" TEXT NOT NULL,
    "evento_tipo" TEXT NOT NULL,
    "evento_id_externo" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "assinatura" TEXT,
    "status_processamento" "WebhookStatus" NOT NULL DEFAULT 'PENDENTE',
    "erro_processamento" TEXT,
    "pagamento_id" TEXT,
    "recebido_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processado_em" TIMESTAMP(3),
    "tentativas" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "webhook_evento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "webhook_reprocessamento" (
    "id" TEXT NOT NULL,
    "webhook_evento_id" TEXT NOT NULL,
    "erro" TEXT,
    "reprocessado_por_id" TEXT NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "webhook_reprocessamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "configuracao" (
    "id" TEXT NOT NULL,
    "chave" TEXT NOT NULL,
    "valor" JSONB NOT NULL,
    "descricao" TEXT,
    "tipo" TEXT NOT NULL,
    "sensivel" BOOLEAN NOT NULL DEFAULT false,
    "alterado_por_id" TEXT,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "configuracao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "configuracao_plano" (
    "id" TEXT NOT NULL,
    "categoria_plano_id" TEXT NOT NULL,
    "dia_vencimento" INTEGER NOT NULL,
    "dias_para_inadimplencia" INTEGER NOT NULL DEFAULT 30,
    "percentual_multa" DECIMAL(5,2) NOT NULL,
    "percentual_juros_mensal" DECIMAL(5,2) NOT NULL,
    "percentual_juros_diario" DECIMAL(5,4) NOT NULL,
    "envia_lembrete_antecipado" BOOLEAN NOT NULL DEFAULT true,
    "dias_lembrete_antecipado" INTEGER[],
    "envia_lembrete_vencimento" BOOLEAN NOT NULL DEFAULT true,
    "envia_lembrete_atraso" BOOLEAN NOT NULL DEFAULT true,
    "dias_primeiro_lembrete_atraso" INTEGER NOT NULL DEFAULT 5,
    "dias_segundo_lembrete_atraso" INTEGER NOT NULL DEFAULT 15,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "configuracao_plano_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "regra_juros_multa" (
    "id" TEXT NOT NULL,
    "categoria_plano_id" TEXT NOT NULL,
    "dias_atraso_min" INTEGER NOT NULL,
    "dias_atraso_max" INTEGER,
    "percentual_multa" DECIMAL(5,2) NOT NULL,
    "percentual_juros_mensal" DECIMAL(5,2) NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "regra_juros_multa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "relatorio_gerado" (
    "id" TEXT NOT NULL,
    "tipo" "TipoRelatorio" NOT NULL,
    "filtros" JSONB NOT NULL,
    "formato" "FormatoRelatorio" NOT NULL,
    "arquivo_url" TEXT,
    "status" "StatusRelatorio" NOT NULL DEFAULT 'SOLICITADO',
    "solicitado_por_id" TEXT NOT NULL,
    "solicitado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "concluido_em" TIMESTAMP(3),
    "erro" TEXT,

    CONSTRAINT "relatorio_gerado_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consentimento_lgpd" (
    "id" TEXT NOT NULL,
    "socio_id" TEXT NOT NULL,
    "finalidade" TEXT NOT NULL,
    "concedido" BOOLEAN NOT NULL,
    "versao_politica" TEXT NOT NULL,
    "ip" TEXT,
    "user_agent" TEXT,
    "concedido_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revogado_em" TIMESTAMP(3),

    CONSTRAINT "consentimento_lgpd_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "solicitacao_lgpd" (
    "id" TEXT NOT NULL,
    "socio_id" TEXT NOT NULL,
    "tipo" "SolicitacaoLGPDTipo" NOT NULL,
    "status" "SolicitacaoLGPDStatus" NOT NULL DEFAULT 'SOLICITADA',
    "justificativa" TEXT,
    "dados_incluidos" JSONB,
    "arquivo_url" TEXT,
    "processado_por_id" TEXT,
    "solicitado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processado_em" TIMESTAMP(3),
    "concluido_em" TIMESTAMP(3),

    CONSTRAINT "solicitacao_lgpd_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "perfil" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT,
    "sistema" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "perfil_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "permissao" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "descricao" TEXT,
    "recurso" TEXT NOT NULL,
    "acao" TEXT NOT NULL,

    CONSTRAINT "permissao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usuario_perfil" (
    "usuario_id" TEXT NOT NULL,
    "perfil_id" TEXT NOT NULL,
    "atribuido_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atribuido_por_id" TEXT,

    CONSTRAINT "usuario_perfil_pkey" PRIMARY KEY ("usuario_id","perfil_id")
);

-- CreateTable
CREATE TABLE "perfil_permissao" (
    "perfil_id" TEXT NOT NULL,
    "permissao_id" TEXT NOT NULL,

    CONSTRAINT "perfil_permissao_pkey" PRIMARY KEY ("perfil_id","permissao_id")
);

-- CreateTable
CREATE TABLE "totp_secret" (
    "usuario_id" TEXT NOT NULL,
    "secret_encrypted" TEXT NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "sessao" (
    "id" TEXT NOT NULL,
    "usuario_id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "ip" TEXT,
    "user_agent" TEXT,
    "expira_em" TIMESTAMP(3) NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revogada" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "sessao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recuperacao_senha" (
    "id" TEXT NOT NULL,
    "usuario_id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expira_em" TIMESTAMP(3) NOT NULL,
    "usado" BOOLEAN NOT NULL DEFAULT false,
    "usado_em" TIMESTAMP(3),

    CONSTRAINT "recuperacao_senha_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "log_auditoria" (
    "id" TEXT NOT NULL,
    "usuario_id" TEXT,
    "entidade" TEXT NOT NULL,
    "entidade_id" TEXT NOT NULL,
    "acao" "AuditoriaAcao" NOT NULL,
    "dados_anteriores" JSONB,
    "dados_novos" JSONB,
    "ip" TEXT,
    "user_agent" TEXT,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "log_auditoria_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuario_email_key" ON "usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "categoria_plano_nome_key" ON "categoria_plano"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "regra_dependente_categoria_plano_id_parentesco_tipo_key" ON "regra_dependente"("categoria_plano_id", "parentesco_tipo");

-- CreateIndex
CREATE UNIQUE INDEX "parentesco_tipo_config_codigo_key" ON "parentesco_tipo_config"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "socio_numero_matricula_key" ON "socio"("numero_matricula");

-- CreateIndex
CREATE UNIQUE INDEX "socio_cpf_key" ON "socio"("cpf");

-- CreateIndex
CREATE INDEX "socio_status_idx" ON "socio"("status");

-- CreateIndex
CREATE INDEX "socio_categoria_idx" ON "socio"("categoria");

-- CreateIndex
CREATE INDEX "socio_data_admissao_idx" ON "socio"("data_admissao");

-- CreateIndex
CREATE INDEX "socio_ativo_status_idx" ON "socio"("ativo", "status");

-- CreateIndex
CREATE UNIQUE INDEX "autorizacao_desconto_folha_socio_id_key" ON "autorizacao_desconto_folha"("socio_id");

-- CreateIndex
CREATE INDEX "autorizacao_desconto_folha_ativo_idx" ON "autorizacao_desconto_folha"("ativo");

-- CreateIndex
CREATE INDEX "historico_status_socio_socio_id_idx" ON "historico_status_socio"("socio_id");

-- CreateIndex
CREATE INDEX "historico_status_socio_criado_em_idx" ON "historico_status_socio"("criado_em");

-- CreateIndex
CREATE INDEX "historico_desconto_folha_socio_id_idx" ON "historico_desconto_folha"("socio_id");

-- CreateIndex
CREATE INDEX "historico_desconto_folha_criado_em_idx" ON "historico_desconto_folha"("criado_em");

-- CreateIndex
CREATE UNIQUE INDEX "dependente_cpf_key" ON "dependente"("cpf");

-- CreateIndex
CREATE INDEX "dependente_socio_id_idx" ON "dependente"("socio_id");

-- CreateIndex
CREATE INDEX "dependente_cpf_idx" ON "dependente"("cpf");

-- CreateIndex
CREATE INDEX "dependente_status_idx" ON "dependente"("status");

-- CreateIndex
CREATE INDEX "dependente_data_nascimento_idx" ON "dependente"("data_nascimento");

-- CreateIndex
CREATE INDEX "historico_status_dependente_dependente_id_idx" ON "historico_status_dependente"("dependente_id");

-- CreateIndex
CREATE INDEX "historico_status_dependente_criado_em_idx" ON "historico_status_dependente"("criado_em");

-- CreateIndex
CREATE INDEX "competencia_status_idx" ON "competencia"("status");

-- CreateIndex
CREATE UNIQUE INDEX "competencia_ano_mes_key" ON "competencia"("ano", "mes");

-- CreateIndex
CREATE INDEX "cobranca_status_idx" ON "cobranca"("status");

-- CreateIndex
CREATE INDEX "cobranca_data_vencimento_idx" ON "cobranca"("data_vencimento");

-- CreateIndex
CREATE INDEX "cobranca_forma_cobranca_idx" ON "cobranca"("forma_cobranca");

-- CreateIndex
CREATE INDEX "cobranca_gateway_cobranca_id_idx" ON "cobranca"("gateway_cobranca_id");

-- CreateIndex
CREATE UNIQUE INDEX "cobranca_socio_id_competencia_id_key" ON "cobranca"("socio_id", "competencia_id");

-- CreateIndex
CREATE INDEX "tentativa_envio_cobranca_cobranca_id_idx" ON "tentativa_envio_cobranca"("cobranca_id");

-- CreateIndex
CREATE INDEX "tentativa_envio_cobranca_status_idx" ON "tentativa_envio_cobranca"("status");

-- CreateIndex
CREATE UNIQUE INDEX "template_cobranca_nome_key" ON "template_cobranca"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "forma_pagamento_codigo_key" ON "forma_pagamento"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "gateway_pagamento_nome_key" ON "gateway_pagamento"("nome");

-- CreateIndex
CREATE INDEX "pagamento_cobranca_id_idx" ON "pagamento"("cobranca_id");

-- CreateIndex
CREATE INDEX "pagamento_data_pagamento_idx" ON "pagamento"("data_pagamento");

-- CreateIndex
CREATE INDEX "pagamento_status_idx" ON "pagamento"("status");

-- CreateIndex
CREATE INDEX "pagamento_identificador_externo_idx" ON "pagamento"("identificador_externo");

-- CreateIndex
CREATE INDEX "webhook_evento_status_processamento_idx" ON "webhook_evento"("status_processamento");

-- CreateIndex
CREATE INDEX "webhook_evento_recebido_em_idx" ON "webhook_evento"("recebido_em");

-- CreateIndex
CREATE UNIQUE INDEX "webhook_evento_gateway_pagamento_id_evento_id_externo_key" ON "webhook_evento"("gateway_pagamento_id", "evento_id_externo");

-- CreateIndex
CREATE UNIQUE INDEX "configuracao_chave_key" ON "configuracao"("chave");

-- CreateIndex
CREATE UNIQUE INDEX "configuracao_plano_categoria_plano_id_key" ON "configuracao_plano"("categoria_plano_id");

-- CreateIndex
CREATE INDEX "relatorio_gerado_tipo_idx" ON "relatorio_gerado"("tipo");

-- CreateIndex
CREATE INDEX "relatorio_gerado_status_idx" ON "relatorio_gerado"("status");

-- CreateIndex
CREATE INDEX "relatorio_gerado_solicitado_em_idx" ON "relatorio_gerado"("solicitado_em");

-- CreateIndex
CREATE INDEX "consentimento_lgpd_socio_id_idx" ON "consentimento_lgpd"("socio_id");

-- CreateIndex
CREATE INDEX "solicitacao_lgpd_socio_id_idx" ON "solicitacao_lgpd"("socio_id");

-- CreateIndex
CREATE INDEX "solicitacao_lgpd_status_idx" ON "solicitacao_lgpd"("status");

-- CreateIndex
CREATE UNIQUE INDEX "perfil_nome_key" ON "perfil"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "permissao_codigo_key" ON "permissao"("codigo");

-- CreateIndex
CREATE INDEX "usuario_perfil_atribuido_por_id_idx" ON "usuario_perfil"("atribuido_por_id");

-- CreateIndex
CREATE UNIQUE INDEX "totp_secret_usuario_id_key" ON "totp_secret"("usuario_id");

-- CreateIndex
CREATE UNIQUE INDEX "sessao_token_hash_key" ON "sessao"("token_hash");

-- CreateIndex
CREATE INDEX "sessao_usuario_id_idx" ON "sessao"("usuario_id");

-- CreateIndex
CREATE INDEX "sessao_expira_em_idx" ON "sessao"("expira_em");

-- CreateIndex
CREATE UNIQUE INDEX "recuperacao_senha_token_hash_key" ON "recuperacao_senha"("token_hash");

-- CreateIndex
CREATE INDEX "recuperacao_senha_usuario_id_idx" ON "recuperacao_senha"("usuario_id");

-- CreateIndex
CREATE INDEX "log_auditoria_entidade_entidade_id_idx" ON "log_auditoria"("entidade", "entidade_id");

-- CreateIndex
CREATE INDEX "log_auditoria_usuario_id_idx" ON "log_auditoria"("usuario_id");

-- CreateIndex
CREATE INDEX "log_auditoria_criado_em_idx" ON "log_auditoria"("criado_em");

-- AddForeignKey
ALTER TABLE "categoria_plano" ADD CONSTRAINT "categoria_plano_categoria_pai_id_fkey" FOREIGN KEY ("categoria_pai_id") REFERENCES "categoria_plano"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "regra_dependente" ADD CONSTRAINT "regra_dependente_categoria_plano_id_fkey" FOREIGN KEY ("categoria_plano_id") REFERENCES "categoria_plano"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "socio" ADD CONSTRAINT "socio_endereco_id_fkey" FOREIGN KEY ("endereco_id") REFERENCES "endereco"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "socio" ADD CONSTRAINT "socio_vinculo_pm_id_fkey" FOREIGN KEY ("vinculo_pm_id") REFERENCES "vinculo_pm"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "socio" ADD CONSTRAINT "socio_categoria_plano_id_fkey" FOREIGN KEY ("categoria_plano_id") REFERENCES "categoria_plano"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "socio" ADD CONSTRAINT "socio_criado_por_id_fkey" FOREIGN KEY ("criado_por_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "socio" ADD CONSTRAINT "socio_atualizado_por_id_fkey" FOREIGN KEY ("atualizado_por_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "autorizacao_desconto_folha" ADD CONSTRAINT "autorizacao_desconto_folha_socio_id_fkey" FOREIGN KEY ("socio_id") REFERENCES "socio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "autorizacao_desconto_folha" ADD CONSTRAINT "autorizacao_desconto_folha_criado_por_id_fkey" FOREIGN KEY ("criado_por_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "autorizacao_desconto_folha" ADD CONSTRAINT "autorizacao_desconto_folha_atualizado_por_id_fkey" FOREIGN KEY ("atualizado_por_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historico_status_socio" ADD CONSTRAINT "historico_status_socio_socio_id_fkey" FOREIGN KEY ("socio_id") REFERENCES "socio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historico_status_socio" ADD CONSTRAINT "historico_status_socio_alterado_por_id_fkey" FOREIGN KEY ("alterado_por_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historico_desconto_folha" ADD CONSTRAINT "historico_desconto_folha_socio_id_fkey" FOREIGN KEY ("socio_id") REFERENCES "socio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historico_desconto_folha" ADD CONSTRAINT "historico_desconto_folha_alterado_por_id_fkey" FOREIGN KEY ("alterado_por_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dependente" ADD CONSTRAINT "dependente_socio_id_fkey" FOREIGN KEY ("socio_id") REFERENCES "socio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dependente" ADD CONSTRAINT "dependente_criado_por_id_fkey" FOREIGN KEY ("criado_por_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dependente" ADD CONSTRAINT "dependente_atualizado_por_id_fkey" FOREIGN KEY ("atualizado_por_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historico_status_dependente" ADD CONSTRAINT "historico_status_dependente_dependente_id_fkey" FOREIGN KEY ("dependente_id") REFERENCES "dependente"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historico_status_dependente" ADD CONSTRAINT "historico_status_dependente_alterado_por_id_fkey" FOREIGN KEY ("alterado_por_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "competencia" ADD CONSTRAINT "competencia_gerado_por_id_fkey" FOREIGN KEY ("gerado_por_id") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cobranca" ADD CONSTRAINT "cobranca_socio_id_fkey" FOREIGN KEY ("socio_id") REFERENCES "socio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cobranca" ADD CONSTRAINT "cobranca_competencia_id_fkey" FOREIGN KEY ("competencia_id") REFERENCES "competencia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cobranca" ADD CONSTRAINT "cobranca_categoria_plano_id_fkey" FOREIGN KEY ("categoria_plano_id") REFERENCES "categoria_plano"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cobranca" ADD CONSTRAINT "cobranca_gateway_pagamento_id_fkey" FOREIGN KEY ("gateway_pagamento_id") REFERENCES "gateway_pagamento"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cobranca" ADD CONSTRAINT "cobranca_criado_por_id_fkey" FOREIGN KEY ("criado_por_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cobranca" ADD CONSTRAINT "cobranca_atualizado_por_id_fkey" FOREIGN KEY ("atualizado_por_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tentativa_envio_cobranca" ADD CONSTRAINT "tentativa_envio_cobranca_cobranca_id_fkey" FOREIGN KEY ("cobranca_id") REFERENCES "cobranca"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tentativa_envio_cobranca" ADD CONSTRAINT "tentativa_envio_cobranca_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "template_cobranca"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pagamento" ADD CONSTRAINT "pagamento_cobranca_id_fkey" FOREIGN KEY ("cobranca_id") REFERENCES "cobranca"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pagamento" ADD CONSTRAINT "pagamento_forma_pagamento_id_fkey" FOREIGN KEY ("forma_pagamento_id") REFERENCES "forma_pagamento"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pagamento" ADD CONSTRAINT "pagamento_gateway_pagamento_id_fkey" FOREIGN KEY ("gateway_pagamento_id") REFERENCES "gateway_pagamento"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pagamento" ADD CONSTRAINT "pagamento_registrado_por_id_fkey" FOREIGN KEY ("registrado_por_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pagamento" ADD CONSTRAINT "pagamento_confirmado_por_id_fkey" FOREIGN KEY ("confirmado_por_id") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pagamento_rateio" ADD CONSTRAINT "pagamento_rateio_pagamento_id_fkey" FOREIGN KEY ("pagamento_id") REFERENCES "pagamento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pagamento_rateio" ADD CONSTRAINT "pagamento_rateio_cobranca_id_fkey" FOREIGN KEY ("cobranca_id") REFERENCES "cobranca"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "webhook_evento" ADD CONSTRAINT "webhook_evento_gateway_pagamento_id_fkey" FOREIGN KEY ("gateway_pagamento_id") REFERENCES "gateway_pagamento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "webhook_evento" ADD CONSTRAINT "webhook_evento_pagamento_id_fkey" FOREIGN KEY ("pagamento_id") REFERENCES "pagamento"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "webhook_reprocessamento" ADD CONSTRAINT "webhook_reprocessamento_webhook_evento_id_fkey" FOREIGN KEY ("webhook_evento_id") REFERENCES "webhook_evento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "webhook_reprocessamento" ADD CONSTRAINT "webhook_reprocessamento_reprocessado_por_id_fkey" FOREIGN KEY ("reprocessado_por_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "configuracao" ADD CONSTRAINT "configuracao_alterado_por_id_fkey" FOREIGN KEY ("alterado_por_id") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "configuracao_plano" ADD CONSTRAINT "configuracao_plano_categoria_plano_id_fkey" FOREIGN KEY ("categoria_plano_id") REFERENCES "categoria_plano"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "regra_juros_multa" ADD CONSTRAINT "regra_juros_multa_categoria_plano_id_fkey" FOREIGN KEY ("categoria_plano_id") REFERENCES "categoria_plano"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "relatorio_gerado" ADD CONSTRAINT "relatorio_gerado_solicitado_por_id_fkey" FOREIGN KEY ("solicitado_por_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consentimento_lgpd" ADD CONSTRAINT "consentimento_lgpd_socio_id_fkey" FOREIGN KEY ("socio_id") REFERENCES "socio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solicitacao_lgpd" ADD CONSTRAINT "solicitacao_lgpd_socio_id_fkey" FOREIGN KEY ("socio_id") REFERENCES "socio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solicitacao_lgpd" ADD CONSTRAINT "solicitacao_lgpd_processado_por_id_fkey" FOREIGN KEY ("processado_por_id") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "usuario_perfil" ADD CONSTRAINT "usuario_perfil_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "usuario_perfil" ADD CONSTRAINT "usuario_perfil_perfil_id_fkey" FOREIGN KEY ("perfil_id") REFERENCES "perfil"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "usuario_perfil" ADD CONSTRAINT "usuario_perfil_atribuido_por_id_fkey" FOREIGN KEY ("atribuido_por_id") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "perfil_permissao" ADD CONSTRAINT "perfil_permissao_perfil_id_fkey" FOREIGN KEY ("perfil_id") REFERENCES "perfil"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "perfil_permissao" ADD CONSTRAINT "perfil_permissao_permissao_id_fkey" FOREIGN KEY ("permissao_id") REFERENCES "permissao"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "totp_secret" ADD CONSTRAINT "totp_secret_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessao" ADD CONSTRAINT "sessao_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recuperacao_senha" ADD CONSTRAINT "recuperacao_senha_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "log_auditoria" ADD CONSTRAINT "log_auditoria_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

