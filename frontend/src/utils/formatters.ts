/**
 * Formatadores para padrão brasileiro
 */

export function formatCurrency(value: number | string): string {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(num);
}

export function formatCurrencySimple(value: number | string): string {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function parseCurrency(value: string): number {
  return parseFloat(value.replace(/[^\d,-]/g, '').replace(',', '.')) || 0;
}

export function formatCPF(cpf: string): string {
  const clean = cpf.replace(/\D/g, '');
  if (clean.length !== 11) return cpf;
  return clean.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
}

export function formatCNPJ(cnpj: string): string {
  const clean = cnpj.replace(/\D/g, '');
  if (clean.length !== 14) return cnpj;
  return clean.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
}

export function formatCEP(cep: string): string {
  const clean = cep.replace(/\D/g, '');
  if (clean.length !== 8) return cep;
  return clean.replace(/(\d{5})(\d{3})/, '$1-$2');
}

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

export function formatDate(date: string | Date, options?: Intl.DateTimeFormatOptions): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    ...options,
  });
}

export function formatDateTime(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatRelativeTime(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffMinutes = Math.floor(diffMs / (1000 * 60));

  if (diffDays > 0) {
    return diffDays === 1 ? 'ontem' : `${diffDays} dias atrás`;
  }
  if (diffHours > 0) {
    return `${diffHours}h atrás`;
  }
  if (diffMinutes > 0) {
    return `${diffMinutes}min atrás`;
  }
  return 'agora';
}

export function formatCompetence(competence: string): string {
  // Expected format: YYYY-MM
  const [year, month] = competence.split('-');
  if (!year || !month) return competence;
  const date = new Date(parseInt(year), parseInt(month) - 1);
  return date.toLocaleString('pt-BR', { month: 'long', year: 'numeric' });
}

export function formatStatus(status: string): { label: string; variant: 'default' | 'success' | 'warning' | 'danger' | 'secondary' } {
  const statusMap: Record<string, { label: string; variant: 'default' | 'success' | 'warning' | 'danger' | 'secondary' }> = {
    // Socio status
    ATIVO: { label: 'Ativo', variant: 'success' },
    INADIMPLENTE: { label: 'Inadimplente', variant: 'danger' },
    SUSPENSO: { label: 'Suspenso', variant: 'warning' },
    CANCELADO: { label: 'Cancelado', variant: 'secondary' },
    
    // Dependent status
    INATIVO: { label: 'Inativo', variant: 'secondary' },
    REMOVIDO_LIMITE_IDADE: { label: 'Removido por Idade', variant: 'danger' },
    
    // Cobranca status
    PENDENTE: { label: 'Pendente', variant: 'warning' },
    VENCIDA: { label: 'Vencida', variant: 'danger' },
    PAGA: { label: 'Paga', variant: 'success' },
    PARCIAL: { label: 'Parcial', variant: 'warning' },
    DESCONTO_FOLHA: { label: 'Desconto em Folha', variant: 'default' },
    
    // Payment status
    CONFIRMADO: { label: 'Confirmado', variant: 'success' },
    ESTORNADO: { label: 'Estornado', variant: 'danger' },
    REJEITADO: { label: 'Rejeitado', variant: 'danger' },
    
    // User status
    true: { label: 'Ativo', variant: 'success' },
    false: { label: 'Inativo', variant: 'secondary' },
  };

  return statusMap[status] || { label: status, variant: 'default' };
}

export function formatCategory(category: string): string {
  const map: Record<string, string> = {
    TITULAR: 'Titular',
    CONTRIBUINTE: 'Contribuinte',
    HONORARIO: 'Honorário',
  };
  return map[category] || category;
}

export function formatKinship(kinship: string): string {
  const map: Record<string, string> = {
    CONJUGE: 'Cônjuge',
    FILHO: 'Filho(a)',
    ENTEADO: 'Enteado(a)',
    PAI: 'Pai',
    MAE: 'Mãe',
    OUTRO: 'Outro',
  };
  return map[kinship] || kinship;
}

export function formatPaymentMethod(method: string): string {
  const map: Record<string, string> = {
    BOLETO: 'Boleto',
    PIX: 'PIX',
    FOLHA: 'Folha',
    MANUAL: 'Manual',
    DINHEIRO: 'Dinheiro',
    TRANSFERENCIA: 'Transferência',
    CARTAO_CREDITO: 'Cartão de Crédito',
    CARTAO_DEBITO: 'Cartão de Débito',
  };
  return map[method] || method;
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return str.slice(0, length) + '...';
}

export function generateInitials(name: string): string {
  return name
    .split(' ')
    .map(part => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function calculateAge(birthDate: string | Date): number {
  const birth = new Date(birthDate);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  
  return age;
}

export function isNearAgeLimit(birthDate: string | Date, limitAge: number, alertDays: number = 90): boolean {
  const birth = new Date(birthDate);
  const limitDate = new Date(birth);
  limitDate.setFullYear(limitDate.getFullYear() + limitAge);
  
  const today = new Date();
  const diffMs = limitDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  
  return diffDays >= 0 && diffDays <= alertDays;
}