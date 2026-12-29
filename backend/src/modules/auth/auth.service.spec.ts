import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { createHash } from 'crypto';
import { AuthService } from './auth.service';

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

describe('AuthService', () => {
  let prisma: any;
  let jwtService: jest.Mocked<JwtService>;
  let configService: ConfigService;
  let twoFactorService: any;
  let service: AuthService;

  const baseUser = {
    id: 'user-1',
    email: 'admin@arfpme.org.br',
    nome: 'Admin',
    ativo: true,
    doisFatoresAtivo: false,
    perfis: [
      {
        perfil: {
          nome: 'Administrador',
          permissoes: [
            { permissao: { codigo: 'socio:read' } },
            { permissao: { codigo: 'socio:read' } },
            { permissao: { codigo: 'cobranca:create' } },
          ],
        },
      },
    ],
  };

  beforeEach(() => {
    prisma = {
      usuario: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        count: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      perfil: {
        findUnique: jest.fn(),
      },
      usuarioPerfil: {
        create: jest.fn(),
      },
      sessao: {
        create: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
      recuperacaoSenha: {
        create: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
      logAuditoria: {
        create: jest.fn(),
      },
      $transaction: jest.fn((ops: Promise<unknown>[]) => Promise.all(ops)),
    };

    jwtService = {
      sign: jest.fn((_payload: any, opts?: any) =>
        opts?.secret ? 'refresh-token-1' : 'access-token-1',
      ),
      verify: jest.fn(),
    } as unknown as jest.Mocked<JwtService>;

    configService = {
      get: jest.fn((key: string) => {
        if (key === 'jwt.refreshSecret') return 'test-refresh-secret-32-characters-min';
        if (key === 'jwt.refreshExpiresIn') return '7d';
        return undefined;
      }),
    } as unknown as ConfigService;

    twoFactorService = {
      hasTwoFactorEnabled: jest.fn().mockResolvedValue(false),
      verifyToken: jest.fn().mockResolvedValue(false),
    };

    service = new AuthService(prisma, jwtService, configService, twoFactorService);
  });

  it('returns flat deduplicated permissions and creates a single hashed session on login', async () => {
    const senhaHash = await argon2.hash('Senha@123');
    prisma.usuario.findUnique.mockResolvedValue({ ...baseUser, senhaHash });
    prisma.sessao.create.mockResolvedValue({ id: 'session-1' });

    const result = await service.login(
      { email: 'ADMIN@arfpme.org.br', password: 'Senha@123' },
      '127.0.0.1',
      'jest',
    );

    expect(result.user.permissions).toEqual(['socio:read', 'cobranca:create']);
    expect((result.user as any).senhaHash).toBeUndefined();
    expect(result.sessionId).toBe('session-1');
    expect(result.requires2FA).toBe(false);
    expect(prisma.sessao.create).toHaveBeenCalledTimes(1);
    expect(prisma.sessao.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        usuarioId: 'user-1',
        tokenHash: sha256('refresh-token-1'),
        ip: '127.0.0.1',
        userAgent: 'jest',
      }),
    });
  });

  it('matches and rotates refresh tokens via SHA-256 hash', async () => {
    const incomingRefresh = 'old-refresh-token';
    const hashedIncoming = sha256(incomingRefresh);
    jwtService.verify.mockReturnValue({ sub: 'user-1' } as any);
    prisma.sessao.findFirst.mockResolvedValue({
      id: 'session-1',
      usuarioId: 'user-1',
      tokenHash: hashedIncoming,
    });
    prisma.usuario.findUnique.mockResolvedValue(baseUser);
    jwtService.sign.mockImplementation((_p: any, opts?: any) =>
      opts?.secret ? 'new-refresh-token' : 'new-access-token',
    );

    const result = await service.refreshTokens({ refreshToken: incomingRefresh });

    expect(prisma.sessao.findFirst).toHaveBeenCalledWith({
      where: expect.objectContaining({
        usuarioId: 'user-1',
        tokenHash: hashedIncoming,
        revogada: false,
      }),
    });
    expect(prisma.sessao.update).toHaveBeenCalledWith({
      where: { id: 'session-1' },
      data: expect.objectContaining({
        tokenHash: sha256('new-refresh-token'),
      }),
    });
    expect(result).toEqual({
      accessToken: 'new-access-token',
      refreshToken: 'new-refresh-token',
    });
  });

  it('does not leak reset token in requestPasswordReset response and validates resetPassword by hash', async () => {
    prisma.usuario.findUnique.mockResolvedValue(baseUser);

    const response = await service.requestPasswordReset('admin@arfpme.org.br');
    expect(response).toEqual({ success: true });
    expect((response as any).token).toBeUndefined();

    const rawToken = 'a'.repeat(64);
    const tokenHash = sha256(rawToken);
    prisma.recuperacaoSenha.findFirst.mockResolvedValue({
      id: 'reset-1',
      usuarioId: 'user-1',
      tokenHash,
    });

    const resetResult = await service.resetPassword(rawToken, 'NovaSenha@123');
    expect(resetResult).toEqual({ success: true });
    expect(prisma.recuperacaoSenha.findFirst).toHaveBeenCalledWith({
      where: expect.objectContaining({
        tokenHash,
        usado: false,
      }),
    });
    expect(prisma.sessao.updateMany).toHaveBeenCalledWith({
      where: { usuarioId: 'user-1', revogada: false },
      data: { revogada: true },
    });
  });

  it('blocks public register once any user already exists', async () => {
    prisma.usuario.count.mockResolvedValue(1);
    await expect(
      service.register({
        email: 'new@arfpme.org.br',
        password: 'Senha@123',
        nome: 'Novo Usuário',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects logout and getProfile without authenticated user id', async () => {
    await expect(service.logout('')).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(service.getProfile('')).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
