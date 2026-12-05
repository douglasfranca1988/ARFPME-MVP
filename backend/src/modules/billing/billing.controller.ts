import { Body, Controller, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { StatusPagamento } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { PaginationParams, PaginationPipe } from '../../common/pipes/pagination.pipe';
import {
  CancelChargeDto,
  ChargeFilterDto,
  GenerateChargesDto,
  RegisterPaymentDto,
} from './dto/billing.dto';
import { BillingService } from './billing.service';

@ApiTags('Cobranças')
@Controller('cobrancas')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Post('generate')
  @RequirePermissions('cobranca:create')
  @ApiOperation({ summary: 'Gerar cobranças mensais de uma competência' })
  generate(@Body() dto: GenerateChargesDto, @CurrentUser('sub') userId: string) {
    return this.billingService.generateCharges(dto, userId);
  }

  @Get()
  @RequirePermissions('cobranca:read')
  @ApiOperation({ summary: 'Listar cobranças' })
  findAll(
    @Query() filter: ChargeFilterDto,
    @Query(new PaginationPipe()) pagination: PaginationParams,
  ) {
    return this.billingService.findCharges(filter, pagination);
  }

  @Get(':id')
  @RequirePermissions('cobranca:read')
  @ApiOperation({ summary: 'Consultar cobrança e pagamentos' })
  findById(@Param('id') id: string) {
    return this.billingService.findCharge(id);
  }

  @Put(':id/cancel')
  @RequirePermissions('cobranca:update')
  @ApiOperation({ summary: 'Cancelar cobrança pendente' })
  cancel(
    @Param('id') id: string,
    @Body() dto: CancelChargeDto,
    @CurrentUser('sub') userId: string,
  ) {
    return this.billingService.cancelCharge(id, dto, userId);
  }

  @Post(':id/pagamentos')
  @RequirePermissions('pagamento:create')
  @ApiOperation({ summary: 'Registrar pagamento manual ou confirmação recebida' })
  registerPayment(
    @Param('id') id: string,
    @Body() dto: RegisterPaymentDto,
    @CurrentUser('sub') userId: string,
  ) {
    return this.billingService.registerPayment(id, dto, userId);
  }
}

@ApiTags('Pagamentos')
@Controller('pagamentos')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class PaymentsController {
  constructor(private readonly billingService: BillingService) {}

  @Get()
  @RequirePermissions('pagamento:read')
  @ApiOperation({ summary: 'Listar pagamentos' })
  findAll(
    @Query('status') status: StatusPagamento | undefined,
    @Query(new PaginationPipe()) pagination: PaginationParams,
  ) {
    return this.billingService.findPayments({ status }, pagination);
  }
}