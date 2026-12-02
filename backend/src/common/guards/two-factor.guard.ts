import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { SetMetadata } from '@nestjs/common';
import { PrismaService } from '../../shared/prisma/prisma.service';

export const REQUIRE_2FA_KEY = 'require2fa';
export const Require2FA = () => SetMetadata(REQUIRE_2FA_KEY, true);

@Injectable()
export class TwoFactorGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const require2fa = this.reflector.getAllAndOverride<boolean>(REQUIRE_2FA_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!require2fa) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('Usuário não autenticado');
    }

    // Check if user has 2FA enabled
    const totpSecret = await this.prisma.totpSecret.findUnique({
      where: { usuarioId: user.sub },
    });

    if (!totpSecret) {
      throw new ForbiddenException('Autenticação de dois fatores não configurada');
    }

    // Check if 2FA was verified in this session
    const twoFactorVerified = request.headers['x-2fa-verified'] === 'true';

    if (!twoFactorVerified) {
      throw new ForbiddenException('Código 2FA necessário');
    }

    return true;
  }
}