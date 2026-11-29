import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, UseInterceptors, UploadedFile } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';

import { AssociatesService } from './associates.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationPipe, PaginationParams } from '../../common/pipes/pagination.pipe';

import { CreateAssociateDto, UpdateAssociateDto, AssociateFilterDto, UpdateStatusDto, UpdateDescontoFolhaDto } from './dto';

@ApiTags('Associates')
@Controller('associates')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class AssociatesController {
  constructor(private associatesService: AssociatesService) {}

  @Post()
  @RequirePermissions('socio:create')
  @ApiOperation({ summary: 'Cadastrar novo sócio' })
  @ApiResponse({ status: 201, description: 'Sócio criado com sucesso' })
  async create(@Body() createDto: CreateAssociateDto, @CurrentUser('sub') userId: string) {
    return this.associatesService.create(createDto, userId);
  }

  @Get()
  @RequirePermissions('socio:read')
  @ApiOperation({ summary: 'Listar sócios com filtros e paginação' })
  async findAll(
    @Query() filter: AssociateFilterDto,
    @Query(new PaginationPipe()) pagination: PaginationParams,
  ) {
    return this.associatesService.findAll(filter, pagination);
  }

  @Get('dashboard')
  @RequirePermissions('socio:read')
  @ApiOperation({ summary: 'Estatísticas do dashboard' })
  async getDashboard() {
    return this.associatesService.getDashboardStats();
  }

  @Get(':id')
  @RequirePermissions('socio:read')
  @ApiOperation({ summary: 'Obter sócio por ID' })
  async findById(@Param('id') id: string) {
    return this.associatesService.findById(id);
  }

  @Put(':id')
  @RequirePermissions('socio:update')
  @ApiOperation({ summary: 'Atualizar sócio' })
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateAssociateDto,
    @CurrentUser('sub') userId: string,
  ) {
    return this.associatesService.update(id, updateDto, userId);
  }

  @Put(':id/status')
  @RequirePermissions('socio:update')
  @ApiOperation({ summary: 'Alterar status do sócio' })
  async updateStatus(
    @Param('id') id: string,
    @Body() statusDto: UpdateStatusDto,
    @CurrentUser('sub') userId: string,
  ) {
    return this.associatesService.updateStatus(id, statusDto, userId);
  }

  @Put(':id/desconto-folha')
  @RequirePermissions('socio:update')
  @ApiOperation({ summary: 'Atualizar autorização de desconto em folha' })
  async updateDescontoFolha(
    @Param('id') id: string,
    @Body() dto: UpdateDescontoFolhaDto,
    @CurrentUser('sub') userId: string,
  ) {
    return this.associatesService.updateDescontoFolha(id, dto, userId);
  }

  @Post(':id/foto')
  @RequirePermissions('socio:update')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Upload de foto do sócio' })
  async uploadFoto(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser('sub') userId: string,
  ) {
    return this.associatesService.uploadFoto(id, file, userId);
  }

  @Post(':id/termo-autorizacao')
  @RequirePermissions('socio:update')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Upload do termo de autorização de desconto em folha' })
  async uploadTermoAutorizacao(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser('sub') userId: string,
  ) {
    return this.associatesService.uploadTermoAutorizacao(id, file, userId);
  }

  @Delete(':id')
  @RequirePermissions('socio:delete')
  @ApiOperation({ summary: 'Excluir sócio (soft delete)' })
  async delete(@Param('id') id: string, @CurrentUser('sub') userId: string) {
    return this.associatesService.delete(id, userId);
  }

  @Get(':id/dependentes')
  @RequirePermissions('socio:read')
  @ApiOperation({ summary: 'Listar dependentes do sócio' })
  async getDependentes(@Param('id') id: string) {
    return this.associatesService.getDependentes(id);
  }

  @Get(':id/cobrancas')
  @RequirePermissions('cobranca:read')
  @ApiOperation({ summary: 'Listar cobranças do sócio' })
  async getCobrancas(
    @Param('id') id: string,
    @Query() filter: any,
    @Query(new PaginationPipe()) pagination: PaginationParams,
  ) {
    return this.associatesService.getCobrancas(id, filter, pagination);
  }
}