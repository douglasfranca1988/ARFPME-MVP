import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';

import { UsersService } from './users.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationPipe, PaginationParams } from '../../common/pipes/pagination.pipe';

@ApiTags('Users')
@Controller('users')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Post()
  @RequirePermissions('usuario:create')
  @ApiOperation({ summary: 'Criar novo usuário' })
  async create(@Body() createUserDto: any, @CurrentUser('sub') userId: string) {
    return this.usersService.create(createUserDto, userId);
  }

  @Get()
  @RequirePermissions('usuario:read')
  @ApiOperation({ summary: 'Listar usuários' })
  async findAll(
    @Query() filter: any,
    @Query(new PaginationPipe()) pagination: PaginationParams,
  ) {
    return this.usersService.findAll(filter, pagination);
  }

  @Get('profiles')
  @RequirePermissions('usuario:read')
  @ApiOperation({ summary: 'Listar perfis de acesso disponíveis' })
  async findProfiles() {
    return this.usersService.findProfiles();
  }

  @Get(':id')
  @RequirePermissions('usuario:read')
  @ApiOperation({ summary: 'Obter usuário por ID' })
  async findById(@Param('id') id: string) {
    return this.usersService.findById(id);
  }

  @Put(':id')
  @RequirePermissions('usuario:update')
  @ApiOperation({ summary: 'Atualizar usuário' })
  async update(
    @Param('id') id: string,
    @Body() updateUserDto: any,
    @CurrentUser('sub') userId: string,
  ) {
    return this.usersService.update(id, updateUserDto, userId);
  }

  @Delete(':id')
  @RequirePermissions('usuario:delete')
  @ApiOperation({ summary: 'Excluir usuário (soft delete)' })
  async delete(@Param('id') id: string, @CurrentUser('sub') userId: string) {
    return this.usersService.delete(id, userId);
  }

  @Post(':id/profiles')
  @RequirePermissions('usuario:update')
  @ApiOperation({ summary: 'Atribuir perfil ao usuário' })
  async assignProfile(
    @Param('id') userId: string,
    @Body('perfilId') perfilId: string,
    @CurrentUser('sub') assignedById: string,
  ) {
    return this.usersService.assignProfile(userId, perfilId, assignedById);
  }

  @Delete(':id/profiles/:perfilId')
  @RequirePermissions('usuario:update')
  @ApiOperation({ summary: 'Remover perfil do usuário' })
  async removeProfile(@Param('id') userId: string, @Param('perfilId') perfilId: string) {
    return this.usersService.removeProfile(userId, perfilId);
  }
}