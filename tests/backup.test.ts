import assert from 'node:assert/strict';
import { test } from 'node:test';

import { backupFileName, checkBackup, countRecords, eraseRecords, loadBackup, makeBackup } from '../database/backup.ts';
import { correctStock } from '../database/products.ts';
import { createPurchase } from '../database/purchases.ts';
import { cancelSale, createSale } from '../database/sales.ts';
import { migrate, migrations } from '../database/schema.ts';
import { loadSettings, saveSettings } from '../database/settings.ts';
import { createOwner, signIn } from '../database/staff.ts';
import { hashing } from '../lib/pin.ts';
import { memoryDatabase, openTestShop, problem, twoMilk, type TestShop } from './shop.ts';

hashing.targetMs = 1;
const random = (count: number) => crypto.getRandomValues(new Uint8Array(count));

/** A shop where everything has happened once */
async function busyShop() {
  const t = await openTestShop();
  await createOwner(t.shop, { name: 'Wanjiku', pin: '4821' }, random);
  await t.shop.write(async (db) => {
    await saveSettings(db, { shopName: `Mama's "Duka"`, language: 'fr' });
    await createSale(db, twoMilk(t));
    await createSale(db, twoMilk(t, { payment: { method: 'mpesa', code: 'ABC123DEF4' } }));
    await cancelSale(db, { id: 1, reason: 'returned', staffName: 'Wanjiku' });
    await createPurchase(db, {
      supplierName: 'Dairy',
      otherCostsCents: 100,
      notes: '',
      items: [{ productId: t.milk, quantity: 4, lineTotalCents: 16000 }],
    });
    await correctStock(db, {
      productId: t.bread,
      expectedStock: 10,
      newStock: 9,
      reason: 'broken',
      note: '',
      staffName: 'Wanjiku',
    });
  });
  return t;
}

const TABLES = ['products', 'sales', 'sale_items', 'purchases', 'purchase_items', 'stock_corrections'];
const everything = (t: TestShop) =>
  Promise.all(TABLES.map((table) => t.db.getAllAsync(`SELECT * FROM ${table} ORDER BY id`, [])));

const backupOf = (t: TestShop) => t.shop.read((db) => makeBackup(db, 'Duka', 5000));

test('a backup brings every record to another phone, without people and PINs', async () => {
  const old = await busyShop();
  const text = await backupOf(old);
  assert.ok(!/pbkdf2|pin_hash|recovery/.test(text));

  const phone = await openTestShop();
  const { owner } = await createOwner(phone.shop, { name: 'New phone', pin: '7391' }, random);
  await phone.shop.write((db) => createSale(db, twoMilk(phone)));
  const checked = await checkBackup(text, memoryDatabase());
  assert.equal(checked.shopName, 'Duka');
  assert.deepEqual([checked.counts.sales, checked.counts.products, checked.counts.purchases], [2, 2, 1]);
  assert.equal(await phone.count('sales'), 1);

  await loadBackup(phone.shop, checked);
  assert.deepEqual(await everything(phone), await everything(old));
  const settings = await phone.shop.read(loadSettings);
  assert.equal(settings.shopName, `Mama's "Duka"`);
  assert.equal(settings.language, 'fr');
  assert.equal(settings.lastBackupAt, 5000);
  await signIn(phone.shop, owner.id, '7391');
  // Sale numbers go on where the backup ended
  const next = await phone.shop.write((db) => createSale(db, twoMilk(phone)));
  assert.equal(next.id, 3);
});

test('a file that is not a whole backup is refused before anything is touched', async () => {
  const t = await busyShop();
  const text = await backupOf(t);
  const before = await everything(t);
  type File = { app: string; tablesVersion: number; createdAt: number; tables: Record<string, Record<string, unknown>[]> };
  const changed = (change: (file: File) => void) => {
    const file = JSON.parse(text) as File;
    change(file);
    return JSON.stringify(file);
  };
  const refused: [string, string][] = [
    ['errBackupBroken', ''],
    ['errBackupBroken', text.slice(0, -20)],
    ['errNotABackup', 'null'],
    ['errNotABackup', '[]'],
    ['errNotABackup', '{"app":"other"}'],
    ['errBackupBroken', '{"app":"minimartpos"}'],
    ['errBackupNewer', changed((f) => (f.tablesVersion = 99))],
    ['errBackupBroken', changed((f) => delete f.tables.sale_items)],
    ['errBackupBroken', changed((f) => (f.tables.sale_items = []))],
    ['errBackupBroken', changed((f) => (f.tables.products = []))],
    ['errBackupBroken', changed((f) => (f.tables.sales[0].total_cents = 1))],
    ['errBackupBroken', changed((f) => (f.tables.products[0].stock_quantity = 'many'))],
    ['errBackupBroken', changed((f) => (f.tables.products[0].stock_quantity = -4))],
    ['errBackupBroken', changed((f) => (f.tables.products[0].name = ''))],
    ['errBackupBroken', changed((f) => (f.tables.sales[0].created_at = 9e15))],
    ['errBackupBroken', changed((f) => (f.tables.purchases[0].created_at = -1))],
    ['errBackupBroken', changed((f) => (f.createdAt = 9e15))],
    ['errBackupBroken', changed((f) => (f.tables.products[1].id = f.tables.products[0].id))],
  ];
  for (const [key, bad] of refused) {
    await assert.rejects(checkBackup(bad, memoryDatabase()), problem(key), bad.slice(0, 60));
  }
  assert.deepEqual(await everything(t), before);
});

test('settings that make no sense cannot stop the app from opening', async () => {
  const t = await openTestShop();
  await t.db.execAsync(`INSERT INTO settings VALUES
    ('language', '"xx"'), ('taxRate', '-5'), ('themeMode', '{'), ('shopName', '7'), ('taxMode', '"added"'),
    ('__proto__', '{}')`);
  const settings = await t.shop.read(loadSettings);
  assert.deepEqual(
    [settings.language, settings.taxRate, settings.themeMode, settings.shopName, settings.taxMode],
    ['en', 0, 'light', '', 'added']
  );
});

test('starting again empties the records and keeps the shop and its people', async () => {
  const t = await busyShop();
  await eraseRecords(t.shop);
  const counts = await t.shop.read(countRecords);
  assert.deepEqual([counts.products, counts.sales, counts.purchases, counts.lastSaleAt], [0, 0, 0, null]);
  assert.equal((await t.shop.read(loadSettings)).language, 'fr');
  await signIn(t.shop, 1, '4821');
});

test('the file name tells the day and time', () => {
  assert.equal(backupFileName(new Date(2026, 0, 5, 9, 7)), 'minimartpos-backup-2026-01-05-0907.json');
});

test('a backup of an older version of the app is brought up to date', async () => {
  const old = memoryDatabase();
  await migrate(old, migrations.slice(0, 2));
  await old.execAsync(`
    INSERT INTO products (id, name, category, price_cents, stock_quantity, created_at, updated_at)
      VALUES (4, 'Milk', '', 6000, 3, 1, 1);
    INSERT INTO purchases (id, created_at, supplier_name, total_cents, item_count, notes)
      VALUES (1, 1, 'Dairy', 4000, 1, '');
    INSERT INTO purchase_items (purchase_id, product_id, product_name, quantity, line_total_cents)
      VALUES (1, 4, 'Milk', 1, 4000);`);
  const file = JSON.parse(await makeBackup(old, 'Duka', 5000));
  const checked = await checkBackup(JSON.stringify({ ...file, tablesVersion: 2 }), memoryDatabase());
  const phone = await openTestShop();
  await loadBackup(phone.shop, checked);
  assert.equal(await phone.count('purchase_items'), 1);
  assert.equal(await phone.stock(4), 3);
});
