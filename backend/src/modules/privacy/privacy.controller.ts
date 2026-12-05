import { Body, Controller, Get, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { SolicitacaoLGPDStatus } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { PaginationParams, PaginationPipe } from '../../common/pipes/pagination.pipe';
import { ConsentDto, CreatePrivacyRequestDto, UpdatePrivacyRequestDto } from './dto/privacy.dto';
import { PrivacyService } from './privacy.service';

@ApiTags('LGPD')
@Controller('lgpd')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class PrivacyController {
  constructor(private readonly privacyService: PrivacyService) {}

  @Get('socios/:socioId/export')
  @RequirePermissions('lgpd:read')
  @ApiOperation({ summary: 'Exportar os dados cadastrais e financeiros de um sócio' })
  exportAssociate(@Param('socioId') socioId: string) {
    return this.privacyService.exportAssociate(socioId);
  }

  @Post('socios/:socioId/consentimentos')
  @RequirePermissions('lgpd:create')
  @ApiOperation({ summary: 'Registrar ou revogar consentimento LGPD' })
  recordConsent(
    @Param('socioId') socioId: string,
    @Body() dto: ConsentDto,
    @Req() request: Request,
  ) {
    return this.privacyService.recordConsent(socioId, dto, {
      ip: request.ip,
      userAgent: request.headers['user-agent'],
    });
  }

  @Post('socios/:socioId/solicitacoes')
  @RequirePermissions('lgpd:create')
  @ApiOperation({ summary: 'Abrir solicitação de titular de dados' })
  createRequest(@Param('socioId') socioId: string, @Body() dto: CreatePrivacyRequestDto) {
    return this.privacyService.createRequest(socioId, dto);
  }

  @Get('solicitacoes')
  @RequirePermissions('lgpd:read')
  @ApiOperation({ summary: 'Listar solicitações LGPD' })
  listRequests(
    @Query('status') status: SolicitacaoLGPDStatus | undefined,
    @Query(new PaginationPipe()) pagination: PaginationParams,
  ) {
    return this.privacyService.listRequests(status, pagination);
  }

  @Put('solicitacoes/:id/status')
  @RequirePermissions('lgpd:update')
  @ApiOperation({ summary: 'Atualizar o andamento de uma solicitação LGPD' })
  updateRequest(
    @Param('id') id: string,
    @Body() dto: UpdatePrivacyRequestDto,
    @CurrentUser('sub') processorId: string,
  ) {
    return this.privacyService.updateRequest(id, dto, processorId);
  }
}