import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Product } from '../database/products.ts';
import { addOne, searchProducts, setQuantity, toLines } from '../lib/cart.ts';

const milk: Product = {
  id: 1,
  name: 'Milk',
  category: 'Dairy',
  priceCents: 6000,
  costCents: null,
  lowAt: 10,
  stockQuantity: 2,
  barcode: '6161',
  active: 1,
};
const gone = { ...milk, id: 2, name: 'Bread', category: 'Bakery', stockQuantity: 0, barcode: null };

test('the cart never holds more than is in stock', () => {
  let cart = addOne([], milk);
  cart = addOne(addOne(cart, milk), milk);
  assert.deepEqual(cart, [{ productId: 1, quantity: 2 }]);
  assert.deepEqual(setQuantity([], milk, 99), [{ productId: 1, quantity: 2 }]);
  assert.deepEqual(addOne([], gone), []);
  assert.deepEqual(setQuantity(cart, milk, 0), []);
});

test('the cart follows new prices and stock', () => {
  const cart = [{ productId: 1, quantity: 2 }, { productId: 9, quantity: 1 }];
  const lines = toLines(cart, [{ ...milk, priceCents: 6500, stockQuantity: 1 }]);
  assert.equal(lines.length, 1);
  assert.equal(lines[0].lineCents, 13000);
  assert.equal(lines[0].tooMany, true);
});

test('search finds names, categories and whole barcodes', () => {
  const find = (text: string) => searchProducts([milk, gone], text).map((p) => p.id);
  assert.deepEqual(find('MIL'), [1]);
  assert.deepEqual(find('bakery'), [2]);
  assert.deepEqual(find('6161'), [1]);
  assert.deepEqual(find('616'), []);
  assert.deepEqual(find(' '), [1, 2]);
});
