import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, UseInterceptors, UploadedFile } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { StatusDependente } from '@prisma/client';

import { DependentsService } from './dependents.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationPipe, PaginationParams } from '../../common/pipes/pagination.pipe';

import { CreateDependentDto, UpdateDependentDto, DependentFilterDto } from './dto';

@ApiTags('Dependents')
@Controller('associates/:socioId/dependents')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class DependentsController {
  constructor(private dependentsService: DependentsService) {}

  @Post()
  @RequirePermissions('dependente:create')
  @ApiOperation({ summary: 'Cadastrar dependente' })
  async create(
    @Param('socioId') socioId: string,
    @Body() createDto: CreateDependentDto,
    @CurrentUser('sub') userId: string,
  ) {
    return this.dependentsService.create(socioId, createDto, userId);
  }

  @Get()
  @RequirePermissions('dependente:read')
  @ApiOperation({ summary: 'Listar dependentes do sócio' })
  async findAll(
    @Param('socioId') socioId: string,
    @Query() filter: DependentFilterDto,
    @Query(new PaginationPipe()) pagination: PaginationParams,
  ) {
    return this.dependentsService.findAll(socioId, filter, pagination);
  }

  @Get('age-limits')
  @RequirePermissions('dependente:read')
  @ApiOperation({ summary: 'Verificar dependentes próximos do limite de idade' })
  async checkAgeLimits(@Param('socioId') socioId: string) {
    return this.dependentsService.checkAgeLimits(socioId);
  }

  @Get(':id')
  @RequirePermissions('dependente:read')
  @ApiOperation({ summary: 'Obter dependente por ID' })
  async findById(@Param('id') id: string) {
    return this.dependentsService.findById(id);
  }

  @Put(':id')
  @RequirePermissions('dependente:update')
  @ApiOperation({ summary: 'Atualizar dependente' })
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateDependentDto,
    @CurrentUser('sub') userId: string,
  ) {
    return this.dependentsService.update(id, updateDto, userId);
  }

  @Put(':id/status')
  @RequirePermissions('dependente:update')
  @ApiOperation({ summary: 'Alterar status do dependente' })
  async updateStatus(
    @Param('id') id: string,
    @Body('status') status: StatusDependente,
    @Body('motivo') motivo: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.dependentsService.updateStatus(id, status, motivo, userId);
  }

  @Post(':id/foto')
  @RequirePermissions('dependente:update')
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
  @ApiOperation({ summary: 'Upload de foto do dependente' })
  async uploadFoto(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser('sub') userId: string,
  ) {
    return this.dependentsService.uploadFoto(id, file, userId);
  }

  @Delete(':id')
  @RequirePermissions('dependente:delete')
  @ApiOperation({ summary: 'Excluir dependente (soft delete)' })
  async delete(@Param('id') id: string, @CurrentUser('sub') userId: string) {
    return this.dependentsService.delete(id, userId);
  }
}