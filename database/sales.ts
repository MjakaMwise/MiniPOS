import type { CartItem } from '../lib/cart.ts';
import { ShopError } from '../lib/errors.ts';
import {
  calculateSale,
  formatMoney,
  readMpesaCode,
  type Discount,
  type SaleTotals,
  type TaxSetting,
} from '../lib/money.ts';
import type { SqlDatabase } from './client.ts';
import { getProduct, moveStock } from './products.ts';

export type Payment =
  | { method: 'cash'; receivedCents: number }
  | { method: 'mpesa'; code: string };

export interface SaleInput {
  items: CartItem[];
  discount: Discount | null;
  tax: TaxSetting;
  payment: Payment;
  /** The total that was on the screen when the customer paid */
  expectedTotalCents: number;
}

export interface SavedSale extends SaleTotals {
  id: number;
  payment: Payment;
  changeCents: number;
}

/**
 * Stores a sale, its items and the new stock. Run it inside ShopDatabase.write:
 * when anything is wrong it throws, and then nothing is stored.
 */
export async function createSale(
  db: SqlDatabase,
  input: SaleInput,
  now = Date.now()
): Promise<SavedSale> {
  if (input.items.length === 0) throw new ShopError('errEmptyCart');

  // Names, prices and stock come from the shop's records, not from the screen
  const lines = [];
  for (const { productId, quantity } of input.items) {
    if (!Number.isInteger(quantity) || quantity < 1) throw new ShopError('errQuantity');
    const product = await getProduct(db, productId);
    await moveStock(db, product, -quantity, now);
    lines.push({ product, quantity, priceCents: product.priceCents });
  }

  const totals = calculateSale(lines, input.discount, input.tax);
  if (totals.totalCents !== input.expectedTotalCents) throw new ShopError('errTotalChanged');

  const payment = await checkPayment(db, input.payment, totals.totalCents);
  const { lastInsertRowId: id } = await db.runAsync(
    `INSERT INTO sales (created_at, item_count, subtotal_cents, discount_cents, discount_rate,
       tax_mode, tax_rate, tax_cents, total_cents, payment_method, cash_received_cents, mpesa_code)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      now,
      lines.reduce((sum, line) => sum + line.quantity, 0),
      totals.subtotalCents,
      totals.discountCents,
      input.discount?.type === 'percent' ? input.discount.rate : null,
      input.tax.mode,
      input.tax.mode === 'none' ? 0 : input.tax.rate,
      totals.taxCents,
      totals.totalCents,
      payment.method,
      payment.method === 'cash' ? payment.receivedCents : null,
      payment.method === 'mpesa' ? payment.code : null,
    ]
  );
  for (const { product, quantity, priceCents } of lines) {
    await db.runAsync(
      `INSERT INTO sale_items (sale_id, product_id, product_name, quantity, unit_price_cents, line_total_cents)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, product.id, product.name, quantity, priceCents, quantity * priceCents]
    );
  }

  const changeCents =
    payment.method === 'cash' ? payment.receivedCents - totals.totalCents : 0;
  return { ...totals, id, payment, changeCents };
}

async function checkPayment(db: SqlDatabase, payment: Payment, totalCents: number): Promise<Payment> {
  if (payment.method === 'cash') {
    if (!Number.isInteger(payment.receivedCents) || payment.receivedCents < totalCents) {
      throw new ShopError('errCashTooLow', { total: formatMoney(totalCents) });
    }
    return payment;
  }
  // The shape of the code is checked, and that it is new. Whether the money came is not.
  const code = readMpesaCode(payment.code);
  if (!code) throw new ShopError('errMpesaCode');
  const used = await db.getFirstAsync<{ id: number; total: number }>(
    'SELECT id, total_cents AS total FROM sales WHERE mpesa_code = ?',
    [code]
  );
  if (used) throw new ShopError('errMpesaUsed', { sale: used.id, total: formatMoney(used.total) });
  return { method: 'mpesa', code };
}

/** What was sold since the start of today and of this week (weeks start on Sunday). */
export async function salesTotals(
  db: SqlDatabase,
  now = new Date()
): Promise<{ todayCents: number; weekCents: number }> {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const week = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
  const row = await db.getFirstAsync<{ todayCents: number; weekCents: number }>(
    `SELECT COALESCE(SUM(CASE WHEN created_at >= ? THEN total_cents END), 0) AS todayCents,
            COALESCE(SUM(total_cents), 0) AS weekCents
     FROM sales WHERE created_at >= ?`,
    [today.getTime(), week.getTime()]
  );
  return row ?? { todayCents: 0, weekCents: 0 };
}
