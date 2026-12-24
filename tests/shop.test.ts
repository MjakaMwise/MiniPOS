import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  addProduct,
  deleteProduct,
  listProducts,
  setProductActive,
  updateProduct,
} from '../database/products.ts';
import { createPurchase, listPurchases } from '../database/purchases.ts';
import { createSale, getSale, salesTotals, type SaleInput } from '../database/sales.ts';
import { migrate, migrations } from '../database/schema.ts';
import { loadSettings, saveSettings } from '../database/settings.ts';
import { memoryDatabase, openTestShop, problem, product, twoMilk, type TestShop } from './shop.ts';

async function nothingSold(t: TestShop) {
  assert.equal(await t.count('sales'), 0);
  assert.equal(await t.count('sale_items'), 0);
  assert.equal(await t.stock(t.milk), 5);
  assert.equal(await t.stock(t.bread), 10);
}

test('a sale stores its total, its items and the new stock', async () => {
  const t = await openTestShop();
  const sale = await t.shop.write((db) =>
    createSale(db, {
      items: [{ productId: t.milk, quantity: 2 }, { productId: t.bread, quantity: 1 }],
      discount: { type: 'percent', rate: 1000 },
      tax: { mode: 'added', rate: 1600 },
      payment: { method: 'cash', receivedCents: 20000 },
      expectedTotalCents: 19888,
      staffName: 'Wanjiku',
    })
  );
  assert.equal(sale.changeCents, 112);
  const row = await t.db.getFirstAsync<Record<string, unknown>>('SELECT * FROM sales', []);
  assert.equal(row?.subtotal_cents, 19050);
  assert.equal(row?.discount_cents, 1905);
  assert.equal(row?.discount_rate, 1000);
  assert.equal(row?.tax_cents, 2743);
  assert.equal(row?.total_cents, 19888);
  assert.equal(row?.item_count, 3);
  assert.equal(await t.count('sale_items'), 2);
  assert.equal(await t.stock(t.milk), 3);
  assert.equal(await t.stock(t.bread), 9);
});

test('a sale that cannot be made leaves nothing behind', async () => {
  const t = await openTestShop();
  const refused: [string, Partial<SaleInput>][] = [
    ['errNotEnoughStock', { items: [{ productId: t.bread, quantity: 1 }, { productId: t.milk, quantity: 6 }] }],
    ['errNotEnoughStock', { items: [{ productId: t.milk, quantity: 3 }, { productId: t.milk, quantity: 3 }] }],
    ['errProductGone', { items: [{ productId: t.milk, quantity: 1 }, { productId: 99, quantity: 1 }] }],
    ['errQuantity', { items: [{ productId: t.milk, quantity: 1.5 }] }],
    ['errEmptyCart', { items: [] }],
    ['errTotalChanged', { expectedTotalCents: 11000 }],
    ['errCashTooLow', { payment: { method: 'cash', receivedCents: 11999 } }],
    ['errMpesaCode', { payment: { method: 'mpesa', code: 'ABC' } }],
    ['errDiscountTooBig', { discount: { type: 'amount', cents: 12001 } }],
  ];
  for (const [key, changes] of refused) {
    await assert.rejects(t.shop.write((db) => createSale(db, twoMilk(t, changes))), problem(key), key);
    await nothingSold(t);
  }
});

test('a sale that breaks off half way is undone', async () => {
  const t = await openTestShop();
  await assert.rejects(
    t.shop.write(async (db) => {
      await createSale(db, twoMilk(t));
      throw new Error('the phone is full');
    }),
    /full/
  );
  await nothingSold(t);
  await t.shop.write((db) => createSale(db, twoMilk(t)));
  assert.equal(await t.stock(t.milk), 3);
});

test('two sales at the same moment cannot sell the same stock twice', async () => {
  const t = await openTestShop();
  const three = twoMilk(t, { items: [{ productId: t.milk, quantity: 3 }], expectedTotalCents: 18000 });
  const results = await Promise.allSettled([
    t.shop.write((db) => createSale(db, three)),
    t.shop.write((db) => createSale(db, three)),
  ]);
  assert.deepEqual(results.map((r) => r.status), ['fulfilled', 'rejected']);
  assert.equal(await t.stock(t.milk), 2);
  assert.equal(await t.count('sales'), 1);
});

test('an M-Pesa code is kept in capitals and works once', async () => {
  const t = await openTestShop();
  const pay = (code: string) =>
    t.shop.write((db) => createSale(db, twoMilk(t, { payment: { method: 'mpesa', code } })));
  const sale = await pay('abc123def4');
  assert.deepEqual(sale.payment, { method: 'mpesa', code: 'ABC123DEF4' });
  await assert.rejects(pay('ABC123DEF4'), problem('errMpesaUsed'));
  assert.equal(await t.stock(t.milk), 3);
});

test('open screens hear about every sale and purchase, not about refused ones', async () => {
  const t = await openTestShop();
  let heard = 0;
  const stop = t.shop.subscribe(() => heard++);
  await t.shop.write((db) => createSale(db, twoMilk(t)));
  await t.shop.write((db) => createSale(db, twoMilk(t, { items: [] }))).catch(() => undefined);
  assert.equal(heard, 1);
  stop();
  await t.shop.write((db) => createSale(db, twoMilk(t)));
  assert.equal(heard, 1);
});

test('a purchase adds stock for each product, or stores nothing', async () => {
  const t = await openTestShop();
  const delivery = { supplierName: ' Dairy ', otherCostsCents: 20000, notes: 'paid later' };
  const item = (productId: number, quantity: number, lineTotalCents: number) => ({ productId, quantity, lineTotalCents });
  await t.shop.write((db) =>
    createPurchase(db, {
      ...delivery,
      items: [item(t.milk, 24, 100000), item(t.bread, 6, 30000)],
    })
  );
  assert.equal(await t.stock(t.milk), 29);
  assert.equal(await t.stock(t.bread), 16);
  const [purchase] = await t.shop.read(listPurchases);
  assert.equal(purchase.supplierName, 'Dairy');
  assert.equal(purchase.itemCount, 30);
  assert.equal(purchase.totalCents, 150000);
  assert.equal(purchase.notes, 'paid later');

  await assert.rejects(
    t.shop.write((db) =>
      createPurchase(db, { ...delivery, items: [item(t.milk, 1, 100), item(99, 1, 100)] })
    ),
    problem('errProductGone')
  );
  assert.equal(await t.stock(t.milk), 29);
  assert.equal(await t.count('purchases'), 1);
  assert.equal(await t.count('purchase_items'), 2);
});

test('products: checks, changes, and only an unused one can be deleted', async () => {
  const t = await openTestShop();
  const tea = product({ barcode: '616' });
  const add = (changes: object) => t.shop.write((db) => addProduct(db, { ...tea, ...changes }));
  await assert.rejects(add({ name: ' ' }), problem('errName'));
  await assert.rejects(add({ name: 'milk' }), problem('errSameName'));
  await assert.rejects(add({ priceCents: 0.5 }), problem('errPrice'));
  await assert.rejects(add({ costCents: -1 }), problem('errPrice'));
  await assert.rejects(add({ stockQuantity: -1 }), problem('errStock'));
  const id = await add({});
  await assert.rejects(add({ name: 'Coffee' }), problem('errSameBarcode'));
  await t.shop.write((db) => updateProduct(db, id, { ...tea, name: 'Green tea', costCents: 70 }));
  const names = async () => (await t.shop.read(listProducts)).map((p) => p.name);
  assert.deepEqual(await names(), ['Bread', 'Green tea', 'Milk']);

  await t.shop.write((db) => deleteProduct(db, id));
  await t.shop.write((db) => createSale(db, twoMilk(t)));
  await assert.rejects(t.shop.write((db) => deleteProduct(db, t.milk)), problem('errProductUsed'));
  assert.deepEqual(await names(), ['Bread', 'Milk']);
});

test('a product that is switched off cannot be sold, and can come back', async () => {
  const t = await openTestShop();
  await t.shop.write((db) => setProductActive(db, t.milk, false));
  await assert.rejects(t.shop.write((db) => createSale(db, twoMilk(t))), problem('errProductOff'));
  await nothingSold(t);
  await assert.rejects(
    t.shop.write((db) => addProduct(db, product({ name: 'milk' }))),
    problem('errSameNameOff')
  );
  await t.shop.write((db) => setProductActive(db, t.milk, true));
  await t.shop.write((db) => createSale(db, twoMilk(t)));
});

test('totals of today and of the week', async () => {
  const t = await openTestShop();
  const thursday = new Date(2026, 11, 24, 15);
  const sell = (day: number) =>
    t.shop.write((db) =>
      createSale(
        db,
        twoMilk(t, { items: [{ productId: t.milk, quantity: 1 }], expectedTotalCents: 6000 }),
        new Date(2026, 11, day, 9).getTime()
      )
    );
  await sell(19);
  await sell(20);
  await sell(24);
  assert.deepEqual({ ...(await t.shop.read((db) => salesTotals(db, thursday))) }, {
    todayCents: 6000,
    weekCents: 12000,
    lastSaleAt: new Date(2026, 11, 24, 9).getTime(),
  });
});

test('settings are kept, and new ones start at their usual value', async () => {
  const t = await openTestShop();
  assert.equal((await t.shop.read(loadSettings)).taxMode, 'none');
  await t.shop.write((db) => saveSettings(db, { shopName: 'Mama Mboga', taxMode: 'included', taxRate: 1600 }));
  await t.shop.write((db) => saveSettings(db, { taxRate: 800 }));
  const settings = await t.shop.read(loadSettings);
  assert.equal(settings.shopName, 'Mama Mboga');
  assert.equal(settings.taxRate, 800);
  assert.equal(settings.language, 'en');
});

test('a shop from before cost prices and PINs keeps its sales', async () => {
  const db = memoryDatabase();
  await migrate(db, migrations.slice(0, 1));
  await db.execAsync(`
    INSERT INTO products VALUES (4, 'Milk', '', 6000, 3, NULL, 1, 1);
    INSERT INTO sales VALUES (7, 1000, 2, 12000, 0, NULL, 'none', 0, 0, 12000, 'mpesa', NULL, 'ABC123DEF4');
    INSERT INTO sale_items VALUES (1, 7, 4, 'Milk', 2, 6000, 12000);
  `);
  await migrate(db);
  const old = await getSale(db, 7);
  assert.equal(old?.sale.mpesaCode, 'ABC123DEF4');
  assert.equal(old?.sale.cancelledAt, null);
  assert.equal(old?.items.length, 1);
  assert.deepEqual(await db.getAllAsync('PRAGMA foreign_key_check', []), []);
  const next = await createSale(db, {
    items: [{ productId: 4, quantity: 1 }],
    discount: null,
    tax: { mode: 'none', rate: 0 },
    payment: { method: 'cash', receivedCents: 6000 },
    expectedTotalCents: 6000,
    staffName: '',
  });
  assert.equal(next.id, 8);
});

test('a later version changes the tables and keeps the records', async () => {
  const db = memoryDatabase();
  await migrate(db);
  await addProduct(db, product({ name: 'Milk', stockQuantity: 5 }));
  const next = [...migrations, 'ALTER TABLE products ADD COLUMN shelf INTEGER NOT NULL DEFAULT 0'];
  await migrate(db, next);
  await migrate(db, next);
  const row = await db.getFirstAsync<Record<string, unknown>>('SELECT * FROM products', []);
  assert.equal(row?.stock_quantity, 5);
  assert.equal(row?.shelf, 0);

  // A step that fails is undone completely, and an older app does not touch newer records
  await assert.rejects(migrate(db, [...next, 'DROP TABLE settings; SELECT * FROM nowhere;']));
  await loadSettings(db);
  await migrate(db, next);
  await assert.rejects(migrate(db), problem('errNewerDatabase'));
});
