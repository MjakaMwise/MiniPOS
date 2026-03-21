import { useDatabase } from '@nozbe/watermelondb/react';
import { useEffect, useState, useCallback } from 'react';
import Purchase from '@/database/models/Purchase';
import Product from '@/database/models/Product';

export interface PurchaseData {
  id: string;
  supplierName: string;
  totalAmount: number;
  itemCount: number;
  notes: string;
  createdAt: Date;
}

export interface CreatePurchaseInput {
  supplierName: string;
  totalAmount: number;
  notes?: string;
  items: Array<{ productId: string; quantity: number }>;
}

export function usePurchases() {
  const database = useDatabase();
  const [purchases, setPurchases] = useState<PurchaseData[]>([]);

  const fetchPurchases = useCallback(async () => {
    const collection = database.get<Purchase>('purchases');
    const results = await collection.query().fetch();
    setPurchases(
      results
        .map((p) => ({
          id: p.id,
          supplierName: p.supplierName,
          totalAmount: p.totalAmount,
          itemCount: p.itemCount,
          notes: p.notes,
          createdAt: p.createdAt,
        }))
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    );
  }, [database]);

  useEffect(() => {
    fetchPurchases();
    const subscription = database
      .get<Purchase>('purchases')
      .query()
      .observe()
      .subscribe(() => fetchPurchases());
    return () => subscription.unsubscribe();
  }, [fetchPurchases]);

  const createPurchase = useCallback(
    async (input: CreatePurchaseInput) => {
      const totalItems = input.items.reduce((sum, i) => sum + i.quantity, 0);

      await database.write(async () => {
        // Insert purchase record
        await database.get<Purchase>('purchases').create((p) => {
          p.supplierName = input.supplierName;
          p.totalAmount = input.totalAmount;
          p.itemCount = totalItems;
          p.notes = input.notes ?? '';
        });

        // Credit stock for each item
        for (const item of input.items) {
          try {
            const product = await database.get<Product>('products').find(item.productId);
            await product.update((p) => {
              p.stockQuantity = p.stockQuantity + item.quantity;
            });
          } catch {
            // Product not found — skip
          }
        }
      });
    },
    [database]
  );

  return { purchases, createPurchase };
}
