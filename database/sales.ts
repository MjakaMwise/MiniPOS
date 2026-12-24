import type { CartItem } from '../lib/cart.ts';
import { ShopError } from '../lib/errors.ts';
import {
  calculateSale,
  formatMoney,
  readMpesaCode,
  type Discount,
  type SaleTotals,
  type TaxMode,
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
  staffName: string;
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
    if (!product.active) throw new ShopError('errProductOff', { name: product.name });
    await moveStock(db, product, -quantity, now);
    lines.push({ product, quantity, priceCents: product.priceCents });
  }

  const totals = calculateSale(lines, input.discount, input.tax);
  if (totals.totalCents !== input.expectedTotalCents) throw new ShopError('errTotalChanged');

  const payment = await checkPayment(db, input.payment, totals.totalCents);
  const { lastInsertRowId: id } = await db.runAsync(
    `INSERT INTO sales (created_at, staff_name, item_count, subtotal_cents, discount_cents, discount_rate,
       tax_mode, tax_rate, tax_cents, total_cents, payment_method, cash_received_cents, mpesa_code)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      now,
      input.staffName,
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
      `INSERT INTO sale_items (sale_id, product_id, product_name, quantity, unit_price_cents, line_total_cents, unit_cost_cents)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, product.id, product.name, quantity, priceCents, quantity * priceCents, product.costCents]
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
    'SELECT id, total_cents AS total FROM sales WHERE mpesa_code = ? AND cancelled_at IS NULL',
    [code]
  );
  if (used) throw new ShopError('errMpesaUsed', { sale: used.id, total: formatMoney(used.total) });
  return { method: 'mpesa', code };
}

export interface SaleRecord extends SaleTotals {
  id: number;
  createdAt: number;
  staffName: string;
  itemCount: number;
  taxMode: TaxMode;
  taxRate: number;
  paymentMethod: Payment['method'];
  cashReceivedCents: number | null;
  mpesaCode: string | null;
  cancelledAt: number | null;
  cancelledBy: string | null;
  cancelReason: string | null;
}

export interface SaleItem {
  id: number;
  productName: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
}

export interface SaleWithItems {
  sale: SaleRecord;
  items: SaleItem[];
}

const COLUMNS = `id, created_at AS createdAt, staff_name AS staffName, item_count AS itemCount,
  subtotal_cents AS subtotalCents, discount_cents AS discountCents, tax_mode AS taxMode,
  tax_rate AS taxRate, tax_cents AS taxCents, total_cents AS totalCents,
  payment_method AS paymentMethod, cash_received_cents AS cashReceivedCents,
  mpesa_code AS mpesaCode, cancelled_at AS cancelledAt, cancelled_by AS cancelledBy,
  cancel_reason AS cancelReason`;

/** The newest sales, or those with this sale number or M-Pesa code. */
export function listSales(db: SqlDatabase, search: string, limit: number): Promise<SaleRecord[]> {
  const typed = search.replace(/[\s#]/g, '').toUpperCase();
  return db.getAllAsync<SaleRecord>(
    `SELECT ${COLUMNS} FROM sales
     WHERE ? = '' OR CAST(id AS TEXT) = ? OR instr(mpesa_code, ?) > 0
     ORDER BY created_at DESC, id DESC LIMIT ?`,
    [typed, typed, typed, limit]
  );
}

export async function getSale(db: SqlDatabase, id: number): Promise<SaleWithItems | null> {
  const sale = await db.getFirstAsync<SaleRecord>(`SELECT ${COLUMNS} FROM sales WHERE id = ?`, [id]);
  if (!sale) return null;
  const items = await db.getAllAsync<SaleItem>(
    `SELECT id, product_name AS productName, quantity, unit_price_cents AS unitPriceCents,
       line_total_cents AS lineTotalCents
     FROM sale_items WHERE sale_id = ? ORDER BY id`,
    [id]
  );
  return { sale, items };
}

/** Puts the stock back. The sale stays in the list, with the reason, and leaves every total. */
export async function cancelSale(
  db: SqlDatabase,
  { id, reason, staffName }: { id: number; reason: string; staffName: string },
  now = Date.now()
): Promise<void> {
  if (!reason.trim()) throw new ShopError('errReason');
  const sale = await db.getFirstAsync<{ cancelledAt: number | null }>(
    'SELECT cancelled_at AS cancelledAt FROM sales WHERE id = ?',
    [id]
  );
  if (!sale) throw new ShopError('errRecordGone');
  if (sale.cancelledAt !== null) throw new ShopError('errAlreadyCancelled');

  const items = await db.getAllAsync<{ productId: number | null; quantity: number }>(
    'SELECT product_id AS productId, quantity FROM sale_items WHERE sale_id = ?',
    [id]
  );
  for (const { productId, quantity } of items) {
    if (productId !== null) await moveStock(db, await getProduct(db, productId), quantity, now);
  }
  await db.runAsync('UPDATE sales SET cancelled_at = ?, cancelled_by = ?, cancel_reason = ? WHERE id = ?', [
    now,
    staffName,
    reason.trim(),
    id,
  ]);
}

/** What was sold since the start of today and of this week (weeks start on Sunday). */
export async function salesTotals(
  db: SqlDatabase,
  now = new Date()
): Promise<{ todayCents: number; weekCents: number; lastSaleAt: number | null }> {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const week = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
  const row = await db.getFirstAsync<{
    todayCents: number;
    weekCents: number;
    lastSaleAt: number | null;
  }>(
    `SELECT COALESCE(SUM(CASE WHEN created_at >= ? THEN total_cents END), 0) AS todayCents,
            COALESCE(SUM(total_cents), 0) AS weekCents,
            (SELECT MAX(created_at) FROM sales) AS lastSaleAt
     FROM sales WHERE created_at >= ? AND cancelled_at IS NULL`,
    [today.getTime(), week.getTime()]
  );
  return row ?? { todayCents: 0, weekCents: 0, lastSaleAt: null };
}
