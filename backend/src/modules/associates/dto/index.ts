import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsEnum, IsDateString, IsEmail, IsBoolean, ValidateNested, IsArray, MinLength, MaxLength, Matches } from 'class-validator';
import { Type } from 'class-transformer';
import { SocioFilterDto as AssociateFilterDto } from '../../../common/dto/filter.dto';

export class EnderecoDto {
  @ApiProperty({ example: '29980-000' })
  @IsString()
  @Matches(/^\d{5}-?\d{3}$/, { message: 'CEP inválido' })
  cep: string;

  @ApiProperty({ example: 'Rua das Flores' })
  @IsString()
  rua: string;

  @ApiProperty({ example: '100' })
  @IsString()
  numero: string;

  @ApiPropertyOptional({ example: 'Apto 101' })
  @IsOptional()
  @IsString()
  complemento?: string;

  @ApiProperty({ example: 'Centro' })
  @IsString()
  bairro: string;

  @ApiProperty({ example: 'Ecoporanga' })
  @IsString()
  cidade: string;

  @ApiProperty({ example: 'ES' })
  @IsString()
  @Matches(/^[A-Z]{2}$/, { message: 'UF deve ter 2 letras' })
  uf: string;
}

export class VinculoPmDto {
  @ApiProperty({ example: 'Cabo' })
  @IsString()
  postoGraduacao: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  matriculaFuncional: string;

  @ApiProperty({ example: '10º BPM' })
  @IsString()
  lotacaoUnidade: string;

  @ApiProperty({ enum: ['TITULAR', 'CONJUGE', 'FILHO', 'PAI', 'MAE', 'OUTRO'] })
  @IsEnum(['TITULAR', 'CONJUGE', 'FILHO', 'PAI', 'MAE', 'OUTRO'])
  parentescoPolicial: string;
}

export class AutorizacaoDescontoFolhaInputDto {
  @ApiProperty({ example: '123456' })
  @IsString()
  matriculaDesconto: string;

  @ApiProperty({ example: '2024-01-15' })
  @IsDateString()
  dataAutorizacao: string;

  @ApiProperty({ description: 'Arquivo do termo assinado' })
  termoArquivo: {
    url: string;
    nome: string;
  };
}

export class CreateAssociateDto {
  @ApiProperty({ example: 'João Silva Santos' })
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  nomeCompleto: string;

  @ApiProperty({ example: '123.456.789-00' })
  @IsString()
  @Matches(/^\d{3}\.?\d{3}\.?\d{3}-?\d{2}$/, { message: 'CPF inválido' })
  cpf: string;

  @ApiPropertyOptional({ example: '1234567' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  rg?: string;

  @ApiProperty({ example: '1980-05-15' })
  @IsDateString()
  dataNascimento: string;

  @ApiProperty({ enum: ['M', 'F', 'O'] })
  @IsEnum(['M', 'F', 'O'])
  sexo: string;

  @ApiProperty({ enum: ['SOLTEIRO', 'CASADO', 'DIVORCIADO', 'VIUVO', 'UNIAO_ESTAVEL'] })
  @IsEnum(['SOLTEIRO', 'CASADO', 'DIVORCIADO', 'VIUVO', 'UNIAO_ESTAVEL'])
  estadoCivil: string;

  @ApiProperty({ example: '(27) 99999-9999' })
  @IsString()
  @Matches(/^\(\d{2}\)\s?\d{4,5}-?\d{4}$/, { message: 'Telefone inválido' })
  telefone: string;

  @ApiPropertyOptional({ example: '(27) 99999-9999' })
  @IsOptional()
  @IsString()
  @Matches(/^\(\d{2}\)\s?\d{4,5}-?\d{4}$/, { message: 'WhatsApp inválido' })
  whatsapp?: string;

  @ApiPropertyOptional({ example: 'joao@email.com' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiProperty({ example: '2020-01-15' })
  @IsDateString()
  dataAdmissao: string;

  @ApiProperty({ enum: ['TITULAR', 'CONTRIBUINTE', 'HONORARIO'] })
  @IsEnum(['TITULAR', 'CONTRIBUINTE', 'HONORARIO'])
  categoria: string;

  @ApiPropertyOptional({ example: 'Observações do sócio' })
  @IsOptional()
  @IsString()
  observacoes?: string;

  @ApiProperty({ type: EnderecoDto })
  @ValidateNested()
  @Type(() => EnderecoDto)
  endereco: EnderecoDto;

  @ApiPropertyOptional({ type: VinculoPmDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => VinculoPmDto)
  vinculoPm?: VinculoPmDto;

  @ApiProperty({ example: 'uuid-do-plano' })
  @IsString()
  categoriaPlanoId: string;

  @ApiPropertyOptional({ description: 'Autoriza desconto em folha?' })
  @IsOptional()
  @IsBoolean()
  autorizaDescontoFolha?: boolean;

  @ApiPropertyOptional({ type: AutorizacaoDescontoFolhaInputDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => AutorizacaoDescontoFolhaInputDto)
  autorizacaoDescontoFolha?: AutorizacaoDescontoFolhaInputDto;
}

export class UpdateAssociateDto {
  @ApiPropertyOptional({ example: 'João Silva Santos' })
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

  @ApiPropertyOptional({ example: '1234567' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  rg?: string;

  @ApiPropertyOptional({ example: '1980-05-15' })
  @IsOptional()
  @IsDateString()
  dataNascimento?: string;

  @ApiPropertyOptional({ enum: ['M', 'F', 'O'] })
  @IsOptional()
  @IsEnum(['M', 'F', 'O'])
  sexo?: string;

  @ApiPropertyOptional({ enum: ['SOLTEIRO', 'CASADO', 'DIVORCIADO', 'VIUVO', 'UNIAO_ESTAVEL'] })
  @IsOptional()
  @IsEnum(['SOLTEIRO', 'CASADO', 'DIVORCIADO', 'VIUVO', 'UNIAO_ESTAVEL'])
  estadoCivil?: string;

  @ApiPropertyOptional({ example: '(27) 99999-9999' })
  @IsOptional()
  @IsString()
  @Matches(/^\(\d{2}\)\s?\d{4,5}-?\d{4}$/, { message: 'Telefone inválido' })
  telefone?: string;

  @ApiPropertyOptional({ example: '(27) 99999-9999' })
  @IsOptional()
  @IsString()
  @Matches(/^\(\d{2}\)\s?\d{4,5}-?\d{4}$/, { message: 'WhatsApp inválido' })
  whatsapp?: string;

  @ApiPropertyOptional({ example: 'joao@email.com' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: '2020-01-15' })
  @IsOptional()
  @IsDateString()
  dataAdmissao?: string;

  @ApiPropertyOptional({ enum: ['TITULAR', 'CONTRIBUINTE', 'HONORARIO'] })
  @IsOptional()
  @IsEnum(['TITULAR', 'CONTRIBUINTE', 'HONORARIO'])
  categoria?: string;

  @ApiPropertyOptional({ example: 'Observações atualizadas' })
  @IsOptional()
  @IsString()
  observacoes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  fotoUrl?: string;

  @ApiPropertyOptional({ type: EnderecoDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => EnderecoDto)
  endereco?: EnderecoDto;

  @ApiPropertyOptional({ type: VinculoPmDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => VinculoPmDto)
  vinculoPm?: VinculoPmDto;

  @ApiPropertyOptional({ example: 'uuid-do-plano' })
  @IsOptional()
  @IsString()
  categoriaPlanoId?: string;
}

export class UpdateStatusDto {
  @ApiProperty({ enum: ['ATIVO', 'INADIMPLENTE', 'SUSPENSO', 'CANCELADO'] })
  @IsEnum(['ATIVO', 'INADIMPLENTE', 'SUSPENSO', 'CANCELADO'])
  status: string;

  @ApiPropertyOptional({ example: 'Pagamento em atraso' })
  @IsOptional()
  @IsString()
  motivo?: string;
}

export class UpdateDescontoFolhaDto {
  @ApiProperty({ description: 'Autoriza desconto em folha?' })
  @IsBoolean()
  autorizaDescontoFolha: boolean;

  @ApiPropertyOptional({ example: '123456' })
  @IsOptional()
  @IsString()
  matriculaDesconto?: string;

  @ApiPropertyOptional({ example: '2024-01-15' })
  @IsOptional()
  @IsDateString()
  dataAutorizacao?: string;

  @ApiPropertyOptional({ description: 'Arquivo do termo assinado' })
  @IsOptional()
  @ValidateNested()
  @Type(() => AutorizacaoDescontoFolhaInputDto)
  termoArquivo?: AutorizacaoDescontoFolhaInputDto;

  @ApiPropertyOptional({ example: 'Solicitação do sócio' })
  @IsOptional()
  @IsString()
  motivo?: string;
}

export { SocioFilterDto as AssociateFilterDto } from '../../../common/dto/filter.dto';