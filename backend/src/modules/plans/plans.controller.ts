import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';

import { PlansService } from './plans.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationPipe, PaginationParams } from '../../common/pipes/pagination.pipe';

import { CreatePlanDto, UpdatePlanDto, PlanFilterDto, CreateDependentRuleDto, UpdateDependentRuleDto } from './dto';

@ApiTags('Plans')
@Controller('plans')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class PlansController {
  constructor(private plansService: PlansService) {}

  @Post()
  @RequirePermissions('plano:create')
  @ApiOperation({ summary: 'Criar novo plano' })
  async create(@Body() createDto: CreatePlanDto, @CurrentUser('sub') userId: string) {
    return this.plansService.create(createDto, userId);
  }

  @Get()
  @RequirePermissions('plano:read')
  @ApiOperation({ summary: 'Listar planos' })
  async findAll(
    @Query() filter: PlanFilterDto,
    @Query(new PaginationPipe()) pagination: PaginationParams,
  ) {
    return this.plansService.findAll(filter, pagination);
  }

  @Get(':id')
  @RequirePermissions('plano:read')
  @ApiOperation({ summary: 'Obter plano por ID' })
  async findById(@Param('id') id: string) {
    return this.plansService.findById(id);
  }

  @Put(':id')
  @RequirePermissions('plano:update')
  @ApiOperation({ summary: 'Atualizar plano' })
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdatePlanDto,
    @CurrentUser('sub') userId: string,
  ) {
    return this.plansService.update(id, updateDto, userId);
  }

  @Delete(':id')
  @RequirePermissions('plano:delete')
  @ApiOperation({ summary: 'Excluir plano' })
  async delete(@Param('id') id: string) {
    return this.plansService.delete(id);
  }

  // Dependent rules
  @Post(':id/dependent-rules')
  @RequirePermissions('plano:update')
  @ApiOperation({ summary: 'Criar regra de dependente' })
  async createDependentRule(
    @Param('id') planoId: string,
    @Body() createDto: CreateDependentRuleDto,
  ) {
    return this.plansService.createDependentRule(planoId, createDto);
  }

  @Put('dependent-rules/:ruleId')
  @RequirePermissions('plano:update')
  @ApiOperation({ summary: 'Atualizar regra de dependente' })
  async updateDependentRule(
    @Param('ruleId') ruleId: string,
    @Body() updateDto: UpdateDependentRuleDto,
  ) {
    return this.plansService.updateDependentRule(ruleId, updateDto);
  }

  @Delete('dependent-rules/:ruleId')
  @RequirePermissions('plano:update')
  @ApiOperation({ summary: 'Excluir regra de dependente' })
  async deleteDependentRule(@Param('ruleId') ruleId: string) {
    return this.plansService.deleteDependentRule(ruleId);
  }

  // Configuration
  @Get(':id/config')
  @RequirePermissions('plano:read')
  @ApiOperation({ summary: 'Obter configurações do plano' })
  async getConfig(@Param('id') planoId: string) {
    return this.plansService.getConfig(planoId);
  }

  @Put(':id/config')
  @RequirePermissions('plano:update')
  @ApiOperation({ summary: 'Atualizar configurações do plano' })
  async updateConfig(
    @Param('id') planoId: string,
    @Body() config: any,
  ) {
    return this.plansService.updateConfig(planoId, config);
  }
}