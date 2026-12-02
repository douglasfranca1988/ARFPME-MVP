import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsEnum, IsDateString, IsBoolean, MinLength, MaxLength, Matches } from 'class-validator';
import { DependentFilterDto } from '../../common/dto/filter.dto';

export class CreateDependentDto {
  @ApiProperty({ example: 'Maria Silva Santos' })
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  nomeCompleto: string;

  @ApiPropertyOptional({ example: '123.456.789-00' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{3}\.?\d{3}\.?\d{3}-?\d{2}$/, { message: 'CPF inválido' })
  cpf?: string;

  @ApiProperty({ example: '2010-05-15' })
  @IsDateString()
  dataNascimento: string;

  @ApiProperty({ enum: ['CONJUGE', 'FILHO', 'ENTEADO', 'PAI', 'MAE', 'OUTRO'] })
  @IsEnum(['CONJUGE', 'FILHO', 'ENTEADO', 'PAI', 'MAE', 'OUTRO'])
  parentescoTipo: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  fotoUrl?: string;
}

export class UpdateDependentDto {
  @ApiPropertyOptional({ example: 'Maria Silva Santos' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  nomeCompleto?: string;

  @ApiPropertyOptional({ example: '123.456.789-00' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{3}\.?\d{3}\.?\d{3}-?\d{2}$/, { message: 'CPF inválido' })
  cpf?: string;

  @ApiPropertyOptional({ example: '2010-05-15' })
  @IsOptional()
  @IsDateString()
  dataNascimento?: string;

  @ApiPropertyOptional({ enum: ['CONJUGE', 'FILHO', 'ENTEADO', 'PAI', 'MAE', 'OUTRO'] })
  @IsOptional()
  @IsEnum(['CONJUGE', 'FILHO', 'ENTEADO', 'PAI', 'MAE', 'OUTRO'])
  parentescoTipo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  fotoUrl?: string;

  @ApiPropertyOptional({ enum: ['ATIVO', 'INATIVO', 'REMOVIDO_LIMITE_IDADE'] })
  @IsOptional()
  @IsEnum(['ATIVO', 'INATIVO', 'REMOVIDO_LIMITE_IDADE'])
  status?: string;
}
// ... imports existentes ...
export { DependentFilterDto } from '../../common/dto/filter.dto';
