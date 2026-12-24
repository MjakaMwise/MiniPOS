import { ShopError } from './errors.ts';

// All money is kept in whole cents (KSh 12.50 = 1250) and all rates in
// hundredths of a per cent (16% = 1600), so nothing is ever rounded twice.

export type TaxMode = 'none' | 'included' | 'added';

export interface TaxSetting {
  mode: TaxMode;
  rate: number;
}

export type Discount = { type: 'amount'; cents: number } | { type: 'percent'; rate: number };

export interface SaleLine {
  priceCents: number;
  quantity: number;
}

export interface SaleTotals {
  subtotalCents: number;
  discountCents: number;
  taxCents: number;
  totalCents: number;
}

/** KSh 100,000,000: far above any sale, and low enough for exact sums. */
export const MAX_MONEY_CENTS = 10_000_000_000;
export const MAX_QUANTITY = 1_000_000;
export const FULL_RATE = 10_000;

/** Reads "1250", "1,250.50" or "12,50". Gives null when it is not an amount. */
export function parseMoney(text: string): number | null {
  const typed = text.trim().replace(/^ksh/i, '').replace(/\s/g, '');
  let plain = typed;
  if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(typed)) plain = typed.replace(/,/g, '');
  else if (/^\d+,\d{1,2}$/.test(typed)) plain = typed.replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(plain)) return null;
  const [shillings, cents = ''] = plain.split('.');
  const total = Number(shillings) * 100 + Number(cents.padEnd(2, '0'));
  return total <= MAX_MONEY_CENTS ? total : null;
}

/** Reads a per cent from 0 to 100, as hundredths of a per cent. */
export function parseRate(text: string): number | null {
  const rate = parseMoney(text.replace('%', ''));
  return rate !== null && rate <= FULL_RATE ? rate : null;
}

/** Reads a whole number of pieces. */
export function parseQuantity(text: string): number | null {
  const typed = text.trim();
  if (!/^\d+$/.test(typed)) return null;
  const quantity = Number(typed);
  return quantity <= MAX_QUANTITY ? quantity : null;
}

function plainNumber(hundredths: number): string {
  const whole = Math.floor(hundredths / 100);
  const rest = hundredths % 100;
  return rest === 0 ? String(whole) : `${whole}.${String(rest).padStart(2, '0')}`;
}

/** 1250 -> "12.50", for a text field that is opened again */
export const moneyToText = plainNumber;

export function formatMoney(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const amount = Math.abs(cents);
  const shillings = String(Math.floor(amount / 100)).replace(/\B(?=(\d{3})+$)/g, ',');
  return `${sign}KSh ${shillings}.${String(amount % 100).padStart(2, '0')}`;
}

/** 1600 -> "16%", 750 -> "7.5%" */
export function formatRate(rate: number): string {
  return `${rate / 100}%`;
}

/** amount * part / whole, rounded to the nearest cent (half a cent goes up) */
function share(amount: number, part: number, whole: number): number {
  return Math.floor((2 * amount * part + whole) / (2 * whole));
}

/**
 * What one piece costs on average after a delivery: the old stock at its old cost together
 * with the new pieces. When the old cost is not known, or nothing was left, it is the new cost.
 */
export function averageCost(
  stock: number,
  costCents: number | null,
  added: number,
  paidCents: number
): number {
  if (stock === 0 || costCents === null) return Math.round(paidCents / added);
  return Math.round((stock * costCents + paidCents) / (stock + added));
}

/** The average without a delivery that is taken back. It stays as it is when that gives no answer. */
export function costBeforeDelivery(
  stock: number,
  costCents: number | null,
  removed: number,
  paidCents: number | null
): number | null {
  const left = stock - removed;
  if (costCents === null || paidCents === null || left <= 0) return costCents;
  const worth = stock * costCents - paidCents;
  return worth > 0 ? Math.round(worth / left) : costCents;
}

export function calculateSale(
  lines: SaleLine[],
  discount: Discount | null,
  tax: TaxSetting
): SaleTotals {
  const subtotalCents = lines.reduce((sum, line) => sum + line.priceCents * line.quantity, 0);
  if (subtotalCents > MAX_MONEY_CENTS) throw new ShopError('errAmountTooBig');

  let discountCents = 0;
  if (discount) {
    const typed = discount.type === 'percent' ? discount.rate : discount.cents;
    const most = discount.type === 'percent' ? FULL_RATE : subtotalCents;
    if (!Number.isInteger(typed) || typed < 0 || typed > most) {
      throw new ShopError('errDiscountTooBig');
    }
    discountCents =
      discount.type === 'percent' ? share(subtotalCents, discount.rate, FULL_RATE) : discount.cents;
  }

  const afterDiscount = subtotalCents - discountCents;
  if (tax.mode === 'added') {
    const taxCents = share(afterDiscount, tax.rate, FULL_RATE);
    return { subtotalCents, discountCents, taxCents, totalCents: afterDiscount + taxCents };
  }
  const taxCents =
    tax.mode === 'included' ? share(afterDiscount, tax.rate, FULL_RATE + tax.rate) : 0;
  return { subtotalCents, discountCents, taxCents, totalCents: afterDiscount };
}

/** Round amounts a customer is likely to hand over, above the total. */
export function suggestCash(totalCents: number): number[] {
  const rounded = [100_00, 500_00, 1000_00].map((note) => Math.ceil(totalCents / note) * note);
  return [...new Set(rounded)].filter((amount) => amount > totalCents);
}

/** M-Pesa codes have 10 letters and digits. Gives null when it is not one. */
export function readMpesaCode(text: string): string | null {
  const code = text.replace(/\s/g, '').toUpperCase();
  return /^[A-Z0-9]{10}$/.test(code) ? code : null;
}
