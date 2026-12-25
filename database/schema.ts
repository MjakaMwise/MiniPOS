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
  // People with a PIN, cost prices, products that are switched off, corrected stock,
  // and sales and deliveries that are cancelled but stay in the list
  `
  CREATE TABLE staff (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('owner', 'cashier')),
    active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
    pin_hash TEXT NOT NULL,
    recovery_hash TEXT,
    failed_tries INTEGER NOT NULL DEFAULT 0,
    locked_until INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  ) STRICT;
  CREATE UNIQUE INDEX one_owner ON staff (role) WHERE role = 'owner';

  ALTER TABLE products ADD COLUMN cost_cents INTEGER CHECK (cost_cents >= 0);
  ALTER TABLE products ADD COLUMN low_at INTEGER NOT NULL DEFAULT 10 CHECK (low_at >= 0);
  ALTER TABLE products ADD COLUMN active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1));

  CREATE TABLE new_sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at INTEGER NOT NULL,
    staff_name TEXT NOT NULL DEFAULT '',
    item_count INTEGER NOT NULL CHECK (item_count > 0),
    subtotal_cents INTEGER NOT NULL CHECK (subtotal_cents >= 0),
    discount_cents INTEGER NOT NULL CHECK (discount_cents BETWEEN 0 AND subtotal_cents),
    discount_rate INTEGER,
    tax_mode TEXT NOT NULL CHECK (tax_mode IN ('none', 'included', 'added')),
    tax_rate INTEGER NOT NULL,
    tax_cents INTEGER NOT NULL CHECK (tax_cents >= 0),
    total_cents INTEGER NOT NULL CHECK (
      total_cents = subtotal_cents - discount_cents
        + CASE tax_mode WHEN 'added' THEN tax_cents ELSE 0 END
    ),
    payment_method TEXT NOT NULL CHECK (payment_method IN ('cash', 'mpesa')),
    cash_received_cents INTEGER CHECK (cash_received_cents >= total_cents),
    mpesa_code TEXT,
    cancelled_at INTEGER,
    cancelled_by TEXT,
    cancel_reason TEXT,
    CHECK ((cancelled_at IS NULL) = (cancel_reason IS NULL))
  ) STRICT;
  INSERT INTO new_sales (id, created_at, item_count, subtotal_cents, discount_cents, discount_rate,
      tax_mode, tax_rate, tax_cents, total_cents, payment_method, cash_received_cents, mpesa_code)
    SELECT id, created_at, item_count, subtotal_cents, discount_cents, discount_rate,
      tax_mode, tax_rate, tax_cents, total_cents, payment_method, cash_received_cents, mpesa_code
    FROM sales;
  DROP TABLE sales;
  ALTER TABLE new_sales RENAME TO sales;
  CREATE INDEX sales_by_date ON sales (created_at);
  -- The code of a cancelled sale can be used again, for the sale that replaces it
  CREATE UNIQUE INDEX sales_mpesa_code ON sales (mpesa_code) WHERE cancelled_at IS NULL;

  -- What one piece had cost when it was sold. Empty when that was not known
  ALTER TABLE sale_items ADD COLUMN unit_cost_cents INTEGER CHECK (unit_cost_cents >= 0);

  ALTER TABLE purchases ADD COLUMN cancelled_at INTEGER;
  ALTER TABLE purchases ADD COLUMN cancel_reason TEXT;
  ALTER TABLE purchase_items ADD COLUMN line_total_cents INTEGER CHECK (line_total_cents >= 0);

  CREATE TABLE stock_corrections (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at INTEGER NOT NULL,
    product_id INTEGER NOT NULL REFERENCES products (id),
    stock_before INTEGER NOT NULL CHECK (stock_before >= 0),
    stock_after INTEGER NOT NULL CHECK (stock_after >= 0),
    reason TEXT NOT NULL CHECK (reason IN ('counted', 'broken', 'missing', 'own_use', 'other')),
    note TEXT NOT NULL,
    staff_name TEXT NOT NULL
  ) STRICT;
  CREATE INDEX stock_corrections_by_product ON stock_corrections (product_id);
  `,
  // What one piece cost before and after a delivery, so that a cancelled delivery leaves no trace
  `
  ALTER TABLE purchase_items ADD COLUMN cost_before_cents INTEGER CHECK (cost_before_cents >= 0);
  ALTER TABLE purchase_items ADD COLUMN cost_after_cents INTEGER CHECK (cost_after_cents >= 0);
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
