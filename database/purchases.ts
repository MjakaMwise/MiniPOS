import { ShopError } from '../lib/errors.ts';
import { averageCost, costBeforeDelivery, MAX_MONEY_CENTS } from '../lib/money.ts';
import type { SqlDatabase } from './client.ts';
import { getProduct, moveStock } from './products.ts';

export interface PurchaseLine {
  productId: number;
  quantity: number;
  /** What was paid for all pieces of this product together */
  lineTotalCents: number;
}

export interface PurchaseInput {
  supplierName: string;
  items: PurchaseLine[];
  /** For example transport. It counts as spent, not as the cost of a product. */
  otherCostsCents: number;
  notes: string;
}

export interface Purchase {
  id: number;
  createdAt: number;
  supplierName: string;
  totalCents: number;
  itemCount: number;
  notes: string;
  cancelledAt: number | null;
  cancelReason: string | null;
}

export interface PurchaseItem {
  id: number;
  productId: number | null;
  productName: string;
  quantity: number;
  lineTotalCents: number | null;
  /** The cost of one piece before and after the delivery. Before it can be unknown. */
  costBeforeCents: number | null;
  costAfterCents: number | null;
}

const COLUMNS = `id, created_at AS createdAt, supplier_name AS supplierName, total_cents AS totalCents,
  item_count AS itemCount, notes, cancelled_at AS cancelledAt, cancel_reason AS cancelReason`;

export function listPurchases(db: SqlDatabase): Promise<Purchase[]> {
  return db.getAllAsync<Purchase>(
    `SELECT ${COLUMNS} FROM purchases ORDER BY created_at DESC, id DESC`,
    []
  );
}

export async function getPurchase(
  db: SqlDatabase,
  id: number
): Promise<{ purchase: Purchase; items: PurchaseItem[] } | null> {
  const purchase = await db.getFirstAsync<Purchase>(`SELECT ${COLUMNS} FROM purchases WHERE id = ?`, [id]);
  if (!purchase) return null;
  const items = await db.getAllAsync<PurchaseItem>(
    `SELECT id, product_id AS productId, product_name AS productName, quantity,
       line_total_cents AS lineTotalCents, cost_before_cents AS costBeforeCents,
       cost_after_cents AS costAfterCents
     FROM purchase_items WHERE purchase_id = ? ORDER BY id`,
    [id]
  );
  return { purchase, items };
}

const isAmount = (cents: number) => Number.isInteger(cents) && cents >= 0 && cents <= MAX_MONEY_CENTS;

/**
 * Stores a delivery, its items and the new stock, and works out what one piece now costs on
 * average. Run it inside ShopDatabase.write.
 */
export async function createPurchase(
  db: SqlDatabase,
  input: PurchaseInput,
  now = Date.now()
): Promise<number> {
  const supplierName = input.supplierName.trim();
  if (!supplierName) throw new ShopError('errSupplier');
  if (input.items.length === 0 && input.otherCostsCents === 0) throw new ShopError('errEmptyPurchase');
  if (!isAmount(input.otherCostsCents)) throw new ShopError('errAmount');
  for (const { quantity, lineTotalCents } of input.items) {
    if (!Number.isInteger(quantity) || quantity < 1) throw new ShopError('errQuantity');
    if (!isAmount(lineTotalCents)) throw new ShopError('errAmount');
  }
  const totalCents = input.items.reduce((sum, item) => sum + item.lineTotalCents, input.otherCostsCents);
  if (totalCents > MAX_MONEY_CENTS) throw new ShopError('errAmountTooBig');

  const { lastInsertRowId: id } = await db.runAsync(
    `INSERT INTO purchases (created_at, supplier_name, total_cents, item_count, notes)
     VALUES (?, ?, ?, ?, ?)`,
    [
      now,
      supplierName,
      totalCents,
      input.items.reduce((sum, item) => sum + item.quantity, 0),
      input.notes.trim(),
    ]
  );
  for (const { productId, quantity, lineTotalCents } of input.items) {
    const product = await getProduct(db, productId);
    await moveStock(db, product, quantity, now);
    const costAfter = averageCost(product.stockQuantity, product.costCents, quantity, lineTotalCents);
    await db.runAsync('UPDATE products SET cost_cents = ? WHERE id = ?', [costAfter, product.id]);
    await db.runAsync(
      `INSERT INTO purchase_items (purchase_id, product_id, product_name, quantity, line_total_cents,
         cost_before_cents, cost_after_cents)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, product.id, product.name, quantity, lineTotalCents, product.costCents, costAfter]
    );
  }
  return id;
}

/** Takes the stock of a delivery off again. The delivery stays in the list, with the reason. */
export async function cancelPurchase(
  db: SqlDatabase,
  { id, reason }: { id: number; reason: string },
  now = Date.now()
): Promise<void> {
  if (!reason.trim()) throw new ShopError('errReason');
  const found = await getPurchase(db, id);
  if (!found) throw new ShopError('errRecordGone');
  if (found.purchase.cancelledAt !== null) throw new ShopError('errAlreadyCancelled');
  for (const { productId, quantity, lineTotalCents, costBeforeCents, costAfterCents } of found.items) {
    if (productId === null) continue;
    const product = await getProduct(db, productId);
    if (product.stockQuantity < quantity) {
      throw new ShopError('errDeliverySold', { name: product.name, count: product.stockQuantity });
    }
    await moveStock(db, product, -quantity, now);
    // When nothing has changed the cost since, it goes back to exactly what it was
    const cost =
      costAfterCents !== null && product.costCents === costAfterCents
        ? costBeforeCents
        : costBeforeDelivery(product.stockQuantity, product.costCents, quantity, lineTotalCents);
    await db.runAsync('UPDATE products SET cost_cents = ? WHERE id = ?', [cost, product.id]);
  }
  await db.runAsync('UPDATE purchases SET cancelled_at = ?, cancel_reason = ? WHERE id = ?', [
    now,
    reason.trim(),
    id,
  ]);
}
