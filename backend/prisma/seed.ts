import { PrismaClient, FormaPagamentoCodigo } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

const permissionResources = ['socio', 'dependente', 'plano', 'cobranca', 'pagamento', 'usuario', 'relatorio', 'lgpd'];
const actions = ['create', 'read', 'update', 'delete'];
const permissions = permissionResources.flatMap((recurso) =>
  actions.map((acao) => ({
    codigo: `${recurso}:${acao}`,
    descricao: `${acao} ${recurso}`,
    recurso,
    acao,
  })),
);

const profilePermissions: Record<string, string[]> = {
  Administrador: permissions.map(({ codigo }) => codigo),
  Financeiro: [
    'socio:read',
    'dependente:read',
    'plano:read',
    'cobranca:create',
    'cobranca:read',
    'cobranca:update',
    'pagamento:create',
    'pagamento:read',
    'relatorio:create',
    'relatorio:read',
  ],
  Secretaria: [
    'socio:create',
    'socio:read',
    'socio:update',
    'dependente:create',
    'dependente:read',
    'dependente:update',
    'dependente:delete',
    'plano:read',
    'cobranca:read',
    'relatorio:read',
    'lgpd:create',
    'lgpd:read',
  ],
  Consulta: permissionResources.map((resource) => `${resource}:read`),
};

const paymentMethods: Array<{ codigo: FormaPagamentoCodigo; descricao: string; requerGateway: boolean }> = [
  { codigo: 'BOLETO', descricao: 'Boleto bancário', requerGateway: true },
  { codigo: 'PIX', descricao: 'PIX', requerGateway: true },
  { codigo: 'DINHEIRO', descricao: 'Dinheiro', requerGateway: false },
  { codigo: 'TRANSFERENCIA', descricao: 'Transferência bancária', requerGateway: false },
  { codigo: 'FOLHA', descricao: 'Desconto em folha', requerGateway: false },
  { codigo: 'CARTAO_CREDITO', descricao: 'Cartão de crédito', requerGateway: true },
  { codigo: 'CARTAO_DEBITO', descricao: 'Cartão de débito', requerGateway: true },
];

async function seed() {
  const savedPermissions = await Promise.all(
    permissions.map((permission) =>
      prisma.permissao.upsert({
        where: { codigo: permission.codigo },
        update: permission,
        create: permission,
      }),
    ),
  );
  const permissionIds = new Map(savedPermissions.map(({ codigo, id }) => [codigo, id]));

  for (const [nome, codes] of Object.entries(profilePermissions)) {
    const profile = await prisma.perfil.upsert({
      where: { nome },
      update: { sistema: true },
      create: { nome, sistema: true },
    });

    await prisma.perfilPermissao.createMany({
      data: codes.map((codigo) => ({ perfilId: profile.id, permissaoId: permissionIds.get(codigo)! })),
      skipDuplicates: true,
    });
  }

  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@arfpme.org.br';
  const existingAdmin = await prisma.usuario.findUnique({ where: { email: adminEmail } });
  const admin = existingAdmin ?? await prisma.usuario.create({
    data: {
      email: adminEmail,
      nome: 'Administrador ARFPME',
      senhaHash: await argon2.hash(process.env.SEED_ADMIN_PASSWORD ?? 'Senha@123', {
        type: argon2.argon2id,
      }),
      ativo: true,
    },
  });
  const adminProfile = await prisma.perfil.findUniqueOrThrow({ where: { nome: 'Administrador' } });

  await prisma.usuarioPerfil.upsert({
    where: { usuarioId_perfilId: { usuarioId: admin.id, perfilId: adminProfile.id } },
    update: {},
    create: { usuarioId: admin.id, perfilId: adminProfile.id },
  });

  await Promise.all(
    paymentMethods.map((method) =>
      prisma.formaPagamento.upsert({
        where: { codigo: method.codigo },
        update: { descricao: method.descricao, requerGateway: method.requerGateway },
        create: method,
      }),
    ),
  );

  console.log(`Seed concluído para ${adminEmail}`);
}

seed()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());