import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SolicitacaoLGPDStatus, SolicitacaoLGPDTipo } from '@prisma/client';
import { IsBoolean, IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class ConsentDto {
  @ApiProperty({ example: 'gestao_associativa' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  finalidade: string;

  @ApiProperty()
  @IsBoolean()
  concedido: boolean;

  @ApiProperty({ example: '1.0' })
  @IsString()
  @MaxLength(20)
  versaoPolitica: string;
}

export class CreatePrivacyRequestDto {
  @ApiProperty({ enum: SolicitacaoLGPDTipo })
  @IsEnum(SolicitacaoLGPDTipo)
  tipo: SolicitacaoLGPDTipo;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  justificativa?: string;
}

export class UpdatePrivacyRequestDto {
  @ApiProperty({ enum: SolicitacaoLGPDStatus })
  @IsEnum(SolicitacaoLGPDStatus)
  status: SolicitacaoLGPDStatus;
}