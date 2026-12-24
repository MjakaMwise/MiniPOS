import { ShopError } from '../lib/errors.ts';
import { inTransaction, type SqlDatabase } from './client.ts';

/**
 * The tables, as steps. A phone that has done the first two steps starts at the third,
 * so its records stay. Never change a step that people already have: add a new one at the end.
 */
export const migrations: string[] = [
  `
  CREATE TABLE products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
    stock_quantity INTEGER NOT NULL CHECK (stock_quantity >= 0),
    barcode TEXT UNIQUE,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  ) STRICT;

  CREATE TABLE sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at INTEGER NOT NULL,
    item_count INTEGER NOT NULL CHECK (item_count > 0),
    subtotal_cents INTEGER NOT NULL CHECK (subtotal_cents >= 0),
    discount_cents INTEGER NOT NULL CHECK (discount_cents BETWEEN 0 AND subtotal_cents),
    discount_rate INTEGER,
    tax_mode TEXT NOT NULL,
    tax_rate INTEGER NOT NULL,
    tax_cents INTEGER NOT NULL CHECK (tax_cents >= 0),
    total_cents INTEGER NOT NULL CHECK (
      total_cents = subtotal_cents - discount_cents
        + CASE tax_mode WHEN 'added' THEN tax_cents ELSE 0 END
    ),
    payment_method TEXT NOT NULL,
    cash_received_cents INTEGER CHECK (cash_received_cents >= total_cents),
    mpesa_code TEXT UNIQUE
  ) STRICT;
  CREATE INDEX sales_by_date ON sales (created_at);

  CREATE TABLE sale_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id INTEGER NOT NULL REFERENCES sales (id),
    product_id INTEGER REFERENCES products (id) ON DELETE SET NULL,
    product_name TEXT NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents >= 0),
    line_total_cents INTEGER NOT NULL CHECK (line_total_cents = quantity * unit_price_cents)
  ) STRICT;
  CREATE INDEX sale_items_by_sale ON sale_items (sale_id);
  CREATE INDEX sale_items_by_product ON sale_items (product_id);

  CREATE TABLE purchases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at INTEGER NOT NULL,
    supplier_name TEXT NOT NULL,
    total_cents INTEGER NOT NULL CHECK (total_cents >= 0),
    item_count INTEGER NOT NULL CHECK (item_count >= 0),
    notes TEXT NOT NULL
  ) STRICT;
  CREATE INDEX purchases_by_date ON purchases (created_at);

  CREATE TABLE purchase_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    purchase_id INTEGER NOT NULL REFERENCES purchases (id),
    product_id INTEGER REFERENCES products (id) ON DELETE SET NULL,
    product_name TEXT NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0)
  ) STRICT;
  CREATE INDEX purchase_items_by_purchase ON purchase_items (purchase_id);
  CREATE INDEX purchase_items_by_product ON purchase_items (product_id);

  CREATE TABLE settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  ) STRICT;
  `,
];

/** Brings the tables up to date, step by step. A step that fails leaves everything as it was. */
export async function migrate(db: SqlDatabase, steps: string[] = migrations): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
  const done = row?.user_version ?? 0;
  if (done > steps.length) throw new ShopError('errNewerDatabase');

  // Off while tables may be rebuilt, on for everything after
  await db.execAsync('PRAGMA foreign_keys = OFF');
  for (let step = done; step < steps.length; step++) {
    await inTransaction(db, async () => {
      await db.execAsync(steps[step]);
      await db.execAsync(`PRAGMA user_version = ${step + 1}`);
    });
  }
  await db.execAsync('PRAGMA foreign_keys = ON');
}
