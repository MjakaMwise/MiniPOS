import { ShopError } from '../lib/errors.ts';
import { MAX_MONEY_CENTS, MAX_QUANTITY } from '../lib/money.ts';
import type { SqlDatabase } from './client.ts';

export interface ProductInput {
  name: string;
  category: string;
  priceCents: number;
  stockQuantity: number;
  barcode: string | null;
}

export interface Product extends ProductInput {
  id: number;
}

export const LOW_STOCK = 10;

const COLUMNS =
  'id, name, category, price_cents AS priceCents, stock_quantity AS stockQuantity, barcode';

export function listProducts(db: SqlDatabase): Promise<Product[]> {
  return db.getAllAsync<Product>(
    `SELECT ${COLUMNS} FROM products ORDER BY name COLLATE NOCASE, id`,
    []
  );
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
  if (!isWhole(product.stockQuantity, MAX_QUANTITY)) throw new ShopError('errStock');

  const sameName = await db.getFirstAsync<{ name: string }>(
    'SELECT name FROM products WHERE name = ? COLLATE NOCASE AND id <> ?',
    [product.name, id]
  );
  if (sameName) throw new ShopError('errSameName', { name: sameName.name });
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
  input: ProductInput,
  now = Date.now()
): Promise<number> {
  const p = await check(db, input, 0);
  const { lastInsertRowId } = await db.runAsync(
    `INSERT INTO products (name, category, price_cents, stock_quantity, barcode, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [p.name, p.category, p.priceCents, p.stockQuantity, p.barcode, now, now]
  );
  return lastInsertRowId;
}

export async function updateProduct(
  db: SqlDatabase,
  id: number,
  input: ProductInput,
  now = Date.now()
): Promise<void> {
  const p = await check(db, input, id);
  const { changes } = await db.runAsync(
    `UPDATE products SET name = ?, category = ?, price_cents = ?, stock_quantity = ?, barcode = ?,
       updated_at = ? WHERE id = ?`,
    [p.name, p.category, p.priceCents, p.stockQuantity, p.barcode, now, id]
  );
  if (changes === 0) throw new ShopError('errProductGone');
}

/** Old sales and purchases keep the name and price of the product. */
export async function deleteProduct(db: SqlDatabase, id: number): Promise<void> {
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
