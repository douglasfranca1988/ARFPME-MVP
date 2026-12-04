# ARFPME - Modelo de Dados (Fase 1)

## Diagrama Entidade-Relacionamento

O modelo inclui: usuario, perfil, permissao, socio, dependente, endereco, vinculo_pm, categoria_plano, competencia, cobranca, pagamento, forma_pagamento, gateway_pagamento, webhook_evento, configuracao, relatorio_gerado, consentimento_lgpd, solicitacao_lgpd, log_auditoria, sessoes, totp_secret, recuperacao_senha.

## Índices Críticos

- socio: cpf (unique), numeroMatricula (unique), status, categoria, autorizacaoDescontoFolha
- cobranca: socioId + competenciaId (unique), status, dataVencimento, formaCobranca
- pagamento: cobrancaId, dataPagamento, status, identificadorExterno
- webhook_evento: gatewayPagamentoId + eventoIdExterno (unique)
- log_auditoria: entidade, entidadeId, criadoEm

## Views para Relatórios

- v_repasso_folha: Repasse de desconto em folha por competência
- v_dashboard_resumo: Resumo do dashboard