import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes, timingSafeEqual } from 'crypto';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { TwoFactorService } from './two-factor.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { JwtPayload } from './interfaces/jwt-payload.interface';

const DEFAULT_REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;

const USER_WITH_PERMISSIONS_INCLUDE = {
  perfis: {
    include: {
      perfil: {
        include: {
          permissoes: {
            include: { permissao: true },
          },
        },
      },
    },
  },
};

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private twoFactorService: TwoFactorService,
  ) {}

  async login(loginDto: LoginDto, ip?: string, userAgent?: string) {
    const { email, password, twoFactorCode } = loginDto;

    const user = await this.prisma.usuario.findUnique({
      where: { email: email.toLowerCase() },
      include: USER_WITH_PERMISSIONS_INCLUDE,
    });

    if (!user) {
      throw new UnauthorizedException('Credenciais inválidas');
    }

    if (!user.ativo) {
      throw new UnauthorizedException('Usuário inativo');
    }

    const isPasswordValid = await argon2.verify(user.senhaHash, password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Credenciais inválidas');
    }

    const has2FA = await this.twoFactorService.hasTwoFactorEnabled(user.id);
    if (has2FA) {
      if (!twoFactorCode) {
        throw new UnauthorizedException('Código 2FA necessário');
      }
      const isValid2FA = await this.twoFactorService.verifyToken(user.id, twoFactorCode);
      if (!isValid2FA) {
        throw new UnauthorizedException('Código 2FA inválido');
      }
    }

    await this.prisma.usuario.update({
      where: { id: user.id },
      data: { ultimoLogin: new Date() },
    });

    const payload = this.createPayload(user);
    const accessToken = this.jwtService.sign(payload);
    const refreshToken = this.jwtService.sign(payload, {
      secret: this.configService.get('jwt.refreshSecret'),
      expiresIn: this.configService.get('jwt.refreshExpiresIn'),
    });

    const session = await this.createSession(user.id, refreshToken, ip, userAgent);

    await this.prisma.logAuditoria.create({
      data: {
        usuarioId: user.id,
        entidade: 'usuario',
        entidadeId: user.id,
        acao: 'LOGIN',
        dadosAnteriores: null,
        dadosNovos: { ip, userAgent },
      },
    });

    return {
      user: this.sanitizeUser(user),
      accessToken,
      refreshToken,
      sessionId: session.id,
      requires2FA: false,
    };
  }

  async register(registerDto: RegisterDto) {
    const userCount = await this.prisma.usuario.count();
    if (userCount > 0) {
      throw new ForbiddenException('Registro público desabilitado. Solicite ao administrador.');
    }

    const { email, password, nome, telefone } = registerDto;

    const existing = await this.prisma.usuario.findFirst({
      where: { email: email.toLowerCase() },
    });

    if (existing) {
      throw new ConflictException('E-mail já cadastrado');
    }

    const senhaHash = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 2 ** 16,
      timeCost: 3,
      parallelism: 1,
    });

    const user = await this.prisma.usuario.create({
      data: {
        email: email.toLowerCase(),
        senhaHash,
        nome,
        telefone,
        ativo: true,
      },
    });

    const adminProfile = await this.prisma.perfil.findUnique({
      where: { nome: 'Administrador' },
    });

    if (adminProfile) {
      await this.prisma.usuarioPerfil.create({
        data: {
          usuarioId: user.id,
          perfilId: adminProfile.id,
        },
      });
    }

    this.logger.log(`Bootstrap admin user registered: ${user.email}`);

    return this.getProfile(user.id);
  }

  async getProfile(userId: string) {
    if (!userId) {
      throw new UnauthorizedException('Usuário não autenticado');
    }

    const user = await this.prisma.usuario.findUnique({
      where: { id: userId },
      include: USER_WITH_PERMISSIONS_INCLUDE,
    });

    if (!user || !user.ativo) {
      throw new UnauthorizedException('Usuário não encontrado ou inativo');
    }

    return this.sanitizeUser(user);
  }

  async refreshTokens(refreshTokenDto: RefreshTokenDto) {
    const { refreshToken } = refreshTokenDto;

    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.configService.get('jwt.refreshSecret'),
      }) as JwtPayload;

      const tokenHash = this.hashToken(refreshToken);
      const storedToken = await this.prisma.sessao.findFirst({
        where: {
          usuarioId: payload.sub,
          tokenHash,
          revogada: false,
          expiraEm: { gt: new Date() },
        },
      });

      if (!storedToken || !this.hashesEqual(storedToken.tokenHash, tokenHash)) {
        throw new UnauthorizedException('Refresh token inválido ou expirado');
      }

      const user = await this.prisma.usuario.findUnique({
        where: { id: payload.sub },
        include: USER_WITH_PERMISSIONS_INCLUDE,
      });

      if (!user || !user.ativo) {
        throw new UnauthorizedException('Usuário não encontrado ou inativo');
      }

      const newPayload = this.createPayload(user);
      const accessToken = this.jwtService.sign(newPayload);
      const newRefreshToken = this.jwtService.sign(newPayload, {
        secret: this.configService.get('jwt.refreshSecret'),
        expiresIn: this.configService.get('jwt.refreshExpiresIn'),
      });

      await this.prisma.sessao.update({
        where: { id: storedToken.id },
        data: {
          tokenHash: this.hashToken(newRefreshToken),
          expiraEm: new Date(Date.now() + this.getRefreshTtlMs()),
        },
      });

      return { accessToken, refreshToken: newRefreshToken };
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      throw new UnauthorizedException('Refresh token inválido');
    }
  }

  async logout(userId: string) {
    if (!userId) {
      throw new UnauthorizedException('Usuário não autenticado');
    }

    await this.prisma.sessao.updateMany({
      where: { usuarioId: userId, revogada: false },
      data: { revogada: true },
    });

    await this.prisma.logAuditoria.create({
      data: {
        usuarioId: userId,
        entidade: 'usuario',
        entidadeId: userId,
        acao: 'LOGOUT',
        dadosAnteriores: null,
        dadosNovos: {},
      },
    });
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    if (!userId) {
      throw new UnauthorizedException('Usuário não autenticado');
    }

    const user = await this.prisma.usuario.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('Usuário não encontrado');

    const isValid = await argon2.verify(user.senhaHash, currentPassword);
    if (!isValid) throw new UnauthorizedException('Senha atual incorreta');

    const senhaHash = await argon2.hash(newPassword, {
      type: argon2.argon2id,
      memoryCost: 2 ** 16,
      timeCost: 3,
      parallelism: 1,
    });

    await this.prisma.usuario.update({
      where: { id: userId },
      data: { senhaHash },
    });

    await this.prisma.sessao.updateMany({
      where: { usuarioId: userId, revogada: false },
      data: { revogada: true },
    });

    await this.prisma.logAuditoria.create({
      data: {
        usuarioId: userId,
        entidade: 'usuario',
        entidadeId: userId,
        acao: 'PASSWORD_CHANGE',
        dadosAnteriores: null,
        dadosNovos: {},
      },
    });
  }

  async requestPasswordReset(email: string) {
    if (!email) return { success: true };

    const user = await this.prisma.usuario.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user || !user.ativo) return { success: true };

    const token = randomBytes(32).toString('hex');
    const tokenHash = this.hashToken(token);

    await this.prisma.$transaction([
      this.prisma.recuperacaoSenha.updateMany({
        where: { usuarioId: user.id, usado: false },
        data: { usado: true, usadoEm: new Date() },
      }),
      this.prisma.recuperacaoSenha.create({
        data: {
          usuarioId: user.id,
          tokenHash,
          expiraEm: new Date(Date.now() + PASSWORD_RESET_TTL_MS),
        },
      }),
    ]);

    this.logger.log(`Password reset requested for user ${user.id}`);

    // Never expose the raw reset token in the HTTP response.
    return { success: true };
  }

  async resetPassword(token: string, newPassword: string) {
    if (!token) {
      throw new UnauthorizedException('Token inválido ou expirado');
    }

    const tokenHash = this.hashToken(token);
    const reset = await this.prisma.recuperacaoSenha.findFirst({
      where: {
        tokenHash,
        usado: false,
        expiraEm: { gt: new Date() },
      },
    });

    if (!reset || !this.hashesEqual(reset.tokenHash, tokenHash)) {
      throw new UnauthorizedException('Token inválido ou expirado');
    }

    const senhaHash = await argon2.hash(newPassword, {
      type: argon2.argon2id,
      memoryCost: 2 ** 16,
      timeCost: 3,
      parallelism: 1,
    });

    await this.prisma.$transaction([
      this.prisma.usuario.update({
        where: { id: reset.usuarioId },
        data: { senhaHash },
      }),
      this.prisma.recuperacaoSenha.update({
        where: { id: reset.id },
        data: { usado: true, usadoEm: new Date() },
      }),
      this.prisma.sessao.updateMany({
        where: { usuarioId: reset.usuarioId, revogada: false },
        data: { revogada: true },
      }),
    ]);

    await this.prisma.logAuditoria.create({
      data: {
        usuarioId: reset.usuarioId,
        entidade: 'usuario',
        entidadeId: reset.usuarioId,
        acao: 'PASSWORD_CHANGE',
        dadosAnteriores: null,
        dadosNovos: {},
      },
    });

    return { success: true };
  }

  async validateUser(payload: JwtPayload) {
    const user = await this.prisma.usuario.findUnique({
      where: { id: payload.sub },
      include: USER_WITH_PERMISSIONS_INCLUDE,
    });

    if (!user || !user.ativo) return null;

    return user;
  }

  private createPayload(user: any): JwtPayload {
    return {
      sub: user.id,
      email: user.email,
      nome: user.nome,
      permissions: this.extractPermissions(user),
    };
  }

  private extractPermissions(user: any): string[] {
    if (!Array.isArray(user?.perfis)) {
      return [];
    }

    const permissions = user.perfis.flatMap((up: any) =>
      Array.isArray(up?.perfil?.permissoes)
        ? up.perfil.permissoes
            .map((pp: any) => pp?.permissao?.codigo)
            .filter((codigo: unknown): codigo is string => typeof codigo === 'string')
        : [],
    ) as string[];

    return [...new Set<string>(permissions)];
  }

  private async createSession(
    userId: string,
    refreshToken: string,
    ip?: string,
    userAgent?: string,
  ) {
    return this.prisma.sessao.create({
      data: {
        usuarioId: userId,
        tokenHash: this.hashToken(refreshToken),
        ip,
        userAgent,
        expiraEm: new Date(Date.now() + this.getRefreshTtlMs()),
      },
    });
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private hashesEqual(a: string, b: string): boolean {
    const bufA = Buffer.from(a, 'utf8');
    const bufB = Buffer.from(b, 'utf8');
    return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
  }

  private getRefreshTtlMs(): number {
    const raw = this.configService.get<string>('jwt.refreshExpiresIn');
    if (!raw || typeof raw !== 'string') return DEFAULT_REFRESH_TTL_MS;

    const match = raw.trim().match(/^(\d+)([smhd])$/i);
    if (!match) return DEFAULT_REFRESH_TTL_MS;

    const amount = Number(match[1]);
    const unit = match[2].toLowerCase();
    const multipliers: Record<string, number> = {
      s: 1000,
      m: 60 * 1000,
      h: 60 * 60 * 1000,
      d: 24 * 60 * 60 * 1000,
    };

    return amount * multipliers[unit];
  }

  private sanitizeUser(user: any) {
    const { senhaHash: _senhaHash, ...sanitized } = user;
    return {
      ...sanitized,
      permissions: this.extractPermissions(user),
    };
  }
}