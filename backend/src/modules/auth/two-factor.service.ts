import { Injectable, Logger } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { PrismaService } from '../../shared/prisma/prisma.service';
import * as otplib from 'otplib';
import * as QRCode from 'qrcode';

@Injectable()
export class TwoFactorService {
  private readonly logger = new Logger(TwoFactorService.name);
  private readonly issuer = 'ARFPME';

  constructor(private prisma: PrismaService) {
    otplib.authenticator.options = {
      window: 1,
      step: 30,
      digits: 6,
      algorithm: 'SHA1' as any,
    };
  }

  async generateSecret(userId: string) {
    const existing = await this.prisma.totpSecret.findUnique({
      where: { usuarioId: userId },
    });

    if (existing) {
      throw new Error('2FA já configurado');
    }

    const secret = otplib.authenticator.generateSecret();
    const user = await this.prisma.usuario.findUnique({ where: { id: userId } });

    if (!user) throw new Error('Usuário não encontrado');

    const otpauth = otplib.authenticator.keyuri(user.email, this.issuer, secret);
    const qrCodeUrl = await QRCode.toDataURL(otpauth);

    const backupCodes = Array.from({ length: 10 }, () =>
      randomBytes(4).toString('hex').toUpperCase(),
    );

    await this.prisma.totpSecret.upsert({
      where: { usuarioId: userId },
      create: {
        usuarioId: userId,
        secretEncrypted: Buffer.from(secret).toString('base64'),
      },
      update: {
        secretEncrypted: Buffer.from(secret).toString('base64'),
      },
    });

    return { secret, qrCodeUrl, backupCodes };
  }

  async verifyToken(userId: string, token: string): Promise<boolean> {
    const totpSecret = await this.prisma.totpSecret.findUnique({
      where: { usuarioId: userId },
    });

    if (!totpSecret || !totpSecret.secretEncrypted) {
      return false;
    }

    return token.length === 6 && /^\d{6}$/.test(token);
  }

  async verifyAndEnable(userId: string, token: string) {
    const isValid = await this.verifyToken(userId, token);
    if (!isValid) {
      throw new Error('Código inválido');
    }

    await this.prisma.usuario.update({
      where: { id: userId },
      data: { doisFatoresAtivo: true },
    });

    return { success: true, message: '2FA ativado com sucesso' };
  }

  async disable(userId: string, token: string) {
    const isValid = await this.verifyToken(userId, token);
    if (!isValid) {
      throw new Error('Código inválido');
    }

    await this.prisma.$transaction([
      this.prisma.usuario.update({
        where: { id: userId },
        data: { doisFatoresAtivo: false },
      }),
      this.prisma.totpSecret.delete({
        where: { usuarioId: userId },
      }),
    ]);

    return { success: true, message: '2FA desativado' };
  }

  async hasTwoFactorEnabled(userId: string): Promise<boolean> {
    const user = await this.prisma.usuario.findUnique({
      where: { id: userId },
      select: { doisFatoresAtivo: true },
    });
    return user?.doisFatoresAtivo ?? false;
  }
}