import type { SqlDatabase } from './client.ts';
import { addProduct, LOW_AT } from './products.ts';

// To try the till. The prices are examples, not today's shop prices.
const EXAMPLES: [name: string, category: string, shillings: number, stock: number][] = [
  ['Maize flour 2 kg (example)', 'Flour', 200, 24],
  ['Sugar 1 kg (example)', 'Groceries', 150, 30],
  ['Milk 500 ml (example)', 'Dairy', 60, 40],
  ['Bread 400 g (example)', 'Bakery', 70, 12],
  ['Cooking oil 1 litre (example)', 'Groceries', 300, 8],
  ['Bar soap (example)', 'Household', 180, 15],
];

export async function addExampleProducts(db: SqlDatabase): Promise<void> {
  for (const [name, category, shillings, stockQuantity] of EXAMPLES) {
    await addProduct(db, {
      name,
      category,
      priceCents: shillings * 100,
      costCents: null,
      lowAt: LOW_AT,
      stockQuantity,
      barcode: null,
    });
  }
}
