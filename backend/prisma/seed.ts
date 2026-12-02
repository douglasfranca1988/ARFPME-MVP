import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando seed do banco de dados...');

  // ============================================================
  // PERFIS E PERMISSÕES
  // ============================================================
  console.log('📋 Criando perfis e permissões...');

  const permissions = [
    // Usuários
    { codigo: 'usuario:create', descricao: 'Criar usuários', recurso: 'usuario', acao: 'create' },
    { codigo: 'usuario:read', descricao: 'Visualizar usuários', recurso: 'usuario', acao: 'read' },
    { codigo: 'usuario:update', descricao: 'Atualizar usuários', recurso: 'usuario', acao: 'update' },
    { codigo: 'usuario:delete', descricao: 'Excluir usuários', recurso: 'usuario', acao: 'delete' },
    { codigo: 'usuario:export', descricao: 'Exportar usuários', recurso: 'usuario', acao: 'export' },
    
    // Sócios
    { codigo: 'socio:create', descricao: 'Cadastrar sócios', recurso: 'socio', acao: 'create' },
    { codigo: 'socio:read', descricao: 'Visualizar sócios', recurso: 'socio', acao: 'read' },
    { codigo: 'socio:update', descricao: 'Atualizar sócios', recurso: 'socio', acao: 'update' },
    { codigo: 'socio:delete', descricao: 'Excluir sócios', recurso: 'socio', acao: 'delete' },
    { codigo: 'socio:export', descricao: 'Exportar sócios', recurso: 'socio', acao: 'export' },
    
    // Dependentes
    { codigo: 'dependente:create', descricao: 'Cadastrar dependentes', recurso: 'dependente', acao: 'create' },
    { codigo: 'dependente:read', descricao: 'Visualizar dependentes', recurso: 'dependente', acao: 'read' },
    { codigo: 'dependente:update', descricao: 'Atualizar dependentes', recurso: 'dependente', acao: 'update' },
    { codigo: 'dependente:delete', descricao: 'Excluir dependentes', recurso: 'dependente', acao: 'delete' },
    
    // Planos
    { codigo: 'plano:create', descricao: 'Criar planos', recurso: 'plano', acao: 'create' },
    { codigo: 'plano:read', descricao: 'Visualizar planos', recurso: 'plano', acao: 'read' },
    { codigo: 'plano:update', descricao: 'Atualizar planos', recurso: 'plano', acao: 'update' },
    { codigo: 'plano:delete', descricao: 'Excluir planos', recurso: 'plano', acao: 'delete' },
    
    // Cobranças
    { codigo: 'cobranca:create', descricao: 'Criar cobranças', recurso: 'cobranca', acao: 'create' },
    { codigo: 'cobranca:read', descricao: 'Visualizar cobranças', recurso: 'cobranca', acao: 'read' },
    { codigo: 'cobranca:update', descricao: 'Atualizar cobranças', recurso: 'cobranca', acao: 'update' },
    { codigo: 'cobranca:delete', descricao: 'Excluir cobranças', recurso: 'cobranca', acao: 'delete' },
    { codigo: 'cobranca:emitir', descricao: 'Emitir boleto/PIX', recurso: 'cobranca', acao: 'emitir' },
    { codigo: 'cobranca:cancelar', descricao: 'Cancelar cobrança', recurso: 'cobranca', acao: 'cancelar' },
    
    // Pagamentos
    { codigo: 'pagamento:create', descricao: 'Registrar pagamentos', recurso: 'pagamento', acao: 'create' },
    { codigo: 'pagamento:read', descricao: 'Visualizar pagamentos', recurso: 'pagamento', acao: 'read' },
    { codigo: 'pagamento:update', descricao: 'Atualizar pagamentos', recurso: 'pagamento', acao: 'update' },
    { codigo: 'pagamento:delete', descricao: 'Excluir pagamentos', recurso: 'pagamento', acao: 'delete' },
    { codigo: 'pagamento:estornar', descricao: 'Estornar pagamentos', recurso: 'pagamento', acao: 'estornar' },
    
    // Relatórios
    { codigo: 'relatorio:read', descricao: 'Visualizar relatórios', recurso: 'relatorio', acao: 'read' },
    { codigo: 'relatorio:export', descricao: 'Exportar relatórios', recurso: 'relatorio', acao: 'export' },
    
    // Configuração
    { codigo: 'configuracao:read', descricao: 'Visualizar configurações', recurso: 'configuracao', acao: 'read' },
    { codigo: 'configuracao:update', descricao: 'Atualizar configurações', recurso: 'configuracao', acao: 'update' },
    
    // Auditoria
    { codigo: 'auditoria:read', descricao: 'Visualizar auditoria', recurso: 'auditoria', acao: 'read' },
    
    // LGPD
    { codigo: 'lgpd:read', descricao: 'Visualizar LGPD', recurso: 'lgpd', acao: 'read' },
    { codigo: 'lgpd:export', descricao: 'Exportar dados LGPD', recurso: 'lgpd', acao: 'export' },
    { codigo: 'lgpd:anonymize', descricao: 'Anonimizar dados', recurso: 'lgpd', acao: 'anonymize' },
  ];

  const createdPermissions = await Promise.all(
    permissions.map(p => prisma.permissao.upsert({
      where: { codigo: p.codigo },
      create: p,
      update: p,
    }))
  );

  // Perfis
  const perfis = [
    { nome: 'ADMIN', descricao: 'Administrador - Acesso total', sistema: true },
    { nome: 'FINANCEIRO', descricao: 'Financeiro - Cobranças, pagamentos, relatórios financeiros', sistema: true },
    { nome: 'SECRETARIA', descricao: 'Secretaria - Sócios, dependentes, emissão de cobranças', sistema: true },
    { nome: 'CONSULTA', descricao: 'Consulta - Apenas leitura e relatórios', sistema: true },
  ];

  const createdPerfis = await Promise.all(
    perfis.map(p => prisma.perfil.upsert({
      where: { nome: p.nome },
      create: p,
      update: p,
    }))
  );

  // Associar permissões aos perfis
  const adminPermissoes = createdPermissions; // Admin tem tudo
  const financeiroPermissoes = createdPermissions.filter(p => 
    ['socio', 'dependente', 'plano', 'cobranca', 'pagamento', 'relatorio', 'configuracao'].some(r => p.recurso === r)
  );
  const secretariaPermissoes = createdPermissions.filter(p =>
    ['socio', 'dependente', 'cobranca'].some(r => p.recurso === r)
  );
  const consultaPermissoes = createdPermissions.filter(p =>
    ['socio', 'dependente', 'plano', 'cobranca', 'pagamento', 'relatorio'].some(r => p.recurso === r) && p.acao === 'read'
  );

  const perfilPermissoesMap: Record<string, typeof createdPermissions> = {
    ADMIN: adminPermissoes,
    FINANCEIRO: financeiroPermissoes,
    SECRETARIA: secretariaPermissoes,
    CONSULTA: consultaPermissoes,
  };

  for (const perfil of createdPerfis) {
    const perms = perfilPermissoesMap[perfil.nome] || [];
    await Promise.all(
      perms.map(p => prisma.perfilPermissao.upsert({
        where: { perfilId_permissaoId: { perfilId: perfil.id, permissaoId: p.id } },
        create: { perfilId: perfil.id, permissaoId: p.id },
        update: {},
      }))
    );
  }

  // ============================================================
  // USUÁRIO ADMIN INICIAL
  // ============================================================
  console.log('👤 Criando usuário admin inicial...');

  const adminEmail = 'admin@arfpme.org.br';
  const adminPassword = 'Senha@123'; // Será alterado no primeiro login
  
  const senhaHash = await argon2.hash(adminPassword, {
    type: argon2.argon2id,
    memoryCost: 2 ** 16,
    timeCost: 3,
    parallelism: 1,
  });

  const adminUser = await prisma.usuario.upsert({
    where: { email: adminEmail },
    create: {
      email: adminEmail,
      senhaHash,
      nome: 'Administrador ARFPME',
      telefone: '(27) 99999-9999',
      ativo: true,
      doisFatoresAtivo: false,
    },
    update: {},
  });

  // Atribuir perfil ADMIN
  const adminPerfil = createdPerfis.find(p => p.nome === 'ADMIN');
  await prisma.usuarioPerfil.upsert({
    where: { usuarioId_perfilId: { usuarioId: adminUser.id, perfilId: adminPerfil!.id } },
    create: {
      usuarioId: adminUser.id,
      perfilId: adminPerfil!.id,
      atribuidoPorId: adminUser.id,
    },
    update: {},
  });

  // ============================================================
  // TIPOS DE PARENTESCO
  // ============================================================
  console.log('👨‍👩‍👧‍👦 Criando tipos de parentesco...');

  const parentescos = [
    { codigo: 'CONJUGE', descricao: 'Cônjuge', idadeLimitePadrao: null, permiteMaiorIdade: true, ordem: 1 },
    { codigo: 'FILHO', descricao: 'Filho(a)', idadeLimitePadrao: 21, permiteMaiorIdade: true, ordem: 2 },
    { codigo: 'ENTEADO', descricao: 'Enteado(a)', idadeLimitePadrao: 21, permiteMaiorIdade: true, ordem: 3 },
    { codigo: 'PAI', descricao: 'Pai', idadeLimitePadrao: null, permiteMaiorIdade: true, ordem: 4 },
    { codigo: 'MAE', descricao: 'Mãe', idadeLimitePadrao: null, permiteMaiorIdade: true, ordem: 5 },
    { codigo: 'OUTRO', descricao: 'Outro', idadeLimitePadrao: 18, permiteMaiorIdade: false, ordem: 6 },
  ];

  await Promise.all(
    parentescos.map(p => prisma.parentescoTipoConfig.upsert({
      where: { codigo: p.codigo },
      create: p,
      update: p,
    }))
  );

  // ============================================================
  // PLANO BASE
  // ============================================================
  console.log('💰 Criando plano base...');

  const planoBase = await prisma.categoriaPlano.upsert({
    where: { nome: 'Titular Standard' },
    create: {
      nome: 'Titular Standard',
      descricao: 'Plano padrão para sócios titulares',
      valorMensal: 150.00,
      diaVencimento: 10,
      permiteDescontoFolha: true,
      ativo: true,
    },
    update: {},
  });

  // Regras de dependentes para o plano base
  const regrasDependentes = [
    { categoriaPlanoId: planoBase.id, parentescoTipo: 'CONJUGE', idadeLimite: null, valorAdicional: 50.00, percentualDesconto: 0, obrigatorio: false },
    { categoriaPlanoId: planoBase.id, parentescoTipo: 'FILHO', idadeLimite: 21, valorAdicional: 30.00, percentualDesconto: 10, obrigatorio: false },
    { categoriaPlanoId: planoBase.id, parentescoTipo: 'ENTEADO', idadeLimite: 21, valorAdicional: 30.00, percentualDesconto: 10, obrigatorio: false },
    { categoriaPlanoId: planoBase.id, parentescoTipo: 'PAI', idadeLimite: null, valorAdicional: 40.00, percentualDesconto: 0, obrigatorio: false },
    { categoriaPlanoId: planoBase.id, parentescoTipo: 'MAE', idadeLimite: null, valorAdicional: 40.00, percentualDesconto: 0, obrigatorio: false },
    { categoriaPlanoId: planoBase.id, parentescoTipo: 'OUTRO', idadeLimite: 18, valorAdicional: 50.00, percentualDesconto: 0, obrigatorio: false },
  ];

  await Promise.all(
    regrasDependentes.map(r => prisma.regraDependente.upsert({
      where: { categoriaPlanoId_parentescoTipo: { categoriaPlanoId: planoBase.id, parentescoTipo: r.parentescoTipo } },
      create: r,
      update: r,
    }))
  );

  // Configuração do plano
  await prisma.configuracaoPlano.upsert({
    where: { categoriaPlanoId: planoBase.id },
    create: {
      categoriaPlanoId: planoBase.id,
      diaVencimento: 10,
      diasParaInadimplencia: 30,
      percentualMulta: 2.00,
      percentualJurosMensal: 1.00,
      percentualJurosDiario: 0.033,
      enviaLembreteAntecipado: true,
      diasLembreteAntecipado: [3],
      enviaLembreteVencimento: true,
      enviaLembreteAtraso: true,
      diasPrimeiroLembreteAtraso: 5,
      diasSegundoLembreteAtraso: 15,
    },
    update: {},
  });

  // ============================================================
  // FORMAS DE PAGAMENTO
  // ============================================================
  console.log('💳 Criando formas de pagamento...');

  const formasPagamento = [
    { codigo: 'BOLETO', descricao: 'Boleto Bancário', ativo: true, requerGateway: true },
    { codigo: 'PIX', descricao: 'PIX', ativo: true, requerGateway: true },
    { codigo: 'DINHEIRO', descricao: 'Dinheiro', ativo: true, requerGateway: false },
    { codigo: 'TRANSFERENCIA', descricao: 'Transferência Bancária', ativo: true, requerGateway: false },
    { codigo: 'FOLHA', descricao: 'Desconto em Folha', ativo: true, requerGateway: false },
    { codigo: 'CARTAO_CREDITO', descricao: 'Cartão de Crédito', ativo: true, requerGateway: true },
    { codigo: 'CARTAO_DEBITO', descricao: 'Cartão de Débito', ativo: true, requerGateway: true },
  ];

  await Promise.all(
    formasPagamento.map(f => prisma.formaPagamento.upsert({
      where: { codigo: f.codigo },
      create: f,
      update: f,
    }))
  );

  // ============================================================
  // GATEWAY MOCK (PARA TESTES)
  // ============================================================
  console.log('🔧 Criando gateway mock...');

  await prisma.gatewayPagamento.upsert({
    where: { nome: 'Mock Gateway' },
    create: {
      nome: 'Mock Gateway',
      provedor: 'MOCK',
      configuracaoCriptografada: {},
      ativo: true,
      homologacao: true,
    },
    update: {},
  });

  // ============================================================
  // TEMPLATES DE COBRANÇA
  // ============================================================
  console.log('📧 Criando templates de cobrança...');

  const templates = [
    {
      nome: 'Boleto - Email',
      canal: 'EMAIL',
      assunto: 'ARFPME - Boleto de Mensalidade - {{competencia}}',
      corpo: `Olá {{nome}},

Seu boleto referente à competência {{competencia}} está disponível.

Valor: {{valorTotal}}
Vencimento: {{dataVencimento}}

{{#if pixCopiaCola}}
Ou pague via PIX (Copia e Cola):
{{pixCopiaCola}}
{{/if}}

Acesse o portal do sócio para 2ª via e histórico.

Atenciosamente,
ARFPME`,
      variaveis: { nome: 'string', competencia: 'string', valorTotal: 'string', dataVencimento: 'string', pixCopiaCola: 'string' },
      ativo: true,
      padrao: true,
    },
    {
      nome: 'Boleto - WhatsApp',
      canal: 'WHATSAPP',
      assunto: null,
      corpo: `🏛️ *ARFPME - Cobrança de Mensalidade*

Olá {{nome}}! 

Seu boleto da competência *{{competencia}}* está disponível.

💰 *Valor:* {{valorTotal}}
📅 *Vencimento:* {{dataVencimento}}

{{#if pixCopiaCola}}
💡 *PIX Copia e Cola:*
{{pixCopiaCola}}
{{/if}}

🔗 Acesse o portal para 2ª via: {{portalUrl}}

Att,
ARFPME`,
      variaveis: { nome: 'string', competencia: 'string', valorTotal: 'string', dataVencimento: 'string', pixCopiaCola: 'string', portalUrl: 'string' },
      ativo: true,
      padrao: true,
    },
    {
      nome: 'Lembrete - Antes do Vencimento',
      canal: 'EMAIL',
      assunto: 'ARFPME - Lembrete: Vencimento em {{dias}} dias',
      corpo: `Olá {{nome}},

Lembramos que seu boleto da competência {{competencia}} vence em {{dias}} dia(s) ({{dataVencimento}}).

Valor: {{valorTotal}}

Evite juros e multas pagando em dia.

Atenciosamente,
ARFPME`,
      variaveis: { nome: 'string', competencia: 'string', dias: 'number', dataVencimento: 'string', valorTotal: 'string' },
      ativo: true,
      padrao: false,
    },
  ];

  await Promise.all(
    templates.map(t => prisma.templateCobranca.upsert({
      where: { nome: t.nome },
      create: t,
      update: t,
    }))
  );

  // ============================================================
  // CONFIGURAÇÕES DO SISTEMA
  // ============================================================
  console.log('⚙️ Criando configurações do sistema...');

  const configs = [
    { chave: 'sistema.nome', valor: 'ARFPME - Gestão de Associados', descricao: 'Nome do sistema', tipo: 'string', sensivel: false },
    { chave: 'sistema.cnpj', valor: '02.184.559/0001-44', descricao: 'CNPJ da associação', tipo: 'string', sensivel: false },
    { chave: 'sistema.fundacao', valor: '1997-08-14', descricao: 'Data de fundação', tipo: 'date', sensivel: false },
    { chave: 'cobranca.dias_para_inadimplencia', valor: 30, descricao: 'Dias de atraso para inadimplência', tipo: 'number', sensivel: false },
    { chave: 'cobranca.percentual_multa_padrao', valor: 2.00, descricao: '% multa padrão', tipo: 'number', sensivel: false },
    { chave: 'cobranca.percentual_juros_mensal_padrao', valor: 1.00, descricao: '% juros ao mês padrão', tipo: 'number', sensivel: false },
    { chave: 'cobranca.percentual_juros_diario_padrao', valor: 0.033, descricao: '% juros ao dia padrão', tipo: 'number', sensivel: false },
    { chave: 'cobranca.dias_lembrete_antecipado', valor: [3], descricao: 'Dias antes do vencimento para lembrete', tipo: 'array', sensivel: false },
    { chave: 'cobranca.dias_lembrete_atraso', valor: [5, 15], descricao: 'Dias após vencimento para lembrete', tipo: 'array', sensivel: false },
    { chave: 'dependente.idade_limite_filho', valor: 21, descricao: 'Idade limite para filho', tipo: 'number', sensivel: false },
    { chave: 'dependente.idade_limite_enteado', valor: 21, descricao: 'Idade limite para enteado', tipo: 'number', sensivel: false },
    { chave: 'dependente.alerta_antecedencia_dias', valor: 90, descricao: 'Dias antes do limite para alertar', tipo: 'number', sensivel: false },
    { chave: 'arquivo.tamanho_maximo_mb', valor: 10, descricao: 'Tamanho máximo upload (MB)', tipo: 'number', sensivel: false },
    { chave: 'arquivo.tipos_permitidos', valor: ['application/pdf', 'image/jpeg', 'image/png'], descricao: 'MIME types permitidos', tipo: 'array', sensivel: false },
    { chave: 'backup.schedule', valor: '0 2 * * *', descricao: 'Cron do backup diário', tipo: 'string', sensivel: false },
    { chave: 'backup.retencao_dias', valor: 30, descricao: 'Dias de retenção de backup', tipo: 'number', sensivel: false },
    { chave: 'lgpd.policy_version', valor: '1.0', descricao: 'Versão da política de privacidade', tipo: 'string', sensivel: false },
    { chave: 'lgpd.policy_url', valor: 'https://arfpme.org.br/politica-privacidade', descricao: 'URL da política de privacidade', tipo: 'string', sensivel: false },
    { chave: 'lgpd.contact_email', valor: 'dpo@arfpme.org.br', descricao: 'E-mail do DPO', tipo: 'string', sensivel: false },
  ];

  for (const config of configs) {
    await prisma.configuracao.upsert({
      where: { chave: config.chave },
      create: config,
      update: { valor: config.valor, descricao: config.descricao, tipo: config.tipo, sensivel: config.sensivel },
    });
  }

  // ============================================================
  // COMPETÊNCIA INICIAL
  // ============================================================
  console.log('📅 Criando competência inicial...');

  const now = new Date();
  const currentCompetence = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const [year, month] = currentCompetence.split('-').map(Number);
  const dueDay = 10;
  const lastDayOfMonth = new Date(year, month, 0).getDate();
  const dueDate = new Date(year, month - 1, Math.min(dueDay, lastDayOfMonth));

  await prisma.competencia.upsert({
    where: { ano_mes: { ano: year, mes: month } },
    create: {
      ano: year,
      mes: month,
      dataVencimento: dueDate,
      status: 'aberta',
    },
    update: {},
  });

  console.log('✅ Seed concluído com sucesso!');
  console.log(`
┌─────────────────────────────────────────────────────────────┐
│                    SEED CONCLUÍDO                           │
├─────────────────────────────────────────────────────────────┤
│  👤 Usuário Admin: admin@arfpme.org.br                      │
│  🔑 Senha: Senha@123                                        │
│  ⚠️  ALTERE A SENHA NO PRIMEIRO LOGIN!                      │
│                                                              │
│  📋 Perfis: ADMIN, FINANCEIRO, SECRETARIA, CONSULTA         │
│  👨‍👩‍👧‍👦 Parentescos: 6 tipos configurados                    │
│  💰 Plano Base: "Titular Standard" - R$ 150,00 (dia 10)     │
│  💳 Formas Pagamento: 7 tipos                                │
│  🔧 Gateway: Mock (testes)                                   │
│  📧 Templates: 3 (Email, WhatsApp, Lembrete)                │
│  ⚙️ Configurações: 18 chaves                                 │
└─────────────────────────────────────────────────────────────┘
  `);
}

main()
  .catch((e) => {
    console.error('❌ Erro no seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });