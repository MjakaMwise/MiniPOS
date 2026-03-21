import { Database } from '@nozbe/watermelondb';
import { schema } from './schema';
import Product from './models/Product';
import Sale from './models/Sale';
import SaleItem from './models/SaleItem';
import Purchase from './models/Purchase';
import User from './models/User';

// ─── Adapter: LokiJS (works everywhere — web, native, SSR) ────────────────────
// We use LokiJS universally to avoid native SQLite JSI crashes on web/SSR.
// For production native apps, you can switch to SQLiteAdapter in a .native.ts file.
const LokiJSAdapter = require('@nozbe/watermelondb/adapters/lokijs').default;

const adapter = new LokiJSAdapter({
  schema,
  useWebWorker: false,
  useIncrementalIndexedDB: true,
  dbName: 'minimartpos',
});

// ─── Database singleton ────────────────────────────────────────────────────────
export const database = new Database({
  adapter,
  modelClasses: [Product, Sale, SaleItem, Purchase, User],
});

// ─── Seed initial data ────────────────────────────────────────────────────────
export async function seedDatabase(): Promise<void> {
  const productsCollection = database.get<Product>('products');
  const usersCollection = database.get<User>('users');

  try {
    const existingProducts = await productsCollection.query().fetchCount();
    if (existingProducts > 0) return;
  } catch {
    // DB not ready yet, try seeding anyway
  }

  await database.write(async () => {
    const mockProducts = [
      { name: 'Milk', price: 2.5, stockQuantity: 45, category: 'Dairy' },
      { name: 'Bread', price: 1.2, stockQuantity: 12, category: 'Bakery' },
      { name: 'Eggs (dozen)', price: 3.5, stockQuantity: 8, category: 'Dairy' },
      { name: 'Cheese', price: 5.0, stockQuantity: 2, category: 'Dairy' },
      { name: 'Butter', price: 4.5, stockQuantity: 15, category: 'Dairy' },
      { name: 'Yogurt', price: 1.8, stockQuantity: 30, category: 'Dairy' },
      { name: 'Apples', price: 3.0, stockQuantity: 50, category: 'Produce' },
      { name: 'Bananas', price: 2.0, stockQuantity: 65, category: 'Produce' },
      { name: 'Tomatoes', price: 2.5, stockQuantity: 20, category: 'Produce' },
      { name: 'Lettuce', price: 1.5, stockQuantity: 35, category: 'Produce' },
      { name: 'Orange Juice', price: 4.0, stockQuantity: 25, category: 'Beverages' },
      { name: 'Water Bottle', price: 1.0, stockQuantity: 100, category: 'Beverages' },
    ];

    for (const p of mockProducts) {
      await productsCollection.create((product) => {
        product.name = p.name;
        product.price = p.price;
        product.stockQuantity = p.stockQuantity;
        product.category = p.category;
      });
    }

    const mockUsers = [
      { name: 'John Owner', email: 'john@shop.com', role: 'admin', passwordHash: 'admin123' },
      { name: 'Sarah Staff', email: 'sarah@shop.com', role: 'staff', passwordHash: 'staff123' },
      { name: 'Mike Cashier', email: 'mike@shop.com', role: 'staff', passwordHash: 'staff123' },
    ];

    for (const u of mockUsers) {
      await usersCollection.create((user) => {
        user.name = u.name;
        user.email = u.email;
        user.role = u.role;
        user.passwordHash = u.passwordHash;
      });
    }
  });

  console.log('[DB] Seed complete — 12 products + 3 users inserted');
}
