import { ConfigService } from '@nestjs/config';
import { ConflictException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import * as otplib from 'otplib';
import { TwoFactorService } from './two-factor.service';

describe('TwoFactorService', () => {
  const userId = 'user-1';
  let prisma: any;
  let configService: ConfigService;
  let service: TwoFactorService;

  beforeEach(() => {
    prisma = {
      usuario: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      totpSecret: {
        findUnique: jest.fn(),
        upsert: jest.fn(),
        delete: jest.fn(),
      },
      $transaction: jest.fn((ops: Promise<unknown>[]) => Promise.all(ops)),
    };

    configService = {
      get: jest.fn((key: string) => {
        if (key === 'jwt.secret') return 'test-jwt-secret-with-good-entropy-32ch';
        return undefined;
      }),
    } as unknown as ConfigService;

    service = new TwoFactorService(prisma, configService);
  });

  it('encrypts secret at rest and verifies genuine TOTP codes while rejecting arbitrary 6 digits', async () => {
    prisma.usuario.findUnique.mockResolvedValue({
      id: userId,
      email: 'admin@arfpme.org.br',
      doisFatoresAtivo: false,
    });
    prisma.totpSecret.upsert.mockImplementation(async ({ create }: any) => create);

    const { secret, qrCodeUrl } = await service.generateSecret(userId);
    expect(qrCodeUrl).toMatch(/^data:image\/png;base64,/);

    const saved = prisma.totpSecret.upsert.mock.calls[0][0].create.secretEncrypted;
    expect(saved).not.toBe(secret);
    expect(saved).not.toBe(Buffer.from(secret).toString('base64'));
    expect(saved.startsWith('v1:')).toBe(true);

    prisma.totpSecret.findUnique.mockResolvedValue({ usuarioId: userId, secretEncrypted: saved });

    const validCode = otplib.authenticator.generate(secret);
    const wrongCode = validCode === '000000' ? '111111' : '000000';

    expect(await service.verifyToken(userId, validCode)).toBe(true);
    expect(await service.verifyToken(userId, wrongCode)).toBe(false);
    expect(await service.verifyToken(userId, '12345')).toBe(false);
  });

  it('throws NotFoundException when generating secret for missing user', async () => {
    prisma.usuario.findUnique.mockResolvedValue(null);
    await expect(service.generateSecret('missing')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('throws ConflictException when 2FA is already enabled', async () => {
    prisma.usuario.findUnique.mockResolvedValue({ id: userId, doisFatoresAtivo: true });
    await expect(service.generateSecret(userId)).rejects.toBeInstanceOf(ConflictException);
  });

  it('enables and disables 2FA only with a valid TOTP token', async () => {
    prisma.usuario.findUnique.mockResolvedValue({
      id: userId,
      email: 'admin@arfpme.org.br',
      doisFatoresAtivo: false,
    });

    const { secret } = await service.generateSecret(userId);
    const saved = prisma.totpSecret.upsert.mock.calls[0][0].create.secretEncrypted;
    prisma.totpSecret.findUnique.mockResolvedValue({ usuarioId: userId, secretEncrypted: saved });

    const validCode = otplib.authenticator.generate(secret);
    const wrongCode = validCode === '000000' ? '111111' : '000000';

    await expect(service.verifyAndEnable(userId, wrongCode)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    await expect(service.verifyAndEnable(userId, validCode)).resolves.toEqual({
      success: true,
      message: '2FA ativado com sucesso',
    });
    expect(prisma.usuario.update).toHaveBeenCalledWith({
      where: { id: userId },
      data: { doisFatoresAtivo: true },
    });

    await expect(service.disable(userId, validCode)).resolves.toEqual({
      success: true,
      message: '2FA desativado',
    });
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
  });
});
