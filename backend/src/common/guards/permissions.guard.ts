import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { PrismaService } from '../../shared/prisma/prisma.service';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('Usuário não autenticado');
    }

    // Get user's permissions through profiles
    const userPermissions = await this.getUserPermissions(user.sub);

    const hasPermission = requiredPermissions.every((permission) =>
      userPermissions.includes(permission),
    );

    if (!hasPermission) {
      throw new ForbiddenException(
        `Permissão negada. Necessário: ${requiredPermissions.join(', ')}`,
      );
    }

    return true;
  }

  private async getUserPermissions(userId: string): Promise<string[]> {
    const usuarioPerfis = await this.prisma.usuarioPerfil.findMany({
      where: { usuarioId: userId },
      include: {
        perfil: {
          include: {
            permissoes: {
              include: {
                permissao: true,
              },
            },
          },
        },
      },
    });

    const permissions = new Set<string>();
    for (const up of usuarioPerfis) {
      for (const pp of up.perfil.permissoes) {
        permissions.add(pp.permissao.codigo);
      }
    }

    return Array.from(permissions);
  }
}