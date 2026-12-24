import { DatabaseSync } from 'node:sqlite';

import { createShopDatabase, type ShopDatabase, type SqlDatabase } from '../database/client.ts';
import { addProduct } from '../database/products.ts';
import type { SaleInput } from '../database/sales.ts';
import { migrate } from '../database/schema.ts';
import { ShopError } from '../lib/errors.ts';

/** Node's own SQLite with the calls of expo-sqlite, so the tests run the SQL of the app. */
export function memoryDatabase(): SqlDatabase {
  const db = new DatabaseSync(':memory:');
  return {
    execAsync: async (source) => db.exec(source),
    runAsync: async (source, params) => {
      const { lastInsertRowid, changes } = db.prepare(source).run(...params);
      return { lastInsertRowId: Number(lastInsertRowid), changes: Number(changes) };
    },
    getFirstAsync: async <T>(source: string, params: (string | number | null)[]) =>
      (db.prepare(source).get(...params) as T | undefined) ?? null,
    getAllAsync: async <T>(source: string, params: (string | number | null)[]) =>
      db.prepare(source).all(...params) as T[],
  };
}

type NewProduct = Parameters<typeof addProduct>[1];

export const product = (changes: Partial<NewProduct> = {}): NewProduct => ({
  name: 'Tea',
  category: '',
  priceCents: 100,
  costCents: null,
  lowAt: 10,
  stockQuantity: 1,
  barcode: null,
  ...changes,
});

export interface TestShop {
  shop: ShopDatabase;
  db: SqlDatabase;
  milk: number;
  bread: number;
  stock(id: number): Promise<number>;
  count(table: string): Promise<number>;
}

/** A shop with 5 milk at KSh 60 and 10 bread at KSh 70.50 */
export async function openTestShop(): Promise<TestShop> {
  const db = memoryDatabase();
  await migrate(db);
  const shop = createShopDatabase(db);
  const add = (name: string, priceCents: number, stockQuantity: number) =>
    shop.write((tx) => addProduct(tx, product({ name, priceCents, stockQuantity })));
  const milk = await add('Milk', 6000, 5);
  const bread = await add('Bread', 7050, 10);
  const number = async (sql: string, params: number[] = []) =>
    (await db.getFirstAsync<{ n: number }>(sql, params))?.n ?? -1;
  return {
    shop,
    db,
    milk,
    bread,
    stock: (id) => number('SELECT stock_quantity AS n FROM products WHERE id = ?', [id]),
    count: (table) => number(`SELECT COUNT(*) AS n FROM ${table}`),
  };
}

/** For assert.rejects: the problem the cashier is told about */
export const problem = (key: string) => (error: unknown) =>
  error instanceof ShopError && error.key === key;

/** 2 milk = KSh 120, paid with KSh 200 */
export const twoMilk = (t: TestShop, changes: Partial<SaleInput> = {}): SaleInput => ({
  items: [{ productId: t.milk, quantity: 2 }],
  discount: null,
  tax: { mode: 'none', rate: 0 },
  payment: { method: 'cash', receivedCents: 20000 },
  expectedTotalCents: 12000,
  staffName: 'Wanjiku',
  ...changes,
});
