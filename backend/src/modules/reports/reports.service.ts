import { BadRequestException, Injectable } from '@nestjs/common';
import { StatusPagamento } from '@prisma/client';
import { PaginationParams, paginate } from '../../common/pipes/pagination.pipe';
import { PrismaService } from '../../shared/prisma/prisma.service';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async dashboard() {
    const now = new Date();
    const periodStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const periodEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

    const [activeAssociates, delinquentAssociates, dependents, associatesByStatus, chargesByStatus, payments] =
      await Promise.all([
        this.prisma.socio.count({ where: { ativo: true, status: 'ATIVO' } }),
        this.prisma.socio.count({ where: { ativo: true, status: 'INADIMPLENTE' } }),
        this.prisma.dependente.count({ where: { ativo: true, status: 'ATIVO' } }),
        this.prisma.socio.groupBy({
          by: ['status'],
          where: { ativo: true },
          _count: { _all: true },
        }),
        this.prisma.cobranca.groupBy({
          by: ['status'],
          _count: { _all: true },
          _sum: { valorTotal: true },
        }),
        this.prisma.pagamento.aggregate({
          where: {
            status: StatusPagamento.CONFIRMADO,
            dataPagamento: { gte: periodStart, lt: periodEnd },
          },
          _sum: { valorLiquido: true },
          _count: { _all: true },
        }),
      ]);

    return {
      competencia: { ano: now.getUTCFullYear(), mes: now.getUTCMonth() + 1 },
      associados: { ativos: activeAssociates, inadimplentes: delinquentAssociates, porStatus: associatesByStatus },
      dependentesAtivos: dependents,
      cobrancas: chargesByStatus,
      recebimentosDoMes: {
        quantidade: payments._count._all,
        valorLiquido: Number(payments._sum.valorLiquido ?? 0),
      },
    };
  }

  async charges(competenciaId: string | undefined, pagination: PaginationParams) {
    const where = competenciaId ? { competenciaId } : {};
    const [rows, total] = await Promise.all([
      this.prisma.cobranca.findMany({
        where,
        include: {
          socio: { select: { numeroMatricula: true, nomeCompleto: true } },
          competencia: { select: { ano: true, mes: true } },
        },
        orderBy: { dataVencimento: 'asc' },
        skip: (pagination.page - 1) * pagination.limit,
        take: pagination.limit,
      }),
      this.prisma.cobranca.count({ where }),
    ]);
    return paginate(rows, total, pagination.page, pagination.limit);
  }

  async receipts(ano: number, mes: number) {
    if (!Number.isInteger(ano) || ano < 2000 || ano > 2100 || !Number.isInteger(mes) || mes < 1 || mes > 12) {
      throw new BadRequestException('Informe uma competência válida (ano e mês)');
    }

    const start = new Date(Date.UTC(ano, mes - 1, 1));
    const end = new Date(Date.UTC(ano, mes, 1));
    const payments = await this.prisma.pagamento.findMany({
      where: {
        status: StatusPagamento.CONFIRMADO,
        dataPagamento: { gte: start, lt: end },
      },
      include: { formaPagamento: true },
    });

    const byMethod = new Map<string, { formaPagamento: string; quantidade: number; valorLiquido: number }>();
    for (const payment of payments) {
      const code = payment.formaPagamento.codigo;
      const row = byMethod.get(code) ?? { formaPagamento: code, quantidade: 0, valorLiquido: 0 };
      row.quantidade += 1;
      row.valorLiquido += Number(payment.valorLiquido);
      byMethod.set(code, row);
    }

    return {
      competencia: { ano, mes },
      quantidade: payments.length,
      valorLiquido: Number(payments.reduce((sum, payment) => sum + Number(payment.valorLiquido), 0).toFixed(2)),
      porFormaPagamento: [...byMethod.values()].map((row) => ({
        ...row,
        valorLiquido: Number(row.valorLiquido.toFixed(2)),
      })),
    };
  }
}