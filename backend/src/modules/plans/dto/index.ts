import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsNumber, IsBoolean, IsUUID, ValidateNested, IsArray, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { PlanFilterDto } from '../../common/dto/filter.dto';

export class CreateDependentRuleDto {
  @ApiProperty({ enum: ['CONJUGE', 'FILHO', 'ENTEADO', 'PAI', 'MAE', 'OUTRO'] })
  @IsString()
  parentescoTipo: string;

  @ApiPropertyOptional({ example: 21 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  idadeLimite?: number;

  @ApiProperty({ example: 50.00 })
  @IsNumber()
  @Min(0)
  valorAdicional: number;

  @ApiPropertyOptional({ example: 10.00 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  percentualDesconto?: number;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  obrigatorio?: boolean;
}

export class UpdateDependentRuleDto {
  @ApiPropertyOptional({ example: 21 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  idadeLimite?: number;

  @ApiPropertyOptional({ example: 50.00 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  valorAdicional?: number;

  @ApiPropertyOptional({ example: 10.00 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  percentualDesconto?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  obrigatorio?: boolean;
}

export class CreatePlanDto {
  @ApiProperty({ example: 'Titular Standard' })
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  nome: string;

  @ApiPropertyOptional({ example: 'Plano padrão para sócios titulares' })
  @IsOptional()
  @IsString()
  descricao?: string;

  @ApiProperty({ example: 150.00 })
  @IsNumber()
  @Min(0)
  valorMensal: number;

  @ApiProperty({ example: 10 })
  @IsNumber()
  @Min(1)
  @Max(31)
  diaVencimento: number;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  permiteDescontoFolha?: boolean;

  @ApiPropertyOptional({ description: 'ID do plano pai (para herança)' })
  @IsOptional()
  @IsUUID()
  categoriaPaiId?: string;

  @ApiPropertyOptional({ type: [CreateDependentRuleDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateDependentRuleDto)
  regrasDependentes?: CreateDependentRuleDto[];
}

export class UpdatePlanDto {
  @ApiPropertyOptional({ example: 'Titular Premium' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  nome?: string;

  @ApiPropertyOptional({ example: 'Plano premium para sócios titulares' })
  @IsOptional()
  @IsString()
  descricao?: string;

  @ApiPropertyOptional({ example: 200.00 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  valorMensal?: number;

  @ApiPropertyOptional({ example: 10 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(31)
  diaVencimento?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  permiteDescontoFolha?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  ativo?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  categoriaPaiId?: string;
}
// ... imports existentes ...
export { PlanFilterDto } from '../../common/dto/filter.dto';
