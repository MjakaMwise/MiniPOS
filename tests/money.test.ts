import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  calculateSale,
  formatMoney,
  formatRate,
  moneyToText,
  parseMoney,
  parseQuantity,
  parseRate,
  readMpesaCode,
  suggestCash,
} from '../lib/money.ts';
import { problem } from './shop.ts';

const none = { mode: 'none', rate: 0 } as const;

test('typed amounts become whole cents', () => {
  assert.equal(parseMoney('1250'), 125000);
  assert.equal(parseMoney(' 1,250.50 '), 125050);
  assert.equal(parseMoney('KSh 99.5'), 9950);
  assert.equal(parseMoney('12,50'), 1250);
  assert.equal(parseMoney('0.29'), 29);
  for (const wrong of ['', '-5', 'abc', '1.234', '1,2,3', '5.', '1e3', '999999999999']) {
    assert.equal(parseMoney(wrong), null, wrong);
  }
});

test('amounts are shown in shillings', () => {
  assert.equal(formatMoney(0), 'KSh 0.00');
  assert.equal(formatMoney(123456789), 'KSh 1,234,567.89');
  assert.equal(formatMoney(-50), '-KSh 0.50');
  assert.equal(moneyToText(12050), '120.50');
  assert.equal(moneyToText(12000), '120');
});

test('rates and quantities', () => {
  assert.equal(parseRate('16%'), 1600);
  assert.equal(parseRate('7.5'), 750);
  assert.equal(parseRate('101'), null);
  assert.equal(formatRate(750), '7.5%');
  assert.equal(parseQuantity('12'), 12);
  assert.equal(parseQuantity('1.5'), null);
  assert.equal(parseQuantity('-1'), null);
});

test('three times KSh 0.10 is exactly KSh 0.30', () => {
  assert.equal(calculateSale([{ priceCents: 10, quantity: 3 }], null, none).totalCents, 30);
});

test('a discount is taken off the total', () => {
  const lines = [{ priceCents: 12500, quantity: 1 }];
  assert.deepEqual(calculateSale(lines, { type: 'percent', rate: 1000 }, none), {
    subtotalCents: 12500,
    discountCents: 1250,
    taxCents: 0,
    totalCents: 11250,
  });
  assert.equal(calculateSale(lines, { type: 'amount', cents: 2500 }, none).totalCents, 10000);
  assert.equal(calculateSale(lines, { type: 'amount', cents: 12500 }, none).totalCents, 0);
  assert.throws(
    () => calculateSale(lines, { type: 'amount', cents: 12501 }, none),
    problem('errDiscountTooBig')
  );
  assert.throws(
    () => calculateSale(lines, { type: 'percent', rate: 10001 }, none),
    problem('errDiscountTooBig')
  );
});

test('tax is part of the price, added to it, or left out', () => {
  const lines = [{ priceCents: 11600, quantity: 1 }];
  const included = calculateSale(lines, null, { mode: 'included', rate: 1600 });
  assert.equal(included.taxCents, 1600);
  assert.equal(included.totalCents, 11600);
  const added = calculateSale(lines, { type: 'amount', cents: 1600 }, { mode: 'added', rate: 1600 });
  assert.equal(added.taxCents, 1600);
  assert.equal(added.totalCents, 11600);
  assert.equal(calculateSale(lines, null, none).taxCents, 0);
  // 16% of KSh 0.03 is half a cent short of one: rounded to the nearest cent
  assert.equal(calculateSale([{ priceCents: 3, quantity: 1 }], null, { mode: 'added', rate: 1600 }).taxCents, 0);
  assert.equal(calculateSale([{ priceCents: 25, quantity: 1 }], null, { mode: 'added', rate: 1000 }).taxCents, 3);
});

test('cash suggestions are always more than the total', () => {
  assert.deepEqual(suggestCash(21000), [30000, 50000, 100000]);
  assert.deepEqual(suggestCash(50000), [100000]);
});

test('M-Pesa codes', () => {
  assert.equal(readMpesaCode(' abc1 23def4 '), 'ABC123DEF4');
  assert.equal(readMpesaCode('ABC123'), null);
  assert.equal(readMpesaCode('ABC123DEF-'), null);
});
