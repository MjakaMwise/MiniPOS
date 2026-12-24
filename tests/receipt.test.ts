import assert from 'node:assert/strict';
import { test } from 'node:test';

import { getTranslation } from '../constants/i18n.ts';
import { cancelSale, createSale, getSale } from '../database/sales.ts';
import { makeReceipt, receiptHtml, receiptText } from '../lib/receipt.ts';
import { openTestShop, twoMilk, type TestShop } from './shop.ts';

const SHOP = { shopName: 'Duka <b>&', shopAddress: '', shopPhone: '0700 000 000' };

async function receiptOf(t: TestShop, id: number) {
  const record = await t.shop.read((db) => getSale(db, id));
  return makeReceipt(record!, SHOP, (key, params) => getTranslation(key, 'en', params), () => 'some day');
}

test('a receipt shows what was sold, the discount, the tax and the change', async () => {
  const t = await openTestShop();
  const { id } = await t.shop.write((db) =>
    createSale(
      db,
      twoMilk(t, {
        discount: { type: 'amount', cents: 1000 },
        tax: { mode: 'added', rate: 1600 },
        expectedTotalCents: 12760,
      })
    )
  );
  const receipt = await receiptOf(t, id);
  assert.deepEqual(receipt.shop, ['Duka <b>&', '0700 000 000']);
  const text = receiptText(receipt);
  for (const part of ['2 × KSh 60.00 = KSh 120.00', 'Discount: -KSh 10.00', 'Tax (16%): KSh 17.60', 'Total: KSh 127.60', 'Cash: KSh 200.00', 'Change to give: KSh 72.40', 'Served by Wanjiku']) {
    assert.ok(text.includes(part), part);
  }
  assert.equal(receipt.cancelled, null);
});

test('names on a printed receipt cannot become HTML', async () => {
  const t = await openTestShop();
  await t.db.runAsync('UPDATE products SET name = ?', [`<img src=x onerror="alert('1')">`]);
  const { id } = await t.shop.write((db) => createSale(db, twoMilk(t, { staffName: '<script>' })));
  await t.shop.write((db) => cancelSale(db, { id, reason: '<i>oops', staffName: '' }));
  const receipt = await receiptOf(t, id);
  const html = receiptHtml(receipt);
  assert.ok(!/<img|<script|<i>|<b>&/.test(html));
  assert.ok(html.includes('&#60;i&#62;oops'));
  assert.match(receiptText(receipt), /CANCELLED/);
});
