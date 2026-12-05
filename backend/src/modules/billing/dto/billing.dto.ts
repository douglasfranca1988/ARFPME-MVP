import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { FormaCobranca, FormaPagamentoCodigo, StatusCobranca } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsDateString, IsEnum, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { BaseFilterDto } from '../../../common/dto/filter.dto';

export class GenerateChargesDto {
  @ApiProperty({ example: 2026 })
  @Type(() => Number)
  @IsInt()
  @Min(2020)
  @Max(2100)
  ano: number;

  @ApiProperty({ example: 12 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  mes: number;

  @ApiPropertyOptional({ enum: FormaCobranca })
  @IsOptional()
  @IsEnum(FormaCobranca)
  formaCobranca?: FormaCobranca;
}

export class CancelChargeDto {
  @ApiProperty({ example: 'Cobrança gerada em duplicidade' })
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  motivo: string;
}

export class RegisterPaymentDto {
  @ApiProperty({ enum: FormaPagamentoCodigo, example: FormaPagamentoCodigo.PIX })
  @IsEnum(FormaPagamentoCodigo)
  formaPagamento: FormaPagamentoCodigo;

  @ApiProperty({ example: 125.5 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  valor: number;

  @ApiPropertyOptional({ example: '2026-12-05' })
  @IsOptional()
  @IsDateString()
  dataPagamento?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  observacoes?: string;
}

export class ChargeFilterDto extends BaseFilterDto {
  @ApiPropertyOptional({ enum: StatusCobranca })
  @IsOptional()
  @IsEnum(StatusCobranca)
  status?: StatusCobranca;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  socioId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  competenciaId?: string;
}