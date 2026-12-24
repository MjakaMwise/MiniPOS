import { useAppContext } from '@/context/AppContext';
import type { Product } from '@/database/products';
import { createSale, type Payment, type SavedSale } from '@/database/sales';
import { addOne, setQuantity, toLines } from '@/lib/cart';
import type { Discount } from '@/lib/money';
import { useInventory } from './useInventory';

/** The cart with the prices and stock of this moment. */
export function useCart() {
  const { shop, cart, setCart, settings } = useAppContext();
  const { products, loading } = useInventory();
  const lines = toLines(cart, products);
  const tax = { mode: settings.taxMode, rate: settings.taxRate };

  return {
    products,
    loading,
    lines,
    count: lines.reduce((sum, line) => sum + line.quantity, 0),
    tax,
    addToCart: (product: Product) => setCart((items) => addOne(items, product)),
    setCartQuantity: (product: Product, quantity: number) =>
      setCart((items) => setQuantity(items, product, quantity)),

    /** Stores the sale and empties the cart. Throws a ShopError when it cannot be sold. */
    async sell(discount: Discount | null, payment: Payment, totalCents: number): Promise<SavedSale> {
      const sale = await shop.write((db) =>
        createSale(db, {
          items: lines.map(({ productId, quantity }) => ({ productId, quantity })),
          discount,
          tax,
          payment,
          expectedTotalCents: totalCents,
        })
      );
      setCart([]);
      return sale;
    },
  };
}
