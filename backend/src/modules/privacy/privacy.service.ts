import { Injectable, NotFoundException } from '@nestjs/common';
import { SolicitacaoLGPDStatus } from '@prisma/client';
import { PaginationParams, paginate } from '../../common/pipes/pagination.pipe';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { ConsentDto, CreatePrivacyRequestDto, UpdatePrivacyRequestDto } from './dto/privacy.dto';

@Injectable()
export class PrivacyService {
  constructor(private readonly prisma: PrismaService) {}

  async exportAssociate(socioId: string) {
    const associate = await this.prisma.socio.findUnique({
      where: { id: socioId },
      include: {
        endereco: true,
        vinculoPm: true,
        categoriaPlano: true,
        dependentes: { where: { ativo: true } },
        autorizacaoDescontoFolha: true,
        consentimentos: { orderBy: { concedidoEm: 'desc' } },
        solicitacoesLgpd: { orderBy: { solicitadoEm: 'desc' } },
        cobrancas: {
          include: { pagamentos: { include: { formaPagamento: true } } },
          orderBy: { criadoEm: 'desc' },
        },
      },
    });
    if (!associate) throw new NotFoundException('Sócio não encontrado');

    return associate;
  }

  async recordConsent(
    socioId: string,
    dto: ConsentDto,
    requestMetadata: { ip?: string; userAgent?: string },
  ) {
    const associate = await this.prisma.socio.findUnique({ where: { id: socioId } });
    if (!associate) throw new NotFoundException('Sócio não encontrado');

    return this.prisma.$transaction(async (transaction) => {
      const now = new Date();
      await transaction.consentimentoLGPD.updateMany({
        where: { socioId, finalidade: dto.finalidade, concedido: true, revogadoEm: null },
        data: { revogadoEm: now },
      });
      const consent = await transaction.consentimentoLGPD.create({
        data: {
          socioId,
          finalidade: dto.finalidade,
          concedido: dto.concedido,
          versaoPolitica: dto.versaoPolitica,
          ip: requestMetadata.ip,
          userAgent: requestMetadata.userAgent,
          concedidoEm: now,
          revogadoEm: dto.concedido ? null : now,
        },
      });
      const activeConsent = await transaction.consentimentoLGPD.findFirst({
        where: { socioId, concedido: true, revogadoEm: null },
        orderBy: { concedidoEm: 'desc' },
      });
      await transaction.socio.update({
        where: { id: socioId },
        data: {
          lgpdConsentimento: Boolean(activeConsent),
          lgpdConsentimentoEm: activeConsent?.concedidoEm ?? null,
        },
      });
      return consent;
    });
  }

  async createRequest(socioId: string, dto: CreatePrivacyRequestDto) {
    const associate = await this.prisma.socio.findUnique({ where: { id: socioId } });
    if (!associate) throw new NotFoundException('Sócio não encontrado');
    return this.prisma.solicitacaoLGPD.create({ data: { socioId, ...dto } });
  }

  async listRequests(status: SolicitacaoLGPDStatus | undefined, pagination: PaginationParams) {
    const where = status ? { status } : {};
    const [requests, total] = await Promise.all([
      this.prisma.solicitacaoLGPD.findMany({
        where,
        include: { socio: { select: { id: true, numeroMatricula: true, nomeCompleto: true } } },
        orderBy: { solicitadoEm: 'desc' },
        skip: (pagination.page - 1) * pagination.limit,
        take: pagination.limit,
      }),
      this.prisma.solicitacaoLGPD.count({ where }),
    ]);
    return paginate(requests, total, pagination.page, pagination.limit);
  }

  async updateRequest(id: string, dto: UpdatePrivacyRequestDto, processorId: string) {
    const current = await this.prisma.solicitacaoLGPD.findUnique({ where: { id } });
    if (!current) throw new NotFoundException('Solicitação LGPD não encontrada');

    const now = new Date();
    const processed = dto.status !== SolicitacaoLGPDStatus.SOLICITADA;
    return this.prisma.solicitacaoLGPD.update({
      where: { id },
      data: {
        status: dto.status,
        processadoPorId: processed ? processorId : null,
        processadoEm: processed ? current.processadoEm ?? now : null,
        concluidoEm:
          dto.status === SolicitacaoLGPDStatus.CONCLUIDA ? current.concluidoEm ?? now : null,
      },
    });
  }
}