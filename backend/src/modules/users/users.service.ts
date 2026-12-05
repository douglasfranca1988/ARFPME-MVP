import { Injectable, NotFoundException, ConflictException, Logger } from '@nestjs/common';
import { PrismaService } from '../../shared/prisma/prisma.service';
import * as argon2 from 'argon2';
import { PaginationParams, paginate } from '../../common/pipes/pagination.pipe';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(private prisma: PrismaService) {}

  async create(createUserDto: any, createdById: string) {
    const { email, password, nome, telefone, perfilIds } = createUserDto;

    const existing = await this.prisma.usuario.findUnique({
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
        criadoPorId: createdById,
      },
    });

    if (perfilIds?.length) {
      await this.prisma.usuarioPerfil.createMany({
        data: perfilIds.map((perfilId: string) => ({
          usuarioId: user.id,
          perfilId,
          atribuidoPorId: createdById,
        })),
      });
    }

    this.logger.log(`User created: ${user.email} by ${createdById}`);

    return this.sanitizeUser(user);
  }

  async findAll(filter: any, pagination: PaginationParams) {
    const where: any = {};

    if (filter.search) {
      where.OR = [
        { nome: { contains: filter.search, mode: 'insensitive' } },
        { email: { contains: filter.search, mode: 'insensitive' } },
      ];
    }

    if (filter.ativo !== undefined) {
      where.ativo = filter.ativo;
    }

    const [data, total] = await Promise.all([
      this.prisma.usuario.findMany({
        where,
        include: {
          perfis: {
            include: {
              perfil: {
                include: { permissoes: { include: { permissao: true } } },
              },
            },
          },
        },
        orderBy: { [pagination.sortBy]: pagination.sortOrder },
        skip: (pagination.page - 1) * pagination.limit,
        take: pagination.limit,
      }),
      this.prisma.usuario.count({ where }),
    ]);

    return paginate(data.map((u) => this.sanitizeUser(u)), total, pagination.page, pagination.limit);
  }

  async findProfiles() {
    return this.prisma.perfil.findMany({
      select: { id: true, nome: true, descricao: true },
      orderBy: { nome: 'asc' },
    });
  }

  async findById(id: string) {
    const user = await this.prisma.usuario.findUnique({
      where: { id },
      include: {
        perfis: {
          include: {
            perfil: {
              include: { permissoes: { include: { permissao: true } } },
            },
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    return this.sanitizeUser(user);
  }

  async update(id: string, updateUserDto: any, updatedById: string) {
    const { email, nome, telefone, ativo, perfilIds } = updateUserDto;

    await this.findById(id);

    if (email) {
      const existing = await this.prisma.usuario.findFirst({
        where: { email: email.toLowerCase(), id: { not: id } },
      });
      if (existing) {
        throw new ConflictException('E-mail já cadastrado');
      }
    }

    const user = await this.prisma.usuario.update({
      where: { id },
      data: {
        email: email?.toLowerCase(),
        nome,
        telefone,
        ativo,
        atualizadoPorId: updatedById,
      },
      include: {
        perfis: {
          include: {
            perfil: {
              include: { permissoes: { include: { permissao: true } } },
            },
          },
        },
      },
    });

    this.logger.log(`User updated: ${id} by ${updatedById}`);

    return this.sanitizeUser(user);
  }

  async delete(id: string, deletedById: string) {
    await this.findById(id);

    await this.prisma.usuario.update({
      where: { id },
      data: {
        ativo: false,
        deletadoEm: new Date(),
        atualizadoPorId: deletedById,
      },
    });

    await this.prisma.sessao.updateMany({
      where: { usuarioId: id, revogada: false },
      data: { revogada: true },
    });

    this.logger.log(`User deleted: ${id} by ${deletedById}`);

    return { success: true };
  }

  async assignProfile(userId: string, perfilId: string, assignedById: string) {
    await this.findById(userId);

    const existing = await this.prisma.usuarioPerfil.findUnique({
      where: { usuarioId_perfilId: { usuarioId: userId, perfilId } },
    });

    if (existing) {
      throw new ConflictException('Usuário já possui este perfil');
    }

    return this.prisma.usuarioPerfil.create({
      data: {
        usuarioId: userId,
        perfilId,
        atribuidoPorId: assignedById,
      },
    });
  }

  async removeProfile(userId: string, perfilId: string) {
    await this.findById(userId);

    await this.prisma.usuarioPerfil.delete({
      where: { usuarioId_perfilId: { usuarioId: userId, perfilId } },
    });

    return { success: true };
  }

  async getPermissions(userId: string): Promise<string[]> {
    const usuarioPerfis = await this.prisma.usuarioPerfil.findMany({
      where: { usuarioId: userId },
      include: {
        perfil: {
          include: {
            permissoes: { include: { permissao: true } },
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

  private sanitizeUser(user: any) {
    const { senhaHash, ...sanitized } = user;
    return sanitized;
  }
}