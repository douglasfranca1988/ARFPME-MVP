import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum, IsDateString, IsBoolean, IsIn, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class BaseFilterDto {
  @ApiPropertyOptional({ minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sortBy?: string;

  @ApiPropertyOptional({ enum: ['asc', 'desc'] })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  ativo?: boolean;
}

export class DateRangeFilterDto {
  @ApiPropertyOptional({ description: 'Data início (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  dataInicio?: string;

  @ApiPropertyOptional({ description: 'Data fim (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  dataFim?: string;
}

export class SocioFilterDto extends BaseFilterDto {
  @ApiPropertyOptional({ enum: ['ATIVO', 'INADIMPLENTE', 'SUSPENSO', 'CANCELADO'] })
  @IsOptional()
  @IsEnum(['ATIVO', 'INADIMPLENTE', 'SUSPENSO', 'CANCELADO'])
  status?: string;

  @ApiPropertyOptional({ enum: ['TITULAR', 'CONTRIBUINTE', 'HONORARIO'] })
  @IsOptional()
  @IsEnum(['TITULAR', 'CONTRIBUINTE', 'HONORARIO'])
  categoria?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  descontoFolha?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  postoGraduacao?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  lotacaoUnidade?: string;
}

export class DependentFilterDto extends BaseFilterDto {
  @ApiPropertyOptional({ enum: ['ATIVO', 'INATIVO', 'REMOVIDO_LIMITE_IDADE'] })
  @IsOptional()
  @IsEnum(['ATIVO', 'INATIVO', 'REMOVIDO_LIMITE_IDADE'])
  status?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  parentescoTipo?: string;
}

export class PlanFilterDto extends BaseFilterDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  permiteDescontoFolha?: boolean;
}

export class CobrancaFilterDto extends BaseFilterDto {
  @ApiPropertyOptional({ enum: ['PENDENTE', 'VENCIDA', 'PAGA', 'PARCIAL', 'CANCELADA', 'DESCONTO_FOLHA'] })
  @IsOptional()
  @IsEnum(['PENDENTE', 'VENCIDA', 'PAGA', 'PARCIAL', 'CANCELADA', 'DESCONTO_FOLHA'])
  status?: string;

  @ApiPropertyOptional({ enum: ['BOLETO', 'PIX', 'FOLHA', 'MANUAL'] })
  @IsOptional()
  @IsEnum(['BOLETO', 'PIX', 'FOLHA', 'MANUAL'])
  formaCobranca?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  competenciaId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  socioId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  vencimentoInicio?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  vencimentoFim?: string;
}

export class PagamentoFilterDto extends BaseFilterDto {
  @ApiPropertyOptional({ enum: ['CONFIRMADO', 'PENDENTE', 'ESTORNADO', 'REJEITADO'] })
  @IsOptional()
  @IsEnum(['CONFIRMADO', 'PENDENTE', 'ESTORNADO', 'REJEITADO'])
  status?: string;

  @ApiPropertyOptional({ enum: ['BOLETO', 'PIX', 'DINHEIRO', 'TRANSFERENCIA', 'FOLHA', 'CARTAO_CREDITO', 'CARTAO_DEBITO'] })
  @IsOptional()
  @IsEnum(['BOLETO', 'PIX', 'DINHEIRO', 'TRANSFERENCIA', 'FOLHA', 'CARTAO_CREDITO', 'CARTAO_DEBITO'])
  formaPagamento?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  cobrancaId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  dataPagamentoInicio?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  dataPagamentoFim?: string;
}

export class RelatorioFilterDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  competenciaId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  socioId?: string;

  @ApiPropertyOptional({ enum: ['TODOS', 'SIM', 'NAO'] })
  @IsOptional()
  @IsEnum(['TODOS', 'SIM', 'NAO'])
  descontoFolha?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  categoria?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  postoGraduacao?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  lotacaoUnidade?: string;

  @ApiPropertyOptional({ enum: ['PDF', 'EXCEL', 'CSV'] })
  @IsOptional()
  @IsEnum(['PDF', 'EXCEL', 'CSV'])
  formato?: string;
}