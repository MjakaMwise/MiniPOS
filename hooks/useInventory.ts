import { useDatabase } from '@nozbe/watermelondb/react';
import { Q } from '@nozbe/watermelondb';
import { useEffect, useState, useCallback } from 'react';
import Product from '@/database/models/Product';

export interface ProductData {
  id: string;
  name: string;
  price: number;
  stockQuantity: number;
  category: string;
}

function toProductData(p: Product): ProductData {
  return {
    id: p.id,
    name: p.name,
    price: p.price,
    stockQuantity: p.stockQuantity,
    category: p.category,
  };
}

export function useInventory() {
  const database = useDatabase();
  const [products, setProducts] = useState<ProductData[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchProducts = useCallback(async () => {
    const collection = database.get<Product>('products');
    const results = await collection.query().fetch();
    setProducts(results.map(toProductData));
    setLoading(false);
  }, [database]);

  useEffect(() => {
    fetchProducts();
    // Subscribe to live changes
    const collection = database.get<Product>('products');
    const subscription = collection.query().observe().subscribe((results) => {
      setProducts(results.map(toProductData));
      setLoading(false);
    });
    return () => subscription.unsubscribe();
  }, [fetchProducts]);

  const addProduct = useCallback(
    async (data: Omit<ProductData, 'id'>) => {
      await database.write(async () => {
        await database.get<Product>('products').create((p) => {
          p.name = data.name;
          p.price = data.price;
          p.stockQuantity = data.stockQuantity;
          p.category = data.category;
        });
      });
    },
    [database]
  );

  const updateProduct = useCallback(
    async (id: string, data: Partial<Omit<ProductData, 'id'>>) => {
      await database.write(async () => {
        const product = await database.get<Product>('products').find(id);
        await product.update((p) => {
          if (data.name !== undefined) p.name = data.name;
          if (data.price !== undefined) p.price = data.price;
          if (data.stockQuantity !== undefined) p.stockQuantity = data.stockQuantity;
          if (data.category !== undefined) p.category = data.category;
        });
      });
    },
    [database]
  );

  const adjustStock = useCallback(
    async (id: string, delta: number) => {
      await database.write(async () => {
        const product = await database.get<Product>('products').find(id);
        await product.update((p) => {
          p.stockQuantity = Math.max(0, p.stockQuantity + delta);
        });
      });
    },
    [database]
  );

  const deleteProduct = useCallback(
    async (id: string) => {
      await database.write(async () => {
        const product = await database.get<Product>('products').find(id);
        await product.destroyPermanently();
      });
    },
    [database]
  );

  const getLowStockProducts = useCallback(
    async (threshold = 10): Promise<ProductData[]> => {
      const collection = database.get<Product>('products');
      const results = await collection.query(Q.where('stock_quantity', Q.lt(threshold))).fetch();
      return results.map(toProductData);
    },
    [database]
  );

  return { products, loading, addProduct, updateProduct, adjustStock, deleteProduct, getLowStockProducts };
}
