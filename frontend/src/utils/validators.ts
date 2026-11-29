import { z } from 'zod';

/**
 * Validadores Zod para uso no frontend (compartilhados com backend)
 */

// CPF validation
export const cpfSchema = z.string().refine((cpf) => {
  const clean = cpf.replace(/\D/g, '');
  if (clean.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(clean)) return false; // All same digits
  
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += parseInt(clean[i]) * (10 - i);
  }
  let digit = (sum * 10) % 11;
  if (digit === 10) digit = 0;
  if (digit !== parseInt(clean[9])) return false;
  
  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += parseInt(clean[i]) * (11 - i);
  }
  digit = (sum * 10) % 11;
  if (digit === 10) digit = 0;
  if (digit !== parseInt(clean[10])) return false;
  
  return true;
}, 'CPF inválido');

// CNPJ validation
export const cnpjSchema = z.string().refine((cnpj) => {
  const clean = cnpj.replace(/\D/g, '');
  if (clean.length !== 14) return false;
  if (/^(\d)\1{13}$/.test(clean)) return false;
  
  const weights1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const weights2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += parseInt(clean[i]) * weights1[i];
  }
  let digit = sum % 11;
  digit = digit < 2 ? 0 : 11 - digit;
  if (digit !== parseInt(clean[12])) return false;
  
  sum = 0;
  for (let i = 0; i < 13; i++) {
    sum += parseInt(clean[i]) * weights2[i];
  }
  digit = sum % 11;
  digit = digit < 2 ? 0 : 11 - digit;
  if (digit !== parseInt(clean[13])) return false;
  
  return true;
}, 'CNPJ inválido');

// CEP validation
export const cepSchema = z.string().regex(/^\d{5}-?\d{3}$/, 'CEP inválido (00000-000)');

// Phone validation
export const phoneSchema = z.string().regex(/^\(\d{2}\)\s?\d{4,5}-?\d{4}$/, 'Telefone inválido ((XX) XXXXX-XXXX)');

// Email validation
export const emailSchema = z.string().email('E-mail inválido');

// Password validation (min 8, uppercase, lowercase, number, special)
export const passwordSchema = z.string()
  .min(8, 'Mínimo 8 caracteres')
  .regex(/[A-Z]/, 'Deve conter maiúscula')
  .regex(/[a-z]/, 'Deve conter minúscula')
  .regex(/[0-9]/, 'Deve conter número')
  .regex(/[@$!%*?&]/, 'Deve conter caractere especial (@$!%*?&)');

// Date validation (not future)
export const pastDateSchema = z.string().refine((date) => {
  const input = new Date(date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return input <= today;
}, 'Data não pode ser futura');

// Date validation (not past)
export const futureDateSchema = z.string().refine((date) => {
  const input = new Date(date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return input >= today;
}, 'Data não pode ser passada');

// Age validation
export const ageSchema = (minAge: number, maxAge?: number) => z.string().refine((date) => {
  const birth = new Date(date);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  if (age < minAge) return false;
  if (maxAge && age > maxAge) return false;
  return true;
}, `Idade deve ser ${maxAge ? `entre ${minAge} e ${maxAge}` : `mínima ${minAge}`} anos`);

// Money validation (positive)
export const positiveMoneySchema = z.number().positive('Valor deve ser positivo').max(99999999.99, 'Valor muito alto');

// Percent validation (0-100)
export const percentSchema = z.number().min(0, 'Mínimo 0%').max(100, 'Máximo 100%');

// Year validation
export const yearSchema = z.number().int().min(1900).max(new Date().getFullYear() + 1);

// Month validation
export const monthSchema = z.number().int().min(1).max(12);

// Day validation (1-31)
export const daySchema = z.number().int().min(1).max(31);

// UUID validation
export const uuidSchema = z.string().uuid('ID inválido');

// File validation
export const fileSchema = (maxSizeMB: number = 10, allowedTypes: string[] = ['application/pdf', 'image/jpeg', 'image/png']) =>
  z.instanceof(File).refine((file) => file.size <= maxSizeMB * 1024 * 1024, `Tamanho máximo ${maxSizeMB}MB`)
    .refine((file) => allowedTypes.includes(file.type), 'Tipo de arquivo não permitido');

// Common schemas for forms
export const addressSchema = z.object({
  cep: cepSchema,
  rua: z.string().min(2, 'Rua é obrigatória'),
  numero: z.string().min(1, 'Número é obrigatório'),
  complemento: z.string().optional(),
  bairro: z.string().min(2, 'Bairro é obrigatório'),
  cidade: z.string().min(2, 'Cidade é obrigatória'),
  uf: z.string().length(2, 'UF deve ter 2 letras').toUpperCase(),
});

export const enderecoSchema = addressSchema; // Alias em português

export const vinculoPmSchema = z.object({
  postoGraduacao: z.string().min(2, 'Posto/Graduação é obrigatório'),
  matriculaFuncional: z.string().min(1, 'Matrícula funcional é obrigatória'),
  lotacaoUnidade: z.string().min(2, 'Lotação/Unidade é obrigatória'),
  parentescoPolicial: z.enum(['TITULAR', 'CONJUGE', 'FILHO', 'PAI', 'MAE', 'OUTRO']),
});

export const autorizacaoDescontoFolhaSchema = z.object({
  matriculaDesconto: z.string().min(1, 'Matrícula para desconto é obrigatória'),
  dataAutorizacao: pastDateSchema,
  termoArquivo: z.object({
    url: z.string().url('URL inválida'),
    nome: z.string().min(1, 'Nome do arquivo é obrigatório'),
  }),
});

export const socioCreateSchema = z.object({
  nomeCompleto: z.string().min(2, 'Nome é obrigatório').max(200),
  cpf: cpfSchema,
  rg: z.string().max(20).optional(),
  dataNascimento: z.string().refine((d) => !isNaN(Date.parse(d)), 'Data inválida'),
  sexo: z.enum(['M', 'F', 'O']),
  estadoCivil: z.enum(['SOLTEIRO', 'CASADO', 'DIVORCIADO', 'VIUVO', 'UNIAO_ESTAVEL']),
  telefone: phoneSchema,
  whatsapp: phoneSchema.optional(),
  email: emailSchema.optional(),
  dataAdmissao: pastDateSchema,
  categoria: z.enum(['TITULAR', 'CONTRIBUINTE', 'HONORARIO']),
  observacoes: z.string().optional(),
  endereco: addressSchema,
  vinculoPm: vinculoPmSchema.optional(),
  categoriaPlanoId: uuidSchema,
  autorizaDescontoFolha: z.boolean().optional(),
  autorizacaoDescontoFolha: autorizacaoDescontoFolhaSchema.optional(),
});

export const socioUpdateSchema = socioCreateSchema.partial();

export const dependenteCreateSchema = z.object({
  nomeCompleto: z.string().min(2, 'Nome é obrigatório').max(200),
  cpf: cpfSchema.optional(),
  dataNascimento: z.string().refine((d) => !isNaN(Date.parse(d)), 'Data inválida'),
  parentescoTipo: z.enum(['CONJUGE', 'FILHO', 'ENTEADO', 'PAI', 'MAE', 'OUTRO']),
  fotoUrl: z.string().url().optional(),
});

export const dependenteUpdateSchema = dependenteCreateSchema.partial().extend({
  status: z.enum(['ATIVO', 'INATIVO', 'REMOVIDO_LIMITE_IDADE']).optional(),
});

export const planoCreateSchema = z.object({
  nome: z.string().min(2, 'Nome é obrigatório').max(50),
  descricao: z.string().optional(),
  valorMensal: positiveMoneySchema,
  diaVencimento: daySchema,
  permiteDescontoFolha: z.boolean().default(false),
  categoriaPaiId: uuidSchema.optional(),
  regrasDependentes: z.array(z.object({
    parentescoTipo: z.enum(['CONJUGE', 'FILHO', 'ENTEADO', 'PAI', 'MAE', 'OUTRO']),
    idadeLimite: z.number().int().min(0).max(100).optional(),
    valorAdicional: positiveMoneySchema,
    percentualDesconto: percentSchema.optional(),
    obrigatorio: z.boolean().default(false),
  })).optional(),
});

export const planoUpdateSchema = planoCreateSchema.partial();

export const cobrancaFilterSchema = z.object({
  search: z.string().optional(),
  status: z.enum(['PENDENTE', 'VENCIDA', 'PAGA', 'PARCIAL', 'CANCELADA', 'DESCONTO_FOLHA']).optional(),
  formaCobranca: z.enum(['BOLETO', 'PIX', 'FOLHA', 'MANUAL']).optional(),
  competenciaId: uuidSchema.optional(),
  socioId: uuidSchema.optional(),
  vencimentoInicio: z.string().optional(),
  vencimentoFim: z.string().optional(),
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(20),
  sortBy: z.string().default('dataVencimento'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const pagamentoFilterSchema = z.object({
  search: z.string().optional(),
  status: z.enum(['CONFIRMADO', 'PENDENTE', 'ESTORNADO', 'REJEITADO']).optional(),
  formaPagamento: z.enum(['BOLETO', 'PIX', 'DINHEIRO', 'TRANSFERENCIA', 'FOLHA', 'CARTAO_CREDITO', 'CARTAO_DEBITO']).optional(),
  cobrancaId: uuidSchema.optional(),
  dataPagamentoInicio: z.string().optional(),
  dataPagamentoFim: z.string().optional(),
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(20),
  sortBy: z.string().default('dataPagamento'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const relatorioFilterSchema = z.object({
  competenciaId: uuidSchema.optional(),
  socioId: uuidSchema.optional(),
  descontoFolha: z.enum(['TODOS', 'SIM', 'NAO']).optional(),
  status: z.string().optional(),
  categoria: z.string().optional(),
  postoGraduacao: z.string().optional(),
  lotacaoUnidade: z.string().optional(),
  formato: z.enum(['PDF', 'EXCEL', 'CSV']).default('PDF'),
});

// Type inference helpers
export type CPF = z.infer<typeof cpfSchema>;
export type CNPJ = z.infer<typeof cnpjSchema>;
export type CEP = z.infer<typeof cepSchema>;
export type Phone = z.infer<typeof phoneSchema>;
export type Email = z.infer<typeof emailSchema>;
export type Password = z.infer<typeof passwordSchema>;
export type Address = z.infer<typeof addressSchema>;
export type VinculoPM = z.infer<typeof vinculoPmSchema>;
export type AutorizacaoDescontoFolha = z.infer<typeof autorizacaoDescontoFolhaSchema>;
export type SocioCreate = z.infer<typeof socioCreateSchema>;
export type SocioUpdate = z.infer<typeof socioUpdateSchema>;
export type DependenteCreate = z.infer<typeof dependenteCreateSchema>;
export type DependenteUpdate = z.infer<typeof dependenteUpdateSchema>;
export type PlanoCreate = z.infer<typeof planoCreateSchema>;
export type PlanoUpdate = z.infer<typeof planoUpdateSchema>;
export type CobrancaFilter = z.infer<typeof cobrancaFilterSchema>;
export type PagamentoFilter = z.infer<typeof pagamentoFilterSchema>;
export type RelatorioFilter = z.infer<typeof relatorioFilterSchema>;