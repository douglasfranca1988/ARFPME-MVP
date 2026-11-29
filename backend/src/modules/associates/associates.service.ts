import { Injectable, NotFoundException, ConflictException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { StorageService } from '../../shared/storage/storage.service';
import { QueueService } from '../../shared/queue/queue.service';
import { PaginationParams, paginate } from '../../common/pipes/pagination.pipe';
import { CreateAssociateDto, UpdateAssociateDto, AssociateFilterDto, UpdateStatusDto, UpdateDescontoFolhaDto } from './dto';
import { Money } from '../../common/utils/money';
import { formatCPF, isValidCPF, calculateAge, isNearAgeLimit } from '../../common/utils/validators';

@Injectable()
export class AssociatesService {
  private readonly logger = new Logger(AssociatesService.name);

  constructor(
    private prisma: PrismaService,
    private storage: StorageService,
    private queue: QueueService,
  ) {}

  async create(createDto: CreateAssociateDto, createdById: string) {
    // Validate CPF
    const cleanCpf = createDto.cpf.replace(/\D/g, '');
    if (!isValidCPF(cleanCpf)) {
      throw new BadRequestException('CPF inválido');
    }

    // Check CPF uniqueness
    const existingCpf = await this.prisma.socio.findUnique({
      where: { cpf: cleanCpf },
    });
    if (existingCpf) {
      throw new ConflictException('CPF já cadastrado');
    }

    // Check email uniqueness if provided
    if (createDto.email) {
      const existingEmail = await this.prisma.socio.findUnique({
        where: { email: createDto.email.toLowerCase() },
      });
      if (existingEmail) {
        throw new ConflictException('E-mail já cadastrado');
      }
    }

    // Validate plano
    const plano = await this.prisma.categoriaPlano.findUnique({
      where: { id: createDto.categoriaPlanoId },
    });
    if (!plano || !plano.ativo) {
      throw new BadRequestException('Plano inválido ou inativo');
    }

    // Create endereco
    const endereco = await this.prisma.endereco.create({
      data: createDto.endereco,
    });

    // Create vinculo PM if provided
    let vinculoPmId: string | undefined;
    if (createDto.vinculoPm) {
      const vinculo = await this.prisma.vinculoPM.create({
        data: createDto.vinculoPm,
      });
      vinculoPmId = vinculo.id;
    }

    // Generate matricula
    const lastSocio = await this.prisma.socio.findFirst({
      orderBy: { numeroMatricula: 'desc' },
      select: { numeroMatricula: true },
    });
    const numeroMatricula = this.generateMatricula(lastSocio?.numeroMatricula);

    // Create socio
    const socio = await this.prisma.socio.create({
      data: {
        numeroMatricula,
        nomeCompleto: createDto.nomeCompleto,
        cpf: cleanCpf,
        rg: createDto.rg,
        dataNascimento: new Date(createDto.dataNascimento),
        sexo: createDto.sexo,
        estadoCivil: createDto.estadoCivil,
        telefone: createDto.telefone,
        whatsapp: createDto.whatsapp,
        email: createDto.email?.toLowerCase(),
        dataAdmissao: new Date(createDto.dataAdmissao),
        categoria: createDto.categoria,
        status: 'ATIVO',
        observacoes: createDto.observacoes,
        enderecoId: endereco.id,
        vinculoPmId,
        categoriaPlanoId: createDto.categoriaPlanoId,
        criadoPorId: createdById,
        atualizadoPorId: createdById,
      },
      include: this.getIncludeOptions(),
    });

    // Handle desconto em folha if provided
    if (createDto.autorizaDescontoFolha) {
      await this.createAutorizacaoDescontoFolha(socio.id, createDto.autorizacaoDescontoFolha, createdById);
    }

    // Log audit
    await this.logAudit(createdById, 'CREATE', 'socio', socio.id, null, socio);

    this.logger.log(`Sócio criado: ${socio.nomeCompleto} (${socio.numeroMatricula})`);

    return this.formatResponse(socio);
  }

  async findAll(filter: AssociateFilterDto, pagination: PaginationParams) {
    const where: any = { ativo: true };

    if (filter.search) {
      where.OR = [
        { nomeCompleto: { contains: filter.search, mode: 'insensitive' } },
        { cpf: { contains: filter.search.replace(/\D/g, '') } },
        { numeroMatricula: { contains: filter.search } },
        { email: { contains: filter.search, mode: 'insensitive' } },
      ];
    }

    if (filter.status) {
      where.status = filter.status;
    }

    if (filter.categoria) {
      where.categoria = filter.categoria;
    }

    if (filter.descontoFolha !== undefined) {
      if (filter.descontoFolha === 'SIM') {
        where.autorizacaoDescontoFolha = { ativo: true };
      } else if (filter.descontoFolha === 'NAO') {
        where.autorizacaoDescontoFolha = { ativo: false };
      }
    }

    if (filter.postoGraduacao) {
      where.vinculoPm = { postoGraduacao: { contains: filter.postoGraduacao, mode: 'insensitive' } };
    }

    if (filter.lotacaoUnidade) {
      where.vinculoPm = { lotacaoUnidade: { contains: filter.lotacaoUnidade, mode: 'insensitive' } };
    }

    const [data, total] = await Promise.all([
      this.prisma.socio.findMany({
        where,
        include: this.getIncludeOptions(),
        orderBy: { [pagination.sortBy]: pagination.sortOrder },
        skip: (pagination.page - 1) * pagination.limit,
        take: pagination.limit,
      }),
      this.prisma.socio.count({ where }),
    ]);

    return paginate(data.map((s) => this.formatResponse(s)), total, pagination.page, pagination.limit);
  }

  async findById(id: string) {
    const socio = await this.prisma.socio.findUnique({
      where: { id },
      include: this.getIncludeOptions(),
    });

    if (!socio || !socio.ativo) {
      throw new NotFoundException('Sócio não encontrado');
    }

    return this.formatResponse(socio);
  }

  async update(id: string, updateDto: UpdateAssociateDto, updatedById: string) {
    const socio = await this.findById(id);

    // Check CPF uniqueness if changing
    if (updateDto.cpf && updateDto.cpf !== socio.cpf) {
      const cleanCpf = updateDto.cpf.replace(/\D/g, '');
      if (!isValidCPF(cleanCpf)) {
        throw new BadRequestException('CPF inválido');
      }
      const existing = await this.prisma.socio.findUnique({ where: { cpf: cleanCpf } });
      if (existing) throw new ConflictException('CPF já cadastrado');
    }

    // Check email uniqueness if changing
    if (updateDto.email && updateDto.email !== socio.email) {
      const existing = await this.prisma.socio.findUnique({
        where: { email: updateDto.email.toLowerCase() },
      });
      if (existing) throw new ConflictException('E-mail já cadastrado');
    }

    // Update endereco if provided
    let enderecoId = socio.enderecoId;
    if (updateDto.endereco) {
      await this.prisma.endereco.update({
        where: { id: socio.enderecoId },
        data: updateDto.endereco,
      });
    }

    // Update vinculo PM if provided
    let vinculoPmId = socio.vinculoPmId;
    if (updateDto.vinculoPm) {
      if (socio.vinculoPmId) {
        await this.prisma.vinculoPM.update({
          where: { id: socio.vinculoPmId },
          data: updateDto.vinculoPm,
        });
      } else {
        const vinculo = await this.prisma.vinculoPM.create({
          data: updateDto.vinculoPm,
        });
        vinculoPmId = vinculo.id;
      }
    }

    // Update socio
    const updated = await this.prisma.socio.update({
      where: { id },
      data: {
        nomeCompleto: updateDto.nomeCompleto,
        cpf: updateDto.cpf?.replace(/\D/g, ''),
        rg: updateDto.rg,
        dataNascimento: updateDto.dataNascimento ? new Date(updateDto.dataNascimento) : undefined,
        sexo: updateDto.sexo,
        estadoCivil: updateDto.estadoCivil,
        telefone: updateDto.telefone,
        whatsapp: updateDto.whatsapp,
        email: updateDto.email?.toLowerCase(),
        dataAdmissao: updateDto.dataAdmissao ? new Date(updateDto.dataAdmissao) : undefined,
        categoria: updateDto.categoria,
        observacoes: updateDto.observacoes,
        fotoUrl: updateDto.fotoUrl,
        categoriaPlanoId: updateDto.categoriaPlanoId,
        enderecoId,
        vinculoPmId,
        atualizadoPorId: updatedById,
      },
      include: this.getIncludeOptions(),
    });

    // Log audit
    await this.logAudit(updatedById, 'UPDATE', 'socio', id, socio, updated);

    this.logger.log(`Sócio atualizado: ${updated.nomeCompleto}`);

    return this.formatResponse(updated);
  }

  async updateStatus(id: string, statusDto: UpdateStatusDto, updatedById: string) {
    const socio = await this.findById(id);

    const oldStatus = socio.status;
    const newStatus = statusDto.status;

    if (oldStatus === newStatus) {
      return this.formatResponse(socio);
    }

    // Update socio status
    const updated = await this.prisma.socio.update({
      where: { id },
      data: { status: newStatus, atualizadoPorId: updatedById },
      include: this.getIncludeOptions(),
    });

    // Create history
    await this.prisma.historicoStatusSocio.create({
      data: {
        socioId: id,
        statusAnterior: oldStatus,
        statusNovo: newStatus,
        motivo: statusDto.motivo,
        alteradoPorId: updatedById,
      },
    });

    // Log audit
    await this.logAudit(updatedById, 'STATUS_CHANGE', 'socio', id, { status: oldStatus }, { status: newStatus });

    // Update dependentes status if socio becomes inadimplente
    if (newStatus === 'INADIMPLENTE') {
      await this.prisma.dependente.updateMany({
        where: { socioId: id, ativo: true },
        data: { status: 'INATIVO' },
      });
    }

    this.logger.log(`Status do sócio alterado: ${socio.nomeCompleto} - ${oldStatus} -> ${newStatus}`);

    return this.formatResponse(updated);
  }

  async updateDescontoFolha(id: string, dto: UpdateDescontoFolhaDto, updatedById: string) {
    const socio = await this.findById(id);

    const currentAuth = socio.autorizacaoDescontoFolha;
    const oldValue = currentAuth?.ativo ?? false;
    const newValue = dto.autorizaDescontoFolha;

    if (oldValue === newValue && !dto.matriculaDesconto && !dto.dataAutorizacao && !dto.termoArquivo) {
      return this.formatResponse(socio);
    }

    if (newValue) {
      // Validate required fields
      if (!dto.matriculaDesconto || !dto.dataAutorizacao || !dto.termoArquivo) {
        throw new BadRequestException('Para autorizar desconto em folha, informe: matrícula, data e termo assinado');
      }

      await this.prisma.autorizacaoDescontoFolha.upsert({
        where: { socioId: id },
        create: {
          socioId: id,
          ativo: true,
          matriculaDesconto: dto.matriculaDesconto,
          dataAutorizacao: new Date(dto.dataAutorizacao),
          termoArquivoUrl: dto.termoArquivo.url,
          termoArquivoNome: dto.termoArquivo.nome,
          criadoPorId: updatedById,
          atualizadoPorId: updatedById,
        },
        update: {
          ativo: true,
          matriculaDesconto: dto.matriculaDesconto,
          dataAutorizacao: new Date(dto.dataAutorizacao),
          termoArquivoUrl: dto.termoArquivo.url,
          termoArquivoNome: dto.termoArquivo.nome,
          atualizadoPorId: updatedById,
        },
      });
    } else {
      // Disable
      await this.prisma.autorizacaoDescontoFolha.update({
        where: { socioId: id },
        data: { ativo: false, atualizadoPorId: updatedById },
      });
    }

    // Create history
    await this.prisma.historicoDescontoFolha.create({
      data: {
        socioId: id,
        autorizacaoAnterior: oldValue,
        autorizacaoNova: newValue,
        motivo: dto.motivo,
        alteradoPorId: updatedById,
      },
    });

    // Log audit
    await this.logAudit(
      updatedById,
      'DESCONTO_FOLHA_CHANGE',
      'socio',
      id,
      { autorizaDescontoFolha: oldValue },
      { autorizaDescontoFolha: newValue },
    );

    this.logger.log(`Desconto em folha alterado: ${socio.nomeCompleto} - ${oldValue} -> ${newValue}`);

    // Return updated socio
    return this.findById(id);
  }

  async uploadFoto(id: string, file: Express.Multer.File, updatedById: string) {
    const socio = await this.findById(id);

    const upload = await this.storage.uploadFotoSocio(file, id);

    const updated = await this.prisma.socio.update({
      where: { id },
      data: { fotoUrl: upload.url, atualizadoPorId: updatedById },
      include: this.getIncludeOptions(),
    });

    await this.logAudit(updatedById, 'UPDATE', 'socio', id, { fotoUrl: socio.fotoUrl }, { fotoUrl: upload.url });

    return this.formatResponse(updated);
  }

  async uploadTermoAutorizacao(id: string, file: Express.Multer.File, updatedById: string) {
    const socio = await this.findById(id);

    const upload = await this.storage.uploadTermoAutorizacao(file, id);

    await this.prisma.autorizacaoDescontoFolha.update({
      where: { socioId: id },
      data: {
        termoArquivoUrl: upload.url,
        termoArquivoNome: upload.key,
        atualizadoPorId: updatedById,
      },
    });

    await this.logAudit(updatedById, 'UPDATE', 'autorizacao_desconto_folha', id, 
      { termoArquivoUrl: socio.autorizacaoDescontoFolha?.termoArquivoUrl },
      { termoArquivoUrl: upload.url }
    );

    return { success: true, url: upload.url };
  }

  async delete(id: string, deletedById: string) {
    const socio = await this.findById(id);

    // Check for active cobranças
    const activeCobrancas = await this.prisma.cobranca.count({
      where: { socioId: id, status: { in: ['PENDENTE', 'VENCIDA', 'DESCONTO_FOLHA'] } },
    });

    if (activeCobrancas > 0) {
      throw new BadRequestException('Não é possível excluir sócio com cobranças pendentes');
    }

    // Soft delete
    await this.prisma.socio.update({
      where: { id },
      data: {
        ativo: false,
        deletadoEm: new Date(),
        status: 'CANCELADO',
        atualizadoPorId: deletedById,
      },
    });

    // Soft delete dependentes
    await this.prisma.dependente.updateMany({
      where: { socioId: id, ativo: true },
      data: { ativo: false, deletadoEm: new Date(), status: 'REMOVIDO_LIMITE_IDADE' },
    });

    await this.logAudit(deletedById, 'SOFT_DELETE', 'socio', id, socio, { deleted: true });

    this.logger.log(`Sócio excluído: ${socio.nomeCompleto}`);

    return { success: true };
  }

  async getDependentes(socioId: string) {
    await this.findById(socioId);

    const dependentes = await this.prisma.dependente.findMany({
      where: { socioId, ativo: true },
      orderBy: { dataNascimento: 'asc' },
    });

    return dependentes.map((d) => this.formatDependente(d));
  }

  async getCobrancas(socioId: string, filter: any, pagination: PaginationParams) {
    await this.findById(socioId);

    const where: any = { socioId };
    if (filter.status) where.status = filter.status;
    if (filter.competenciaId) where.competenciaId = filter.competenciaId;

    const [data, total] = await Promise.all([
      this.prisma.cobranca.findMany({
        where,
        include: { competencia: true, categoriaPlano: true },
        orderBy: { dataVencimento: 'desc' },
        skip: (pagination.page - 1) * pagination.limit,
        take: pagination.limit,
      }),
      this.prisma.cobranca.count({ where }),
    ]);

    return paginate(data, total, pagination.page, pagination.limit);
  }

  async getDashboardStats() {
    const [
      totalSocios,
      totalAtivos,
      totalInadimplentes,
      totalDependentes,
      totalDescontoFolha,
      valorAReceber,
      valorRecebidoMes,
    ] = await Promise.all([
      this.prisma.socio.count({ where: { ativo: true } }),
      this.prisma.socio.count({ where: { ativo: true, status: 'ATIVO' } }),
      this.prisma.socio.count({ where: { ativo: true, status: 'INADIMPLENTE' } }),
      this.prisma.dependente.count({ where: { ativo: true, status: 'ATIVO' } }),
      this.prisma.socio.count({
        where: {
          ativo: true,
          autorizacaoDescontoFolha: { ativo: true },
        },
      }),
      this.prisma.cobranca.aggregate({
        where: { status: { in: ['PENDENTE', 'VENCIDA'] }, dataVencimento: { lte: new Date() } },
        _sum: { valorTotal: true },
      }),
      this.prisma.pagamento.aggregate({
        where: {
          status: 'CONFIRMADO',
          dataPagamento: { gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) },
        },
        _sum: { valorLiquido: true },
      }),
    ]);

    const inadimplenciaPercentual = totalAtivos > 0 ? (totalInadimplentes / totalAtivos) * 100 : 0;

    return {
      totalSocios,
      totalAtivos,
      totalInadimplentes,
      totalDependentes,
      totalDescontoFolha,
      inadimplenciaPercentual: Math.round(inadimplenciaPercentual * 100) / 100,
      valorAReceber: valorAReceber._sum.valorTotal || 0,
      valorRecebidoMes: valorRecebidoMes._sum.valorLiquido || 0,
    };
  }

  private getIncludeOptions() {
    return {
      endereco: true,
      vinculoPm: true,
      categoriaPlano: true,
      autorizacaoDescontoFolha: true,
      dependentes: { where: { ativo: true }, orderBy: { dataNascimento: 'asc' } },
      _count: { select: { dependentes: { where: { ativo: true } } } },
    };
  }

  private formatResponse(socio: any) {
    const dependentesAtivos = socio.dependentes?.filter((d: any) => d.ativo && d.status === 'ATIVO') || [];

    return {
      id: socio.id,
      numeroMatricula: socio.numeroMatricula,
      nomeCompleto: socio.nomeCompleto,
      cpf: formatCPF(socio.cpf),
      rg: socio.rg,
      dataNascimento: socio.dataNascimento,
      idade: calculateAge(socio.dataNascimento),
      sexo: socio.sexo,
      estadoCivil: socio.estadoCivil,
      fotoUrl: socio.fotoUrl,
      telefone: socio.telefone,
      whatsapp: socio.whatsapp,
      email: socio.email,
      dataAdmissao: socio.dataAdmissao,
      categoria: socio.categoria,
      status: socio.status,
      observacoes: socio.observacoes,
      endereco: socio.endereco,
      vinculoPm: socio.vinculoPm,
      categoriaPlano: socio.categoriaPlano,
      autorizacaoDescontoFolha: socio.autorizacaoDescontoFolha
        ? {
            ativo: socio.autorizacaoDescontoFolha.ativo,
            matriculaDesconto: socio.autorizacaoDescontoFolha.matriculaDesconto,
            dataAutorizacao: socio.autorizacaoDescontoFolha.dataAutorizacao,
            termoArquivoUrl: socio.autorizacaoDescontoFolha.termoArquivoUrl,
          }
        : null,
      dependentes: dependentesAtivos.map((d: any) => this.formatDependente(d)),
      qtdDependentes: dependentesAtivos.length,
      criadoEm: socio.criadoEm,
      atualizadoEm: socio.atualizadoEm,
    };
  }

  private formatDependente(dependente: any) {
    return {
      id: dependente.id,
      nomeCompleto: dependente.nomeCompleto,
      cpf: dependente.cpf ? formatCPF(dependente.cpf) : null,
      dataNascimento: dependente.dataNascimento,
      idade: calculateAge(dependente.dataNascimento),
      parentescoTipo: dependente.parentescoTipo,
      fotoUrl: dependente.fotoUrl,
      status: dependente.status,
      proximoLimiteIdade: this.checkAgeLimit(dependente),
    };
  }

  private checkAgeLimit(dependente: any) {
    // This would check against configurable rules
    // For now, return basic info
    return null;
  }

  private generateMatricula(lastMatricula?: string): string {
    const year = new Date().getFullYear().toString().slice(-2);
    let sequence = 1;

    if (lastMatricula) {
      const match = lastMatricula.match(/(\d{4})$/);
      if (match) {
        sequence = parseInt(match[1], 10) + 1;
      }
    }

    return `${year}${String(sequence).padStart(4, '0')}`;
  }

  private async createAutorizacaoDescontoFolha(socioId: string, dto: any, createdById: string) {
    await this.prisma.autorizacaoDescontoFolha.create({
      data: {
        socioId,
        ativo: true,
        matriculaDesconto: dto.matriculaDesconto,
        dataAutorizacao: new Date(dto.dataAutorizacao),
        termoArquivoUrl: dto.termoArquivo.url,
        termoArquivoNome: dto.termoArquivo.nome,
        criadoPorId: createdById,
        atualizadoPorId: createdById,
      },
    });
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