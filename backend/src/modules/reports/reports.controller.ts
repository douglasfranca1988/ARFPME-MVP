import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { PaginationParams, PaginationPipe } from '../../common/pipes/pagination.pipe';
import { ReportsService } from './reports.service';

@ApiTags('Relatórios')
@Controller('reports')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('dashboard')
  @RequirePermissions('relatorio:read')
  @ApiOperation({ summary: 'Resumo operacional e financeiro do mês atual' })
  dashboard() {
    return this.reportsService.dashboard();
  }

  @Get('cobrancas')
  @RequirePermissions('relatorio:read')
  @ApiOperation({ summary: 'Relatório paginado de cobranças' })
  charges(
    @Query('competenciaId') competenciaId: string | undefined,
    @Query(new PaginationPipe()) pagination: PaginationParams,
  ) {
    return this.reportsService.charges(competenciaId, pagination);
  }

  @Get('recebimentos')
  @RequirePermissions('relatorio:read')
  @ApiOperation({ summary: 'Recebimentos confirmados agrupados por forma de pagamento' })
  receipts(
    @Query('ano') ano: string,
    @Query('mes') mes: string,
    @CurrentUser('sub') _userId: string,
  ) {
    return this.reportsService.receipts(Number(ano), Number(mes));
  }
}