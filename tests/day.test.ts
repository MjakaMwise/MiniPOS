import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  correctStock,
  getProduct,
  isLow,
  listCorrections,
  listProductsWithoutCost,
  updateProduct,
} from '../database/products.ts';
import { cancelPurchase, createPurchase, getPurchase } from '../database/purchases.ts';
import { periodOf, readReport } from '../database/reports.ts';
import { cancelSale, createSale, getSale, listSales, salesTotals } from '../database/sales.ts';
import { openTestShop, problem, product, twoMilk, type TestShop } from './shop.ts';

const TAX = { mode: 'included', rate: 1600 } as const;
const at = (day: number, hour = 9, month = 11) => new Date(2026, month, day, hour).getTime();

const setCost = (t: TestShop, id: number, costCents: number | null) =>
  t.shop.write(async (db) => updateProduct(db, id, { ...(await getProduct(db, id)), costCents }));

test('cancelling a sale puts the stock back, keeps the sale and frees the M-Pesa code', async () => {
  const t = await openTestShop();
  const paid = twoMilk(t, { payment: { method: 'mpesa', code: 'ABC123DEF4' } });
  const { id } = await t.shop.write((db) => createSale(db, paid));
  const cancel = (reason: string) =>
    t.shop.write((db) => cancelSale(db, { id, reason, staffName: 'Wanjiku' }));

  await assert.rejects(cancel(' '), problem('errReason'));
  assert.equal(await t.stock(t.milk), 3);
  await cancel(' wrong product ');
  assert.equal(await t.stock(t.milk), 5);
  await assert.rejects(cancel('again'), problem('errAlreadyCancelled'));
  assert.equal(await t.stock(t.milk), 5);

  const record = await t.shop.read((db) => getSale(db, id));
  assert.equal(record?.sale.cancelReason, 'wrong product');
  assert.equal(record?.sale.cancelledBy, 'Wanjiku');
  assert.equal(record?.items[0].quantity, 2);
  assert.equal((await t.shop.read((db) => salesTotals(db))).todayCents, 0);

  const again = await t.shop.write((db) => createSale(db, paid));
  assert.equal(again.id, id + 1);
  await assert.rejects(t.shop.write((db) => createSale(db, paid)), problem('errMpesaUsed'));
});

test('stock goes back to a product that was switched off or renamed since', async () => {
  const t = await openTestShop();
  const { id } = await t.shop.write((db) => createSale(db, twoMilk(t)));
  await t.shop.write((db) => updateProduct(db, t.milk, product({ name: 'Fresh milk' })));
  await t.db.runAsync('UPDATE products SET active = 0', []);
  await t.shop.write((db) => cancelSale(db, { id, reason: 'returned', staffName: '' }));
  assert.equal(await t.stock(t.milk), 5);
});

test('past sales: newest first, a few at a time, found by number or code', async () => {
  const t = await openTestShop();
  const one = { items: [{ productId: t.bread, quantity: 1 }], expectedTotalCents: 7050 };
  await t.shop.write((db) => createSale(db, twoMilk(t, one), at(1)));
  await t.shop.write((db) =>
    createSale(db, twoMilk(t, { ...one, payment: { method: 'mpesa', code: 'QWE12RTY34' } }), at(2))
  );
  await t.shop.write((db) => createSale(db, twoMilk(t, one), at(3)));
  const find = async (text: string, limit = 50) =>
    (await t.shop.read((db) => listSales(db, text, limit))).map((sale) => sale.id);
  assert.deepEqual(await find(''), [3, 2, 1]);
  assert.deepEqual(await find('', 2), [3, 2]);
  assert.deepEqual(await find(' #2'), [2]);
  assert.deepEqual(await find('qwe12'), [2]);
  assert.deepEqual(await find('%'), []);
});

test('a delivery gives the average cost of a piece, and cancelling it takes that back', async () => {
  const t = await openTestShop();
  const deliver = (quantity: number, lineTotalCents: number, now?: number) =>
    t.shop.write((db) =>
      createPurchase(
        db,
        { supplierName: 'Dairy', otherCostsCents: 0, notes: '', items: [{ productId: t.milk, quantity, lineTotalCents }] },
        now
      )
    );
  const cost = async () => (await t.shop.read((db) => getProduct(db, t.milk))).costCents;

  await setCost(t, t.milk, 4000);
  // 5 at KSh 40 and 15 at KSh 48
  const id = await deliver(15, 72000);
  assert.equal(await cost(), 4600);
  await t.shop.write((db) => cancelPurchase(db, { id, reason: 'typed twice' }));
  assert.equal(await cost(), 4000);
  assert.equal(await t.stock(t.milk), 5);
  assert.equal((await t.shop.read((db) => getPurchase(db, id)))?.purchase.cancelReason, 'typed twice');
  await assert.rejects(
    t.shop.write((db) => cancelPurchase(db, { id, reason: 'again' })),
    problem('errAlreadyCancelled')
  );

  // An unknown old cost says nothing about the new one
  await setCost(t, t.milk, null);
  const second = await deliver(3, 10000);
  assert.equal(await cost(), 3333);
  await t.shop.write((db) =>
    createSale(db, twoMilk(t, { items: [{ productId: t.milk, quantity: 6 }], expectedTotalCents: 36000, payment: { method: 'cash', receivedCents: 36000 } }))
  );
  await assert.rejects(
    t.shop.write((db) => cancelPurchase(db, { id: second, reason: 'x' })),
    problem('errDeliverySold')
  );
  await assert.rejects(deliver(0, 100), problem('errQuantity'));
  await assert.rejects(deliver(1, -1), problem('errAmount'));
  await assert.rejects(
    t.shop.write((db) => createPurchase(db, { supplierName: 'X', otherCostsCents: 0, notes: '', items: [] })),
    problem('errEmptyPurchase')
  );
});

test('cancelling a mistyped delivery brings back the cost there was, also after a sale', async () => {
  for (const before of [null, 4000]) {
    const t = await openTestShop();
    await setCost(t, t.milk, before);
    // KSh 50,000 typed in place of KSh 500
    const item = { productId: t.milk, quantity: 10, lineTotalCents: 5_000_000 };
    const id = await t.shop.write((db) =>
      createPurchase(db, { supplierName: 'Dairy', otherCostsCents: 0, notes: '', items: [item] })
    );
    await t.shop.write((db) => createSale(db, twoMilk(t)));
    await t.shop.write((db) => cancelPurchase(db, { id, reason: 'wrong amount' }));
    assert.equal((await t.shop.read((db) => getProduct(db, t.milk))).costCents, before);
  }
});

test('a stock correction needs a reason and is written down', async () => {
  const t = await openTestShop();
  const correct = (changes: object) =>
    t.shop.write((db) =>
      correctStock(db, {
        productId: t.milk,
        expectedStock: 5,
        newStock: 3,
        reason: 'broken',
        note: '',
        staffName: 'Wanjiku',
        ...changes,
      })
    );
  await assert.rejects(correct({ newStock: -1 }), problem('errStock'));
  await assert.rejects(correct({ newStock: 5 }), problem('errSameStock'));
  await assert.rejects(correct({ expectedStock: 9 }), problem('errStockChanged'));
  await assert.rejects(correct({ reason: 'other' }), problem('errReason'));
  assert.equal(await t.stock(t.milk), 5);
  await correct({});
  assert.equal(await t.stock(t.milk), 3);
  const [row] = await t.shop.read((db) => listCorrections(db, t.milk));
  assert.deepEqual([row.stockBefore, row.stockAfter, row.reason, row.staffName], [5, 3, 'broken', 'Wanjiku']);
});

test('running low follows the number of the product itself', async () => {
  const t = await openTestShop();
  const milk = await t.shop.read((db) => getProduct(db, t.milk));
  assert.equal(isLow(milk), true);
  assert.equal(isLow({ ...milk, lowAt: 5 }), false);
  assert.equal(isLow({ ...milk, lowAt: 0, stockQuantity: 0 }), false);
  assert.equal(isLow({ ...milk, active: 0 }), false);
});

test('a cashier gets the products without what they cost', async () => {
  const t = await openTestShop();
  await setCost(t, t.milk, 4000);
  const products = await t.shop.read(listProductsWithoutCost);
  assert.deepEqual(products.map((p) => p.costCents), [null, null]);
});

test('results of a day and a month: profit without tax, cost at the time, nothing cancelled', async () => {
  const t = await openTestShop();
  await setCost(t, t.milk, 4000);
  const sell = (now: number, changes = {}) =>
    t.shop.write((db) => createSale(db, twoMilk(t, { tax: TAX, ...changes }), now));
  await sell(at(30, 23, 10));
  await sell(at(1, 0));
  // A dearer delivery later must not change what was earned before
  await setCost(t, t.milk, 5500);
  await sell(at(24), {
    items: [{ productId: t.bread, quantity: 2 }],
    discount: { type: 'amount', cents: 100 },
    payment: { method: 'mpesa', code: 'ABC123DEF4' },
    expectedTotalCents: 14000,
    staffName: 'Otieno',
  });
  const wrong = await sell(at(24), { items: [{ productId: t.milk, quantity: 1 }], expectedTotalCents: 6000 });
  await t.shop.write((db) => cancelSale(db, { id: wrong.id, reason: 'x', staffName: '' }));
  await t.shop.write((db) =>
    createPurchase(db, { supplierName: 'X', otherCostsCents: 5000, notes: '', items: [] }, at(24))
  );

  const read = (kind: 'day' | 'month', time: number, steps = 0) =>
    t.shop.read((db) => {
      const { start, end } = periodOf(kind, time, steps);
      return readReport(db, start, end);
    });
  const month = await read('month', at(24));
  assert.equal(month.saleCount, 2);
  assert.equal(month.soldCents, 26000);
  assert.equal(month.discountCents, 100);
  assert.equal(month.taxCents, 1655 + 1931);
  assert.equal(month.costCents, 8000);
  assert.equal(month.profitCents, 26000 - 3586 - 8000);
  assert.equal(month.piecesWithoutCost, 2);
  assert.deepEqual([month.cashCents, month.mpesaCents], [12000, 14000]);
  assert.deepEqual([month.cancelledCount, month.cancelledCents], [1, 6000]);
  assert.equal(month.spentCents, 5000);
  assert.deepEqual(month.days.map((d) => new Date(d.start).getDate()), [1, 24]);
  assert.deepEqual(month.staff.map((p) => [p.name, p.cashCents]), [['Wanjiku', 12000], ['Otieno', 0]]);
  assert.deepEqual(month.products.map((p) => [p.name, p.quantity]), [['Bread', 2], ['Milk', 2]]);

  assert.equal((await read('day', at(24))).soldCents, 14000);
  assert.equal((await read('day', at(24), -1)).saleCount, 0);
  assert.equal((await read('month', at(24), -1)).soldCents, 12000);
});
