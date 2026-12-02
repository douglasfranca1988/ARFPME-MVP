import { Injectable, NotFoundException, BadRequestException, ConflictException, Logger } from '@nestjs/common';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { StorageService } from '../../shared/storage/storage.service';
import { PaginationParams, paginate } from '../../common/pipes/pagination.pipe';
import { CreateDependentDto, UpdateDependentDto, DependentFilterDto } from './dto';
import { formatCPF, isValidCPF, calculateAge, isNearAgeLimit } from '../../common/utils/validators';

@Injectable()
export class DependentsService {
  private readonly logger = new Logger(DependentsService.name);

  constructor(
    private prisma: PrismaService,
    private storage: StorageService,
  ) {}

  async create(socioId: string, createDto: CreateDependentDto, createdById: string) {
    // Verify socio exists
    const socio = await this.prisma.socio.findUnique({
      where: { id: socioId, ativo: true },
    });
    if (!socio) {
      throw new NotFoundException('Sócio não encontrado');
    }

    // Validate CPF if provided
    if (createDto.cpf) {
      const cleanCpf = createDto.cpf.replace(/\D/g, '');
      if (!isValidCPF(cleanCpf)) {
        throw new BadRequestException('CPF inválido');
      }

      const existing = await this.prisma.dependente.findUnique({
        where: { cpf: cleanCpf },
      });
      if (existing) {
        throw new ConflictException('CPF já cadastrado como dependente');
      }
    }

    // Check age limit for the parentesco type
    const ageLimit = this.getAgeLimit(createDto.parentescoTipo);
    const age = calculateAge(createDto.dataNascimento);
    if (ageLimit && age > ageLimit) {
      throw new BadRequestException(`Idade excede o limite de ${ageLimit} anos para ${createDto.parentescoTipo.toLowerCase()}`);
    }

    const dependente = await this.prisma.dependente.create({
      data: {
        socioId,
        nomeCompleto: createDto.nomeCompleto,
        cpf: createDto.cpf?.replace(/\D/g, ''),
        dataNascimento: new Date(createDto.dataNascimento),
        parentescoTipo: createDto.parentescoTipo,
        fotoUrl: createDto.fotoUrl,
        status: 'ATIVO',
        criadoPorId: createdById,
        atualizadoPorId: createdById,
      },
    });

    // Log audit
    await this.logAudit(createdById, 'CREATE', 'dependente', dependente.id, null, dependente);

    this.logger.log(`Dependente criado: ${dependente.nomeCompleto} para sócio ${socio.nomeCompleto}`);

    return this.formatResponse(dependente);
  }

  async findAll(socioId: string, filter: DependentFilterDto, pagination: PaginationParams) {
    const socio = await this.prisma.socio.findUnique({ where: { id: socioId } });
    if (!socio) throw new NotFoundException('Sócio não encontrado');

    const where: any = { socioId, ativo: true };

    if (filter.search) {
      where.OR = [
        { nomeCompleto: { contains: filter.search, mode: 'insensitive' } },
        { cpf: { contains: filter.search.replace(/\D/g, '') } },
      ];
    }

    if (filter.status) {
      where.status = filter.status;
    }

    if (filter.parentescoTipo) {
      where.parentescoTipo = filter.parentescoTipo;
    }

    const [data, total] = await Promise.all([
      this.prisma.dependente.findMany({
        where,
        orderBy: { dataNascimento: 'asc' },
        skip: (pagination.page - 1) * pagination.limit,
        take: pagination.limit,
      }),
      this.prisma.dependente.count({ where }),
    ]);

    return paginate(data.map((d) => this.formatResponse(d)), total, pagination.page, pagination.limit);
  }

  async findById(id: string) {
    const dependente = await this.prisma.dependente.findUnique({
      where: { id, ativo: true },
    });

    if (!dependente) {
      throw new NotFoundException('Dependente não encontrado');
    }

    return this.formatResponse(dependente);
  }

  async update(id: string, updateDto: UpdateDependentDto, updatedById: string) {
    const dependente = await this.findById(id);

    // Validate CPF if changing
    if (updateDto.cpf && updateDto.cpf !== dependente.cpf) {
      const cleanCpf = updateDto.cpf.replace(/\D/g, '');
      if (!isValidCPF(cleanCpf)) {
        throw new BadRequestException('CPF inválido');
      }
      const existing = await this.prisma.dependente.findUnique({ where: { cpf: cleanCpf } });
      if (existing) throw new ConflictException('CPF já cadastrado');
    }

    // Check age limit if changing parentesco or birth date
    if (updateDto.parentescoTipo || updateDto.dataNascimento) {
      const parentesco = updateDto.parentescoTipo || dependente.parentescoTipo;
      const birthDate = updateDto.dataNascimento ? new Date(updateDto.dataNascimento) : dependente.dataNascimento;
      const ageLimit = this.getAgeLimit(parentesco);
      const age = calculateAge(birthDate);
      if (ageLimit && age > ageLimit) {
        throw new BadRequestException(`Idade excede o limite de ${ageLimit} anos para ${parentesco.toLowerCase()}`);
      }
    }

    const updated = await this.prisma.dependente.update({
      where: { id },
      data: {
        nomeCompleto: updateDto.nomeCompleto,
        cpf: updateDto.cpf?.replace(/\D/g, ''),
        dataNascimento: updateDto.dataNascimento ? new Date(updateDto.dataNascimento) : undefined,
        parentescoTipo: updateDto.parentescoTipo,
        fotoUrl: updateDto.fotoUrl,
        status: updateDto.status,
        atualizadoPorId: updatedById,
      },
    });

    // Log audit
    await this.logAudit(updatedById, 'UPDATE', 'dependente', id, dependente, updated);

    this.logger.log(`Dependente atualizado: ${updated.nomeCompleto}`);

    return this.formatResponse(updated);
  }

  async updateStatus(id: string, status: string, motivo: string, updatedById: string) {
    const dependente = await this.findById(id);

    const updated = await this.prisma.dependente.update({
      where: { id },
      data: { status, atualizadoPorId: updatedById },
    });

    await this.prisma.historicoStatusDependente.create({
      data: {
        dependenteId: id,
        statusAnterior: dependente.status,
        statusNovo: status,
        motivo,
        alteradoPorId: updatedById,
      },
    });

    await this.logAudit(updatedById, 'STATUS_CHANGE', 'dependente', id, { status: dependente.status }, { status });

    return this.formatResponse(updated);
  }

  async uploadFoto(id: string, file: Express.Multer.File, updatedById: string) {
    const dependente = await this.findById(id);

    const upload = await this.storage.uploadFotoDependente(file, id);

    const updated = await this.prisma.dependente.update({
      where: { id },
      data: { fotoUrl: upload.url, atualizadoPorId: updatedById },
    });

    await this.logAudit(updatedById, 'UPDATE', 'dependente', id, { fotoUrl: dependente.fotoUrl }, { fotoUrl: upload.url });

    return this.formatResponse(updated);
  }

  async delete(id: string, deletedById: string) {
    const dependente = await this.findById(id);

    await this.prisma.dependente.update({
      where: { id },
      data: {
        ativo: false,
        deletadoEm: new Date(),
        status: 'INATIVO',
        atualizadoPorId: deletedById,
      },
    });

    await this.logAudit(deletedById, 'SOFT_DELETE', 'dependente', id, dependente, { deleted: true });

    this.logger.log(`Dependente excluído: ${dependente.nomeCompleto}`);

    return { success: true };
  }

  async checkAgeLimits(socioId: string) {
    const dependentes = await this.prisma.dependente.findMany({
      where: { socioId, ativo: true, status: 'ATIVO' },
    });

    const alerts = [];

    for (const dep of dependentes) {
      const ageLimit = this.getAgeLimit(dep.parentescoTipo);
      if (ageLimit) {
        const age = calculateAge(dep.dataNascimento);
        const yearsToLimit = ageLimit - age;

        if (yearsToLimit <= 2 && yearsToLimit >= 0) {
          alerts.push({
            dependenteId: dep.id,
            nome: dep.nomeCompleto,
            parentesco: dep.parentescoTipo,
            idade: age,
            idadeLimite: ageLimit,
            anosRestantes: yearsToLimit,
            alerta: yearsToLimit === 0 ? 'ATINGIU_LIMITE' : 'PROXIMO_LIMITE',
          });
        }
      }
    }

    return alerts;
  }

  private getAgeLimit(parentesco: string): number | null {
    // These would come from configuration in production
    const limits: Record<string, number> = {
      FILHO: 21,
      ENTEADO: 21,
      CONJUGE: null,
      PAI: null,
      MAE: null,
      OUTRO: null,
    };
    return limits[parentesco] ?? null;
  }

  private formatResponse(dependente: any) {
    const age = calculateAge(dependente.dataNascimento);
    const ageLimit = this.getAgeLimit(dependente.parentescoTipo);

    return {
      id: dependente.id,
      socioId: dependente.socioId,
      nomeCompleto: dependente.nomeCompleto,
      cpf: dependente.cpf ? formatCPF(dependente.cpf) : null,
      dataNascimento: dependente.dataNascimento,
      idade: age,
      parentescoTipo: dependente.parentescoTipo,
      fotoUrl: dependente.fotoUrl,
      status: dependente.status,
      idadeLimite: ageLimit,
      proximoDoLimite: ageLimit ? isNearAgeLimit(dependente.dataNascimento, ageLimit, 90) : false,
      criadoEm: dependente.criadoEm,
      atualizadoEm: dependente.atualizadoEm,
    };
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