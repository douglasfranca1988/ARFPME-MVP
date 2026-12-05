import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  FormaCobranca,
  FormaPagamentoCodigo,
  Prisma,
  StatusCobranca,
  StatusPagamento,
} from '@prisma/client';
import { PaginationParams, paginate } from '../../common/pipes/pagination.pipe';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { calculateAge } from '../../common/utils/validators';
import { CancelChargeDto, ChargeFilterDto, GenerateChargesDto, RegisterPaymentDto } from './dto/billing.dto';

const paymentDescriptions: Record<FormaPagamentoCodigo, string> = {
  BOLETO: 'Boleto bancário',
  PIX: 'PIX',
  DINHEIRO: 'Dinheiro',
  TRANSFERENCIA: 'Transferência bancária',
  FOLHA: 'Desconto em folha',
  CARTAO_CREDITO: 'Cartão de crédito',
  CARTAO_DEBITO: 'Cartão de débito',
};

@Injectable()
export class BillingService {
  constructor(private readonly prisma: PrismaService) {}

  async generateCharges(dto: GenerateChargesDto, userId: string) {
    const firstOfMonth = new Date(Date.UTC(dto.ano, dto.mes - 1, 1));

    return this.prisma.$transaction(async (transaction) => {
      const competencia = await transaction.competencia.upsert({
        where: { ano_mes: { ano: dto.ano, mes: dto.mes } },
        create: {
          ano: dto.ano,
          mes: dto.mes,
          dataVencimento: firstOfMonth,
          status: 'aberta',
          geradoPorId: userId,
        },
        update: {},
      });

      const socios = await transaction.socio.findMany({
        where: { ativo: true, status: 'ATIVO', deletadoEm: null },
        include: {
          autorizacaoDescontoFolha: true,
          categoriaPlano: {
            include: { regrasDependente: true },
          },
          dependentes: {
            where: { ativo: true, status: 'ATIVO' },
          },
        },
      });

      const charges: Prisma.CobrancaCreateManyInput[] = socios.map((socio) => {
        const base = Number(socio.categoriaPlano.valorMensal);
        let discount = 0;
        let surcharge = 0;

        for (const dependent of socio.dependentes) {
          const rule = socio.categoriaPlano.regrasDependente.find(
            (item) => item.parentescoTipo === dependent.parentescoTipo,
          );
          if (!rule) continue;
          if (rule.idadeLimite !== null && calculateAge(dependent.dataNascimento) > rule.idadeLimite) {
            continue;
          }

          surcharge += Number(rule.valorAdicional);
          if (rule.percentualDesconto !== null) {
            discount += base * (Number(rule.percentualDesconto) / 100);
          }
        }

        const lastDay = new Date(Date.UTC(dto.ano, dto.mes, 0)).getUTCDate();
        const dueDate = new Date(
          Date.UTC(dto.ano, dto.mes - 1, Math.min(socio.categoriaPlano.diaVencimento, lastDay)),
        );
        const form = dto.formaCobranca ??
          (socio.autorizacaoDescontoFolha?.ativo && socio.categoriaPlano.permiteDescontoFolha
            ? FormaCobranca.FOLHA
            : FormaCobranca.MANUAL);

        if (
          form === FormaCobranca.FOLHA &&
          (!socio.autorizacaoDescontoFolha?.ativo || !socio.categoriaPlano.permiteDescontoFolha)
        ) {
          throw new BadRequestException(
            `O sócio ${socio.numeroMatricula} não possui desconto em folha autorizado para o plano`,
          );
        }

        const roundedDiscount = Number(Math.min(base, discount).toFixed(2));
        const roundedSurcharge = Number(surcharge.toFixed(2));

        return {
          socioId: socio.id,
          competenciaId: competencia.id,
          categoriaPlanoId: socio.categoriaPlanoId,
          valorOriginal: base,
          valorDescontoDependentes: roundedDiscount,
          valorAcrescimoDependentes: roundedSurcharge,
          valorTotal: Number((base - roundedDiscount + roundedSurcharge).toFixed(2)),
          dataVencimento: dueDate,
          status: StatusCobranca.PENDENTE,
          formaCobranca: form,
          criadoPorId: userId,
          atualizadoPorId: userId,
        };
      });

      const result = await transaction.cobranca.createMany({ data: charges, skipDuplicates: true });
      await transaction.competencia.update({
        where: { id: competencia.id },
        data: { dataGeracao: new Date(), status: 'gerada', geradoPorId: userId },
      });

      return {
        competenciaId: competencia.id,
        ano: dto.ano,
        mes: dto.mes,
        elegiveis: charges.length,
        criadas: result.count,
        ignoradas: charges.length - result.count,
      };
    });
  }

  async findCharges(filter: ChargeFilterDto, pagination: PaginationParams) {
    const where: Prisma.CobrancaWhereInput = {
      ...(filter.status ? { status: filter.status } : {}),
      ...(filter.socioId ? { socioId: filter.socioId } : {}),
      ...(filter.competenciaId ? { competenciaId: filter.competenciaId } : {}),
    };

    const [charges, total] = await Promise.all([
      this.prisma.cobranca.findMany({
        where,
        include: {
          socio: { select: { id: true, numeroMatricula: true, nomeCompleto: true } },
          competencia: { select: { ano: true, mes: true } },
          pagamentos: { where: { status: StatusPagamento.CONFIRMADO } },
        },
        orderBy: { dataVencimento: 'asc' },
        skip: (pagination.page - 1) * pagination.limit,
        take: pagination.limit,
      }),
      this.prisma.cobranca.count({ where }),
    ]);

    return paginate(charges, total, pagination.page, pagination.limit);
  }

  async findCharge(id: string) {
    const charge = await this.prisma.cobranca.findUnique({
      where: { id },
      include: {
        socio: { select: { id: true, numeroMatricula: true, nomeCompleto: true, cpf: true } },
        competencia: true,
        pagamentos: { include: { formaPagamento: true }, orderBy: { dataPagamento: 'desc' } },
      },
    });
    if (!charge) throw new NotFoundException('Cobrança não encontrada');
    return charge;
  }

  async cancelCharge(id: string, dto: CancelChargeDto, userId: string) {
    const charge = await this.prisma.cobranca.findUnique({ where: { id } });
    if (!charge) throw new NotFoundException('Cobrança não encontrada');
    if (charge.status === StatusCobranca.PAGA || charge.status === StatusCobranca.CANCELADA) {
      throw new ConflictException('Esta cobrança não pode ser cancelada');
    }

    return this.prisma.cobranca.update({
      where: { id },
      data: {
        status: StatusCobranca.CANCELADA,
        canceladoEm: new Date(),
        canceladoMotivo: dto.motivo,
        atualizadoPorId: userId,
      },
    });
  }

  async registerPayment(chargeId: string, dto: RegisterPaymentDto, userId: string) {
    return this.prisma.$transaction(async (transaction) => {
      const charge = await transaction.cobranca.findUnique({
        where: { id: chargeId },
        include: { pagamentos: { where: { status: StatusPagamento.CONFIRMADO } } },
      });
      if (!charge) throw new NotFoundException('Cobrança não encontrada');
      if (
        charge.status === StatusCobranca.PAGA ||
        charge.status === StatusCobranca.CANCELADA
      ) {
        throw new ConflictException('Esta cobrança não aceita novos pagamentos');
      }

      const paid = charge.pagamentos.reduce((sum, payment) => sum + Number(payment.valorLiquido), 0);
      const outstanding = Number(charge.valorTotal) - paid;
      if (dto.valor > outstanding + 0.001) {
        throw new BadRequestException(`O valor excede o saldo pendente de ${outstanding.toFixed(2)}`);
      }

      const paymentMethod = await transaction.formaPagamento.upsert({
        where: { codigo: dto.formaPagamento },
        create: {
          codigo: dto.formaPagamento,
          descricao: paymentDescriptions[dto.formaPagamento],
        },
        update: {},
      });
      const amount = Number(dto.valor.toFixed(2));
      const payment = await transaction.pagamento.create({
        data: {
          cobrancaId: chargeId,
          formaPagamentoId: paymentMethod.id,
          valor: amount,
          valorLiquido: amount,
          dataPagamento: dto.dataPagamento ? new Date(dto.dataPagamento) : new Date(),
          dataConfirmacao: new Date(),
          status: StatusPagamento.CONFIRMADO,
          observacoes: dto.observacoes,
          registradoPorId: userId,
          confirmadoPorId: userId,
        },
        include: { formaPagamento: true },
      });

      const totalPaid = paid + amount;
      await transaction.cobranca.update({
        where: { id: chargeId },
        data: {
          status: totalPaid + 0.001 >= Number(charge.valorTotal)
            ? StatusCobranca.PAGA
            : StatusCobranca.PARCIAL,
          pagoEm: totalPaid + 0.001 >= Number(charge.valorTotal) ? new Date() : undefined,
          atualizadoPorId: userId,
        },
      });

      return payment;
    });
  }

  async findPayments(filter: { status?: StatusPagamento }, pagination: PaginationParams) {
    const where: Prisma.PagamentoWhereInput = filter.status ? { status: filter.status } : {};
    const [payments, total] = await Promise.all([
      this.prisma.pagamento.findMany({
        where,
        include: {
          formaPagamento: true,
          cobranca: { include: { socio: { select: { id: true, numeroMatricula: true, nomeCompleto: true } } } },
        },
        orderBy: { dataPagamento: 'desc' },
        skip: (pagination.page - 1) * pagination.limit,
        take: pagination.limit,
      }),
      this.prisma.pagamento.count({ where }),
    ]);
    return paginate(payments, total, pagination.page, pagination.limit);
  }
}