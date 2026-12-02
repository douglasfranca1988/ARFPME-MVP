import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength, MaxLength, IsOptional, IsBoolean, IsArray, IsUUID, Matches } from 'class-validator';
import { Type } from 'class-transformer';
import { UserFilterDto } from '../../common/dto/filter.dto';

export class CreateUserDto {
  @ApiProperty({ example: 'usuario@arfpme.org.br' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'Senha@123' })
  @IsString()
  @MinLength(8)
  @MaxLength(100)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, {
    message: 'Senha deve conter: maiúscula, minúscula, número e caractere especial',
  })
  password: string;

  @ApiProperty({ example: 'João Silva' })
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  nome: string;

  @ApiPropertyOptional({ example: '(27) 99999-9999' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  telefone?: string;

  @ApiPropertyOptional({ type: [String], description: 'IDs dos perfis' })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  perfilIds?: string[];
}

export class UpdateUserDto {
  @ApiPropertyOptional({ example: 'usuario@arfpme.org.br' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: 'João Silva Santos' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  nome?: string;

  @ApiPropertyOptional({ example: '(27) 99999-9999' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  telefone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  ativo?: boolean;

  @ApiPropertyOptional({ type: [String], description: 'IDs dos perfis' })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  perfilIds?: string[];
}
// ... imports existentes ...
export { UserFilterDto } from '../../common/dto/filter.dto';
