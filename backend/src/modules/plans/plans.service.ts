import { Injectable, NotFoundException, ConflictException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { Money } from '../../common/utils/money';
import { CreatePlanDto, UpdatePlanDto, PlanFilterDto, CreateDependentRuleDto, UpdateDependentRuleDto } from './dto';
import { PaginationParams, paginate } from '../../common/pipes/pagination.pipe';

@Injectable()
export class PlansService {
  private readonly logger = new Logger(PlansService.name);

  constructor(private prisma: PrismaService) {}

  async create(createDto: CreatePlanDto, createdById: string) {
    // Check name uniqueness
    const existing = await this.prisma.categoriaPlano.findUnique({
      where: { nome: createDto.nome },
    });
    if (existing) throw new ConflictException('Plano com este nome já existe');

    // Validate parent if provided
    if (createDto.categoriaPaiId) {
      const parent = await this.prisma.categoriaPlano.findUnique({
        where: { id: createDto.categoriaPaiId },
      });
      if (!parent) throw new BadRequestException('Plano pai não encontrado');
    }

    const plano = await this.prisma.categoriaPlano.create({
      data: {
        nome: createDto.nome,
        descricao: createDto.descricao,
        valorMensal: new Money(createDto.valorMensal).toPrisma(),
        diaVencimento: createDto.diaVencimento,
        permiteDescontoFolha: createDto.permiteDescontoFolha ?? false,
        ativo: true,
        categoriaPaiId: createDto.categoriaPaiId,
      },
      include: { regrasDependente: true, configuracoes: true },
    });

    // Create default config
    await this.prisma.configuracaoPlano.create({
      data: {
        categoriaPlanoId: plano.id,
        diaVencimento: createDto.diaVencimento,
        percentualMulta: 2.00,
        percentualJurosMensal: 1.00,
        percentualJurosDiario: 0.033,
      },
    });

    // Create dependent rules if provided
    if (createDto.regrasDependentes?.length) {
      for (const rule of createDto.regrasDependentes) {
        await this.prisma.regraDependente.create({
          data: {
            categoriaPlanoId: plano.id,
            ...rule,
          },
        });
      }
    }

    this.logger.log(`Plano criado: ${plano.nome}`);

    return this.formatResponse(plano);
  }

  async findAll(filter: PlanFilterDto, pagination: PaginationParams) {
    const where: any = {};

    if (filter.search) {
      where.nome = { contains: filter.search, mode: 'insensitive' };
    }

    if (filter.ativo !== undefined) {
      where.ativo = filter.ativo;
    }

    if (filter.permiteDescontoFolha !== undefined) {
      where.permiteDescontoFolha = filter.permiteDescontoFolha;
    }

    const [data, total] = await Promise.all([
      this.prisma.categoriaPlano.findMany({
        where,
        include: { regrasDependente: true, configuracoes: true },
        orderBy: { nome: 'asc' },
        skip: (pagination.page - 1) * pagination.limit,
        take: pagination.limit,
      }),
      this.prisma.categoriaPlano.count({ where }),
    ]);

    return paginate(data.map((p) => this.formatResponse(p)), total, pagination.page, pagination.limit);
  }

  async findById(id: string) {
    const plano = await this.prisma.categoriaPlano.findUnique({
      where: { id },
      include: { regrasDependente: true, configuracoes: true, regrasJurosMulta: true },
    });

    if (!plano) throw new NotFoundException('Plano não encontrado');

    return this.formatResponse(plano);
  }

  async update(id: string, updateDto: UpdatePlanDto, updatedById: string) {
    await this.findById(id);

    if (updateDto.nome) {
      const existing = await this.prisma.categoriaPlano.findFirst({
        where: { nome: updateDto.nome, id: { not: id } },
      });
      if (existing) throw new ConflictException('Plano com este nome já existe');
    }

    const plano = await this.prisma.categoriaPlano.update({
      where: { id },
      data: {
        nome: updateDto.nome,
        descricao: updateDto.descricao,
        valorMensal: updateDto.valorMensal ? new Money(updateDto.valorMensal).toPrisma() : undefined,
        diaVencimento: updateDto.diaVencimento,
        permiteDescontoFolha: updateDto.permiteDescontoFolha,
        ativo: updateDto.ativo,
        categoriaPaiId: updateDto.categoriaPaiId,
      },
      include: { regrasDependente: true, configuracoes: true },
    });

    this.logger.log(`Plano atualizado: ${plano.nome}`);

    return this.formatResponse(plano);
  }

  async delete(id: string) {
    await this.findById(id);

    // Check if plan is in use
    const inUse = await this.prisma.socio.count({ where: { categoriaPlanoId: id } });
    if (inUse > 0) {
      throw new BadRequestException('Não é possível excluir plano em uso por sócios');
    }

    await this.prisma.categoriaPlano.delete({ where: { id } });

    this.logger.log(`Plano excluído: ${id}`);

    return { success: true };
  }

  // Dependent rules
  async createDependentRule(planoId: string, createDto: CreateDependentRuleDto) {
    await this.findById(planoId);

    const existing = await this.prisma.regraDependente.findUnique({
      where: { categoriaPlanoId_parentescoTipo: { categoriaPlanoId: planoId, parentescoTipo: createDto.parentescoTipo } },
    });
    if (existing) throw new ConflictException('Regra para este parentesco já existe');

    const rule = await this.prisma.regraDependente.create({
      data: { categoriaPlanoId: planoId, ...createDto },
    });

    return rule;
  }

  async updateDependentRule(ruleId: string, updateDto: UpdateDependentRuleDto) {
    const rule = await this.prisma.regraDependente.update({
      where: { id: ruleId },
      data: updateDto,
    });
    return rule;
  }

  async deleteDependentRule(ruleId: string) {
    await this.prisma.regraDependente.delete({ where: { id: ruleId } });
    return { success: true };
  }

  // Plan configuration
  async updateConfig(planoId: string, config: any) {
    await this.findById(planoId);

    const updated = await this.prisma.configuracaoPlano.upsert({
      where: { categoriaPlanoId: planoId },
      create: { categoriaPlanoId: planoId, ...config },
      update: config,
    });

    return updated;
  }

  async getConfig(planoId: string) {
    await this.findById(planoId);

    const config = await this.prisma.configuracaoPlano.findUnique({
      where: { categoriaPlanoId: planoId },
    });

    return config || this.getDefaultConfig();
  }

  private getDefaultConfig() {
    return {
      diaVencimento: 10,
      diasParaInadimplencia: 30,
      percentualMulta: 2.0,
      percentualJurosMensal: 1.0,
      percentualJurosDiario: 0.033,
      enviaLembreteAntecipado: true,
      diasLembreteAntecipado: [3],
      enviaLembreteVencimento: true,
      enviaLembreteAtraso: true,
      diasPrimeiroLembreteAtraso: 5,
      diasSegundoLembreteAtraso: 15,
    };
  }

  private formatResponse(plano: any) {
    return {
      id: plano.id,
      nome: plano.nome,
      descricao: plano.descricao,
      valorMensal: new Money(plano.valorMensal).reais,
      diaVencimento: plano.diaVencimento,
      permiteDescontoFolha: plano.permiteDescontoFolha,
      ativo: plano.ativo,
      categoriaPaiId: plano.categoriaPaiId,
      regrasDependentes: plano.regrasDependente?.map((r: any) => ({
        id: r.id,
        parentescoTipo: r.parentescoTipo,
        idadeLimite: r.idadeLimite,
        valorAdicional: new Money(r.valorAdicional).reais,
        percentualDesconto: r.percentualDesconto ? new Money(r.percentualDesconto).reais : null,
        obrigatorio: r.obrigatorio,
      })) || [],
      configuracoes: plano.configuracoes ? {
        diaVencimento: plano.configuracoes.diaVencimento,
        diasParaInadimplencia: plano.configuracoes.diasParaInadimplencia,
        percentualMulta: new Money(plano.configuracoes.percentualMulta).reais,
        percentualJurosMensal: new Money(plano.configuracoes.percentualJurosMensal).reais,
        percentualJurosDiario: new Money(plano.configuracoes.percentualJurosDiario).reais,
        enviaLembreteAntecipado: plano.configuracoes.enviaLembreteAntecipado,
        diasLembreteAntecipado: plano.configuracoes.diasLembreteAntecipado,
        enviaLembreteVencimento: plano.configuracoes.enviaLembreteVencimento,
        enviaLembreteAtraso: plano.configuracoes.enviaLembreteAtraso,
        diasPrimeiroLembreteAtraso: plano.configuracoes.diasPrimeiroLembreteAtraso,
        diasSegundoLembreteAtraso: plano.configuracoes.diasSegundoLembreteAtraso,
      } : this.getDefaultConfig(),
      criadoEm: plano.criadoEm,
      atualizadoEm: plano.atualizadoEm,
    };
  }
}