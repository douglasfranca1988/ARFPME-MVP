import { randomBytes } from 'crypto';
import { Injectable, UnauthorizedException, ConflictException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { TwoFactorService } from './two-factor.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { JwtPayload } from './interfaces/jwt-payload.interface';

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

    // Find user
    const user = await this.prisma.usuario.findUnique({
      where: { email: email.toLowerCase() },
      include: {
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
      },
    });

    if (!user) {
      await this.logFailedLogin(email, ip, 'User not found');
      throw new UnauthorizedException('Credenciais inválidas');
    }

    if (!user.ativo) {
      await this.logFailedLogin(email, ip, 'User inactive');
      throw new UnauthorizedException('Usuário inativo');
    }

    // Verify password
    const isPasswordValid = await argon2.verify(user.senhaHash, password);
    if (!isPasswordValid) {
      await this.logFailedLogin(email, ip, 'Invalid password');
      throw new UnauthorizedException('Credenciais inválidas');
    }

    // Check 2FA
    const has2FA = await this.twoFactorService.hasTwoFactorEnabled(user.id);
    if (has2FA) {
      if (!twoFactorCode) {
        throw new UnauthorizedException('Código 2FA necessário');
      }
      const isValid2FA = await this.twoFactorService.verifyToken(user.id, twoFactorCode);
      if (!isValid2FA) {
        await this.logFailedLogin(email, ip, 'Invalid 2FA code');
        throw new UnauthorizedException('Código 2FA inválido');
      }
    }

    // Update last login
    await this.prisma.usuario.update({
      where: { id: user.id },
      data: { ultimoLogin: new Date() },
    });

    // Create session
    const session = await this.createSession(user.id, ip, userAgent);

    // Generate tokens
    const payload = this.createPayload(user);
    const accessToken = this.jwtService.sign(payload);
    const refreshToken = this.jwtService.sign(payload, {
      secret: this.configService.get('jwt.refreshSecret'),
      expiresIn: this.configService.get('jwt.refreshExpiresIn'),
    });

    // Store refresh token hash
    await this.storeRefreshToken(user.id, refreshToken);

    // Log successful login
    await this.logAudit(user.id, 'LOGIN', 'usuario', user.id, null, { ip, userAgent });

    return {
      user: this.sanitizeUser(user),
      accessToken,
      refreshToken,
      sessionId: session.id,
      requires2FA: has2FA && !twoFactorCode,
    };
  }

  async register(registerDto: RegisterDto) {
    const { email, password, nome, telefone } = registerDto;

    // Check if user exists
    const existing = await this.prisma.usuario.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (existing) {
      throw new ConflictException('E-mail já cadastrado');
    }

    // Hash password
    const senhaHash = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 2 ** 16,
      timeCost: 3,
      parallelism: 1,
    });

    // Create user
    const user = await this.prisma.usuario.create({
      data: {
        email: email.toLowerCase(),
        senhaHash,
        nome,
        telefone,
        ativo: true,
      },
    });

    // Assign default profile (will be set by admin later)
    // For now, just create the user

    this.logger.log(`New user registered: ${user.email}`);

    return this.sanitizeUser(user);
  }

  async refreshTokens(refreshTokenDto: RefreshTokenDto) {
    const { refreshToken } = refreshTokenDto;

    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.configService.get('jwt.refreshSecret'),
      }) as JwtPayload;

      // Verify refresh token exists and is valid
      const storedToken = await this.prisma.sessao.findFirst({
        where: {
          usuarioId: payload.sub,
          tokenHash: await argon2.hash(refreshToken),
          revogada: false,
          expiraEm: { gt: new Date() },
        },
      });

      if (!storedToken) {
        throw new UnauthorizedException('Refresh token inválido ou expirado');
      }

      // Get fresh user data
      const user = await this.prisma.usuario.findUnique({
        where: { id: payload.sub },
        include: {
          perfis: {
            include: {
              perfil: {
                include: {
                  permissoes: { include: { permissao: true } },
                },
              },
            },
          },
        },
      });

      if (!user || !user.ativo) {
        throw new UnauthorizedException('Usuário não encontrado ou inativo');
      }

      // Generate new tokens
      const newPayload = this.createPayload(user);
      const accessToken = this.jwtService.sign(newPayload);
      const newRefreshToken = this.jwtService.sign(newPayload, {
        secret: this.configService.get('jwt.refreshSecret'),
        expiresIn: this.configService.get('jwt.refreshExpiresIn'),
      });

      // Rotate refresh token
      await this.prisma.sessao.update({
        where: { id: storedToken.id },
        data: {
          tokenHash: await argon2.hash(newRefreshToken),
          expiraEm: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        },
      });

      return { accessToken, refreshToken: newRefreshToken };
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      throw new UnauthorizedException('Refresh token inválido');
    }
  }

  async logout(userId: string, sessionId?: string) {
    if (sessionId) {
      await this.prisma.sessao.update({
        where: { id: sessionId },
        data: { revogada: true },
      });
    } else {
      // Revoke all sessions
      await this.prisma.sessao.updateMany({
        where: { usuarioId: userId, revogada: false },
        data: { revogada: true },
      });
    }

    await this.logAudit(userId, 'LOGOUT', 'usuario', userId, null, {});
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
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

    // Revoke all sessions except current
    await this.prisma.sessao.updateMany({
      where: { usuarioId: userId, revogada: false },
      data: { revogada: true },
    });

    await this.logAudit(userId, 'PASSWORD_CHANGE', 'usuario', userId, null, {});
  }

  async requestPasswordReset(email: string) {
    const user = await this.prisma.usuario.findUnique({
      where: { email: email.toLowerCase() },
    });

    // Don't reveal if user exists
    if (!user) return { success: true };

    // Generate reset token
    const token = randomBytes(32).toString('hex');
    const tokenHash = await argon2.hash(token);

    await this.prisma.recuperacaoSenha.create({
      data: {
        usuarioId: user.id,
        tokenHash,
        expiraEm: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
      },
    });

    // TODO: Send email with reset link
    this.logger.log(`Password reset requested for ${email}`);

    return { success: true, token }; // In production, don't return token
  }

  async resetPassword(token: string, newPassword: string) {
    const reset = await this.prisma.recuperacaoSenha.findFirst({
      where: {
        tokenHash: { startsWith: token.substring(0, 10) }, // Partial match for lookup
        usado: false,
        expiraEm: { gt: new Date() },
      },
    });

    if (!reset) throw new UnauthorizedException('Token inválido ou expirado');

    const isValid = await argon2.verify(reset.tokenHash, token);
    if (!isValid) throw new UnauthorizedException('Token inválido');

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
        where: { usuarioId: reset.usuarioId },
        data: { revogada: true },
      }),
    ]);

    await this.logAudit(reset.usuarioId, 'PASSWORD_CHANGE', 'usuario', reset.usuarioId, null, {});

    return { success: true };
  }

  async validateUser(payload: JwtPayload) {
    const user = await this.prisma.usuario.findUnique({
      where: { id: payload.sub },
      include: {
        perfis: {
          include: {
            perfil: {
              include: {
                permissoes: { include: { permissao: true } },
              },
            },
          },
        },
      },
    });

    if (!user || !user.ativo) return null;

    return user;
  }

private createPayload(user: any): JwtPayload {
  const permissions = user.perfis.flatMap((up: any) =>
    up.perfil.permissoes.map((pp: any) => pp.permissao.codigo),
  ) as string[];   // ← adicionado

  return {
    sub: user.id,
    email: user.email,
    nome: user.nome,
    permissions: [...new Set<string>(permissions)],  // ← tipado
  };
}

  private async createSession(userId: string, ip?: string, userAgent?: string) {
    const token = randomBytes(32).toString('hex');
    const tokenHash = await argon2.hash(token);

    return this.prisma.sessao.create({
      data: {
        usuarioId: userId,
        tokenHash,
        ip,
        userAgent,
        expiraEm: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      },
    });
  }

  private async storeRefreshToken(userId: string, refreshToken: string) {
    const tokenHash = await argon2.hash(refreshToken);
    await this.prisma.sessao.create({
      data: {
        usuarioId: userId,
        tokenHash,
        expiraEm: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      },
    });
  }

  private sanitizeUser(user: any) {
    const { senhaHash, ...sanitized } = user;
    return sanitized;
  }

  private async logFailedLogin(email: string, ip?: string, reason?: string) {
    this.logger.warn(`Failed login for ${email} from ${ip}: ${reason}`);
  }

  private async logAudit(
    userId: string,
    action: string,
    entity: string,
    entityId: string,
    oldData: any,
    newData: any,
  ) {
    await this.prisma.logAuditoria.create({
      data: {
        usuarioId: userId,
        entidade: entity,
        entidadeId: entityId,
        acao: action as any,
        dadosAnteriores: oldData,
        dadosNovos: newData,
      },
    });
  }
}
