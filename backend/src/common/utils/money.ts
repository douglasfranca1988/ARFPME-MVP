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

  static fromString(str: string): number {
    const clean = str.replace(/[^\d.,-]/g, '');
    if (clean.includes(',') && !clean.includes('.')) {
      return Math.round(parseFloat(clean.replace(',', '.')) * 100);
    }
    return Math.round(parseFloat(clean) * 100);
  }

  static zero(): Money {
    return new Money(0);
  }

  static fromCents(cents: number): Money {
    return new Money(cents / 100);
  }

  get cents(): number {
    return this._cents;
  }

  get reais(): number {
    return this._cents / 100;
  }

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

  percentage(percent: number): Money {
    return this.multiply(percent / 100);
  }

  equals(other: Money | number | string): boolean {
    const otherMoney = other instanceof Money ? other : new Money(other);
    return this._cents === otherMoney._cents;
  }

  toString(locale = 'pt-BR', currency = 'BRL'): string {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
    }).format(this.reais);
  }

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