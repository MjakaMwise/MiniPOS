import { useDatabase } from '@nozbe/watermelondb/react';
import { Q } from '@nozbe/watermelondb';
import { useEffect, useState, useCallback } from 'react';
import Sale from '@/database/models/Sale';
import SaleItem from '@/database/models/SaleItem';
import Product from '@/database/models/Product';

export interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  category?: string;
}

export interface SaleData {
  id: string;
  totalAmount: number;
  taxAmount: number;
  itemCount: number;
  createdAt: Date;
}

export function useSales() {
  const database = useDatabase();
  const [sales, setSales] = useState<SaleData[]>([]);
  const [todayTotal, setTodayTotal] = useState(0);
  const [weekTotal, setWeekTotal] = useState(0);

  const fetchSales = useCallback(async () => {
    const collection = database.get<Sale>('sales');
    const results = await collection.query().fetch();
    const data = results.map((s) => ({
      id: s.id,
      totalAmount: s.totalAmount,
      taxAmount: s.taxAmount,
      itemCount: s.itemCount,
      createdAt: s.createdAt,
    }));
    setSales(data);

    // Compute today and week totals
    const now = Date.now();
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const startOfWeek = new Date();
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    let todaySum = 0;
    let weekSum = 0;
    for (const s of data) {
      const t = s.createdAt.getTime();
      if (t >= startOfDay.getTime()) todaySum += s.totalAmount;
      if (t >= startOfWeek.getTime()) weekSum += s.totalAmount;
    }
    setTodayTotal(todaySum);
    setWeekTotal(weekSum);
  }, [database]);

  useEffect(() => {
    fetchSales();
    const subscription = database.get<Sale>('sales').query().observe().subscribe(() => {
      fetchSales();
    });
    return () => subscription.unsubscribe();
  }, [fetchSales]);

  const createSale = useCallback(
    async (cartItems: CartItem[]) => {
      const subtotal = cartItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
      const tax = subtotal * 0.1;
      const total = subtotal + tax;
      const itemCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);

      await database.write(async () => {
        // Insert sale record
        const saleRecord = await database.get<Sale>('sales').create((s) => {
          s.totalAmount = total;
          s.taxAmount = tax;
          s.itemCount = itemCount;
        });

        // Insert sale_items and debit stock
        for (const item of cartItems) {
          await database.get<SaleItem>('sale_items').create((si) => {
            si.saleId = saleRecord.id;
            si.productId = item.id;
            si.productName = item.name;
            si.quantity = item.quantity;
            si.unitPrice = item.price;
            si.lineTotal = item.price * item.quantity;
          });

          // Debit stock
          try {
            const product = await database.get<Product>('products').find(item.id);
            await product.update((p) => {
              p.stockQuantity = Math.max(0, p.stockQuantity - item.quantity);
            });
          } catch {
            // Product might have been deleted — skip stock debit
          }
        }
      });
    },
    [database]
  );

  return { sales, todayTotal, weekTotal, createSale };
}
