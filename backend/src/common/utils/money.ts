/**
 * Value Object para valores monetários em centavos (inteiro)
 * Evita problemas de precisão com float
 */

export class Money {
  private readonly _cents: number;

  constructor(value: number | string | Money) {
    if (value instanceof Money) {
      this._cents = value._cents;
    } else if (typeof value === 'string') {
      this._cents = Money.fromString(value);
    } else {
      this._cents = Math.round(value * 100);
    }
  }

  static fromCents(cents: number): Money {
    const money = Object.create(Money.prototype);
    money._cents = cents;
    return money;
  }

  static fromReais(reais: number): Money {
    return new Money(reais);
  }

  static fromString(str: string): number {
    // Remove tudo que não é dígito, vírgula ou ponto
    const clean = str.replace(/[^\d.,-]/g, '');
    // Se tem vírgula, assume formato brasileiro (1.234,56)
    if (clean.includes(',') && !clean.includes('.')) {
      return Math.round(parseFloat(clean.replace(',', '.')) * 100);
    }
    // Se tem ponto e vírgula, assume ponto como milhar
    if (clean.includes('.') && clean.includes(',')) {
      return Math.round(parseFloat(clean.replace(/\./g, '').replace(',', '.')) * 100);
    }
    // Se só tem ponto, pode ser decimal ou milhar
    const parts = clean.split('.');
    if (parts.length === 2 && parts[1].length === 2) {
      // Provavelmente decimal: 1234.56
      return Math.round(parseFloat(clean) * 100);
    }
    // Default: assume reais inteiros
    return Math.round(parseFloat(clean) * 100);
  }

  static zero(): Money {
    return new Money(0);
  }

  get cents(): number {
    return this._cents;
  }

  get reais(): number {
    return this._cents / 100;
  }

  // Operações aritméticas
  add(other: Money | number | string): Money {
    const otherMoney = other instanceof Money ? other : new Money(other);
    return Money.fromCents(this._cents + otherMoney._cents);
  }

  subtract(other: Money | number | string): Money {
    const otherMoney = other instanceof Money ? other : new Money(other);
    return Money.fromCents(this._cents - otherMoney._cents);
  }

  multiply(factor: number): Money {
    return Money.fromCents(Math.round(this._cents * factor));
  }

  divide(divisor: number): Money {
    if (divisor === 0) throw new Error('Division by zero');
    return Money.fromCents(Math.round(this._cents / divisor));
  }

  percentage(percent: number): Money {
    return this.multiply(percent / 100);
  }

  // Comparações
  equals(other: Money | number | string): boolean {
    const otherMoney = other instanceof Money ? other : new Money(other);
    return this._cents === otherMoney._cents;
  }

  greaterThan(other: Money | number | string): boolean {
    const otherMoney = other instanceof Money ? other : new Money(other);
    return this._cents > otherMoney._cents;
  }

  greaterThanOrEqual(other: Money | number | string): boolean {
    const otherMoney = other instanceof Money ? other : new Money(other);
    return this._cents >= otherMoney._cents;
  }

  lessThan(other: Money | number | string): boolean {
    const otherMoney = other instanceof Money ? other : new Money(other);
    return this._cents < otherMoney._cents;
  }

  lessThanOrEqual(other: Money | number | string): boolean {
    const otherMoney = other instanceof Money ? other : new Money(other);
    return this._cents <= otherMoney._cents;
  }

  isZero(): boolean {
    return this._cents === 0;
  }

  isPositive(): boolean {
    return this._cents > 0;
  }

  isNegative(): boolean {
    return this._cents < 0;
  }

  abs(): Money {
    return Money.fromCents(Math.abs(this._cents));
  }

  negate(): Money {
    return Money.fromCents(-this._cents);
  }

  // Formatação
  toString(locale = 'pt-BR', currency = 'BRL'): string {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
    }).format(this.reais);
  }

  toReaisString(): string {
    return this.reais.toFixed(2).replace('.', ',');
  }

  toCentsString(): string {
    return this._cents.toString();
  }

  // Serialização
  toJSON(): number {
    return this.reais;
  }

  toPrisma(): number {
    return this.reais;
  }

  static fromPrisma(value: number | null | undefined): Money {
    if (value === null || value === undefined) return Money.zero();
    return new Money(value);
  }
}

// Operadores para uso mais natural
export function add(a: Money | number | string, b: Money | number | string): Money {
  return new Money(a).add(b);
}

export function subtract(a: Money | number | string, b: Money | number | string): Money {
  return new Money(a).subtract(b);
}

export function multiply(a: Money | number | string, factor: number): Money {
  return new Money(a).multiply(factor);
}

export function percentage(a: Money | number | string, percent: number): Money {
  return new Money(a).percentage(percent);
}