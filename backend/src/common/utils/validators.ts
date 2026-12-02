import { cpf as cpfValidator } from 'cpf-cnpj-validator';

/**
 * Valida CPF (com ou sem formatação)
 */
export function isValidCPF(cpf: string): boolean {
  if (!cpf) return false;
  const cleanCPF = cpf.replace(/\D/g, '');
  return cpfValidator.isValid(cleanCPF);
}

/**
 * Formata CPF para 000.000.000-00
 */
export function formatCPF(cpf: string): string {
  const clean = cpf.replace(/\D/g, '');
  if (clean.length !== 11) return cpf;
  return clean.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
}

/**
 * Remove formatação do CPF
 */
export function cleanCPF(cpf: string): string {
  return cpf.replace(/\D/g, '');
}

/**
 * Valida CNPJ
 */
export function isValidCNPJ(cnpj: string): boolean {
  if (!cnpj) return false;
  const clean = cnpj.replace(/\D/g, '');
  return clean.length === 14; // Simple validation, can use cpf-cnpj-validator for full
}

/**
 * Formata CNPJ para 00.000.000/0000-00
 */
export function formatCNPJ(cnpj: string): string {
  const clean = cnpj.replace(/\D/g, '');
  if (clean.length !== 14) return cnpj;
  return clean.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
}

/**
 * Valida CEP
 */
export function isValidCEP(cep: string): boolean {
  if (!cep) return false;
  const clean = cep.replace(/\D/g, '');
  return clean.length === 8;
}

/**
 * Formata CEP para 00000-000
 */
export function formatCEP(cep: string): string {
  const clean = cep.replace(/\D/g, '');
  if (clean.length !== 8) return cep;
  return clean.replace(/(\d{5})(\d{3})/, '$1-$2');
}

/**
 * Valida telefone brasileiro
 */
export function isValidPhone(phone: string): boolean {
  if (!phone) return false;
  const clean = phone.replace(/\D/g, '');
  // 10 ou 11 dígitos (com DDD)
  return clean.length === 10 || clean.length === 11;
}

/**
 * Formata telefone para (XX) XXXXX-XXXX ou (XX) XXXX-XXXX
 */
export function formatPhone(phone: string): string {
  const clean = phone.replace(/\D/g, '');
  if (clean.length === 11) {
    return clean.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
  }
  if (clean.length === 10) {
    return clean.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
  }
  return phone;
}

/**
 * Valida email
 */
export function isValidEmail(email: string): boolean {
  if (!email) return false;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Gera número de matrícula sequencial
 */
export function generateMatricula(lastMatricula?: string): string {
  const year = new Date().getFullYear().toString().slice(-2);
  let sequence = 1;

  if (lastMatricula) {
    const match = lastMatricula.match(/(\d{4})$/);
    if (match) {
      sequence = parseInt(match[1], 10) + 1;
    }
  }

  return `${year}${String(sequence).padStart(4, '0')}`;
}

/**
 * Calcula idade a partir da data de nascimento
 */
export function calculateAge(birthDate: Date | string): number {
  const birth = new Date(birthDate);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }

  return age;
}

/**
 * Verifica se está próximo do limite de idade (dentro de X dias)
 */
export function isNearAgeLimit(birthDate: Date | string, limitAge: number, alertDays: number): boolean {
  const birth = new Date(birthDate);
  const limitDate = new Date(birth);
  limitDate.setFullYear(limitDate.getFullYear() + limitAge);

  const today = new Date();
  const diffTime = limitDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  return diffDays >= 0 && diffDays <= alertDays;
}

/**
 * Formata valor monetário para BRL
 */
export function formatCurrency(value: number | string): string {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(num);
}

/**
 * Converte valor monetário string para number (centavos)
 */
export function parseCurrency(value: string): number {
  return Math.round(parseFloat(value.replace(/[^\d,-]/g, '').replace(',', '.')) * 100);
}

/**
 * Formata data para dd/mm/aaaa
 */
export function formatDateBR(date: Date | string): string {
  const d = new Date(date);
  return d.toLocaleDateString('pt-BR');
}

/**
 * Formata data e hora para dd/mm/aaaa HH:MM
 */
export function formatDateTimeBR(date: Date | string): string {
  const d = new Date(date);
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Parse date from dd/mm/aaaa to Date object
 */
export function parseDateBR(dateStr: string): Date | null {
  const match = dateStr.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const [, day, month, year] = match;
  return new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
}

/**
 * Gera competência (YYYY-MM) a partir de data
 */
export function getCompetencia(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Calcula data de vencimento baseada no dia do mês
 */
export function calculateDueDate(referenceDate: Date, dueDay: number): Date {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();
  const lastDayOfMonth = new Date(year, month + 1, 0).getDate();
  const day = Math.min(dueDay, lastDayOfMonth);
  return new Date(year, month, day);
}

/**
 * Calcula juros e multa
 */
export function calculateLateFees(
  principal: number,
  daysLate: number,
  monthlyInterestRate: number,
  fineRate: number,
  dailyInterestRate?: number,
): { juros: number; multa: number; total: number } {
  const multa = (principal * fineRate) / 100;

  let juros: number;
  if (dailyInterestRate) {
    juros = (principal * dailyInterestRate * daysLate) / 100;
  } else {
    // Juros mensal convertido para diário (aproximado)
    const dailyRate = monthlyInterestRate / 30;
    juros = (principal * dailyRate * daysLate) / 100;
  }

  return {
    juros: Math.round(juros * 100) / 100,
    multa: Math.round(multa * 100) / 100,
    total: Math.round((juros + multa) * 100) / 100,
  };
}

/**
 * Sanitiza string para busca (remove acentos, caracteres especiais)
 */
export function sanitizeSearch(query: string): string {
  return query
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove acentos
    .replace(/[^\w\s]/g, '') // Remove pontuação
    .trim()
    .toLowerCase();
}

/**
 * Gera slug a partir de string
 */
export function generateSlug(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}