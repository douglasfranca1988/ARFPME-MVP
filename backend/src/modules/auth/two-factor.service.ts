import {
  Injectable,
  ConflictException,
  NotFoundException,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';
import { PrismaService } from '../../shared/prisma/prisma.service';
import * as otplib from 'otplib';
import * as QRCode from 'qrcode';

const ENCRYPTION_VERSION = 'v1';

@Injectable()
export class TwoFactorService {
  private readonly logger = new Logger(TwoFactorService.name);
  private readonly issuer = 'ARFPME';
  private readonly encryptionKey: Buffer;

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {
    otplib.authenticator.options = {
      window: 1,
      step: 30,
      digits: 6,
      algorithm: 'sha1' as any,
    };

    const keySource =
      this.configService.get<string>('TWO_FACTOR_ENCRYPTION_KEY') ??
      this.configService.get<string>('jwt.secret') ??
      'development-2fa-key-change-me';

    this.encryptionKey = createHash('sha256').update(keySource).digest();
  }

  async generateSecret(userId: string) {
    const user = await this.prisma.usuario.findUnique({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    if (user.doisFatoresAtivo) {
      throw new ConflictException('2FA já ativado');
    }

    const secret = otplib.authenticator.generateSecret();
    const otpauth = otplib.authenticator.keyuri(user.email, this.issuer, secret);
    const qrCodeUrl = await QRCode.toDataURL(otpauth);
    const secretEncrypted = this.encryptSecret(secret);

    await this.prisma.totpSecret.upsert({
      where: { usuarioId: userId },
      create: {
        usuarioId: userId,
        secretEncrypted,
      },
      update: {
        secretEncrypted,
      },
    });

    return { secret, qrCodeUrl };
  }

  async verifyToken(userId: string, token: string): Promise<boolean> {
    if (typeof token !== 'string' || !/^\d{6}$/.test(token)) {
      return false;
    }

    const totpSecret = await this.prisma.totpSecret.findUnique({
      where: { usuarioId: userId },
    });

    if (!totpSecret || !totpSecret.secretEncrypted) {
      return false;
    }

    try {
      const secret = this.decryptSecret(totpSecret.secretEncrypted);
      return otplib.authenticator.check(token, secret);
    } catch (error) {
      this.logger.warn(`Failed to verify TOTP secret for user ${userId}: ${(error as Error).message}`);
      return false;
    }
  }

  async verifyAndEnable(userId: string, token: string) {
    const isValid = await this.verifyToken(userId, token);
    if (!isValid) {
      throw new UnauthorizedException('Código 2FA inválido');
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
      throw new UnauthorizedException('Código 2FA inválido');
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

  private encryptSecret(plaintext: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.encryptionKey, iv);
    const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();

    return [
      ENCRYPTION_VERSION,
      iv.toString('hex'),
      authTag.toString('hex'),
      encrypted.toString('hex'),
    ].join(':');
  }

  private decryptSecret(payload: string): string {
    const parts = payload.split(':');
    if (parts.length !== 4 || parts[0] !== ENCRYPTION_VERSION) {
      throw new Error('Formato de segredo TOTP inválido');
    }

    const [, ivHex, authTagHex, encryptedHex] = parts;
    const decipher = createDecipheriv(
      'aes-256-gcm',
      this.encryptionKey,
      Buffer.from(ivHex, 'hex'),
    );
    decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));

    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(encryptedHex, 'hex')),
      decipher.final(),
    ]);

    return decrypted.toString('utf8');
  }
}