import { ShopError } from '../lib/errors.ts';
import { MAX_MONEY_CENTS, MAX_QUANTITY } from '../lib/money.ts';
import type { SqlDatabase } from './client.ts';

export interface ProductInput {
  name: string;
  category: string;
  priceCents: number;
  /** What one piece costs the shop. Empty when it is not known. Only the owner sees it. */
  costCents: number | null;
  /** Below this number the product counts as running low */
  lowAt: number;
  barcode: string | null;
}

export interface Product extends ProductInput {
  id: number;
  stockQuantity: number;
  /** 0 is switched off: no longer sold, but still in old sales */
  active: 0 | 1;
}

export const LOW_AT = 10;

export type CorrectionReason = 'counted' | 'broken' | 'missing' | 'own_use' | 'other';

export interface StockCorrection {
  id: number;
  createdAt: number;
  stockBefore: number;
  stockAfter: number;
  reason: CorrectionReason;
  note: string;
  staffName: string;
}

const columns = (cost: string) =>
  `id, name, category, price_cents AS priceCents, ${cost} AS costCents, low_at AS lowAt,
   stock_quantity AS stockQuantity, barcode, active`;
const COLUMNS = columns('cost_cents');

const list = (cost: string) => (db: SqlDatabase) =>
  db.getAllAsync<Product>(
    `SELECT ${columns(cost)} FROM products ORDER BY active DESC, name COLLATE NOCASE, id`,
    []
  );

export const listProducts = list('cost_cents');
/** For cashiers: the cost price does not even reach the screen. */
export const listProductsWithoutCost = list('NULL');

export function isLow(product: Product): boolean {
  return product.active === 1 && product.stockQuantity < product.lowAt;
}

export async function getProduct(db: SqlDatabase, id: number): Promise<Product> {
  const product = await db.getFirstAsync<Product>(`SELECT ${COLUMNS} FROM products WHERE id = ?`, [id]);
  if (!product) throw new ShopError('errProductGone');
  return product;
}

async function check(db: SqlDatabase, input: ProductInput, id: number): Promise<ProductInput> {
  const product = {
    ...input,
    name: input.name.trim(),
    category: input.category.trim(),
    barcode: input.barcode?.trim() || null,
  };
  if (!product.name) throw new ShopError('errName');
  if (!isWhole(product.priceCents, MAX_MONEY_CENTS)) throw new ShopError('errPrice');
  if (product.costCents !== null && !isWhole(product.costCents, MAX_MONEY_CENTS)) {
    throw new ShopError('errPrice');
  }
  if (!isWhole(product.lowAt, MAX_QUANTITY)) throw new ShopError('errStock');

  const sameName = await db.getFirstAsync<{ name: string; active: number }>(
    'SELECT name, active FROM products WHERE name = ? COLLATE NOCASE AND id <> ?',
    [product.name, id]
  );
  if (sameName) {
    throw new ShopError(sameName.active ? 'errSameName' : 'errSameNameOff', { name: sameName.name });
  }
  const sameCode = await db.getFirstAsync<{ name: string }>(
    'SELECT name FROM products WHERE barcode = ? AND id <> ?',
    [product.barcode, id]
  );
  if (sameCode) throw new ShopError('errSameBarcode', { name: sameCode.name });
  return product;
}

function isWhole(value: number, most: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= most;
}

export async function addProduct(
  db: SqlDatabase,
  input: ProductInput & { stockQuantity: number },
  now = Date.now()
): Promise<number> {
  const p = await check(db, input, 0);
  if (!isWhole(input.stockQuantity, MAX_QUANTITY)) throw new ShopError('errStock');
  const { lastInsertRowId } = await db.runAsync(
    `INSERT INTO products (name, category, price_cents, cost_cents, low_at, stock_quantity, barcode,
       created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [p.name, p.category, p.priceCents, p.costCents, p.lowAt, input.stockQuantity, p.barcode, now, now]
  );
  return lastInsertRowId;
}

/** Everything but the stock: that changes by a sale, a delivery or a correction. */
export async function updateProduct(
  db: SqlDatabase,
  id: number,
  input: ProductInput,
  now = Date.now()
): Promise<void> {
  const p = await check(db, input, id);
  const { changes } = await db.runAsync(
    `UPDATE products SET name = ?, category = ?, price_cents = ?, cost_cents = ?, low_at = ?,
       barcode = ?, updated_at = ? WHERE id = ?`,
    [p.name, p.category, p.priceCents, p.costCents, p.lowAt, p.barcode, now, id]
  );
  if (changes === 0) throw new ShopError('errProductGone');
}

/** A product that is switched off leaves the till, and stays in old sales and in the reports. */
export async function setProductActive(
  db: SqlDatabase,
  id: number,
  active: boolean,
  now = Date.now()
): Promise<void> {
  const { changes } = await db.runAsync('UPDATE products SET active = ?, updated_at = ? WHERE id = ?', [
    active ? 1 : 0,
    now,
    id,
  ]);
  if (changes === 0) throw new ShopError('errProductGone');
}

/** Whether a sale, a delivery or a correction names the product. Then it can only be switched off. */
export async function isProductUsed(db: SqlDatabase, id: number): Promise<boolean> {
  const row = await db.getFirstAsync<{ used: number }>(
    `SELECT EXISTS (SELECT 1 FROM sale_items WHERE product_id = ?)
         OR EXISTS (SELECT 1 FROM purchase_items WHERE product_id = ?)
         OR EXISTS (SELECT 1 FROM stock_corrections WHERE product_id = ?) AS used`,
    [id, id, id]
  );
  return row?.used === 1;
}

/** Only for a product that was never used, for example one that was typed in by mistake. */
export async function deleteProduct(db: SqlDatabase, id: number): Promise<void> {
  if (await isProductUsed(db, id)) throw new ShopError('errProductUsed');
  await db.runAsync('DELETE FROM products WHERE id = ?', [id]);
}

/** Takes stock off (negative) or adds it. Stock never goes below zero. */
export async function moveStock(
  db: SqlDatabase,
  product: Product,
  change: number,
  now: number
): Promise<void> {
  const left = product.stockQuantity + change;
  if (left < 0) {
    throw new ShopError('errNotEnoughStock', { name: product.name, count: product.stockQuantity });
  }
  if (left > MAX_QUANTITY) throw new ShopError('errStock');
  await db.runAsync('UPDATE products SET stock_quantity = ?, updated_at = ? WHERE id = ?', [
    left,
    now,
    product.id,
  ]);
}

export interface CorrectionInput {
  productId: number;
  /** The stock on the screen when the shelf was counted */
  expectedStock: number;
  newStock: number;
  reason: CorrectionReason;
  note: string;
  staffName: string;
}

/** Sets the stock to what is really there, and writes down why. */
export async function correctStock(
  db: SqlDatabase,
  input: CorrectionInput,
  now = Date.now()
): Promise<void> {
  const product = await getProduct(db, input.productId);
  if (!isWhole(input.newStock, MAX_QUANTITY)) throw new ShopError('errStock');
  if (product.stockQuantity !== input.expectedStock) throw new ShopError('errStockChanged');
  if (input.newStock === product.stockQuantity) throw new ShopError('errSameStock');
  const note = input.note.trim();
  if (input.reason === 'other' && !note) throw new ShopError('errReason');
  await moveStock(db, product, input.newStock - product.stockQuantity, now);
  await db.runAsync(
    `INSERT INTO stock_corrections (created_at, product_id, stock_before, stock_after, reason, note, staff_name)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [now, product.id, product.stockQuantity, input.newStock, input.reason, note, input.staffName]
  );
}

export function listCorrections(db: SqlDatabase, productId: number): Promise<StockCorrection[]> {
  return db.getAllAsync<StockCorrection>(
    `SELECT id, created_at AS createdAt, stock_before AS stockBefore, stock_after AS stockAfter,
       reason, note, staff_name AS staffName
     FROM stock_corrections WHERE product_id = ? ORDER BY created_at DESC, id DESC`,
    [productId]
  );
}
