import type { CartItem } from '../lib/cart.ts';
import { ShopError } from '../lib/errors.ts';
import { MAX_MONEY_CENTS } from '../lib/money.ts';
import type { SqlDatabase } from './client.ts';
import { getProduct, moveStock } from './products.ts';

export interface PurchaseInput {
  supplierName: string;
  totalCents: number;
  notes: string;
  items: CartItem[];
}

export interface Purchase {
  id: number;
  createdAt: number;
  supplierName: string;
  totalCents: number;
  itemCount: number;
  notes: string;
}

export function listPurchases(db: SqlDatabase): Promise<Purchase[]> {
  return db.getAllAsync<Purchase>(
    `SELECT id, created_at AS createdAt, supplier_name AS supplierName, total_cents AS totalCents,
       item_count AS itemCount, notes
     FROM purchases ORDER BY created_at DESC, id DESC`,
    []
  );
}

/** Stores a delivery, its items and the new stock. Run it inside ShopDatabase.write. */
export async function createPurchase(
  db: SqlDatabase,
  input: PurchaseInput,
  now = Date.now()
): Promise<number> {
  const supplierName = input.supplierName.trim();
  if (!supplierName) throw new ShopError('errSupplier');
  if (!Number.isInteger(input.totalCents) || input.totalCents < 0 || input.totalCents > MAX_MONEY_CENTS) {
    throw new ShopError('errAmount');
  }

  const { lastInsertRowId: id } = await db.runAsync(
    `INSERT INTO purchases (created_at, supplier_name, total_cents, item_count, notes)
     VALUES (?, ?, ?, ?, ?)`,
    [
      now,
      supplierName,
      input.totalCents,
      input.items.reduce((sum, item) => sum + item.quantity, 0),
      input.notes.trim(),
    ]
  );
  for (const { productId, quantity } of input.items) {
    if (!Number.isInteger(quantity) || quantity < 1) throw new ShopError('errQuantity');
    const product = await getProduct(db, productId);
    await moveStock(db, product, quantity, now);
    await db.runAsync(
      'INSERT INTO purchase_items (purchase_id, product_id, product_name, quantity) VALUES (?, ?, ?, ?)',
      [id, product.id, product.name, quantity]
    );
  }
  return id;
}
