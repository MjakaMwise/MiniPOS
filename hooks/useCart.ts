import { useAppContext } from '@/context/AppContext';
import type { Product } from '@/database/products';
import { createSale, type Payment, type SavedSale } from '@/database/sales';
import { requireOwner } from '@/database/staff';
import { addOne, setQuantity, toLines } from '@/lib/cart';
import { ShopError } from '@/lib/errors';
import type { Discount } from '@/lib/money';
import { useInventory } from './useInventory';

/** The cart with the prices and stock of this moment. */
export function useCart() {
  const { shop, cart, setCart, settings, user, isOwner } = useAppContext();
  const { products, loading } = useInventory();
  const lines = toLines(cart, products);
  const tax = { mode: settings.taxMode, rate: settings.taxRate };

  return {
    products,
    loading,
    lines,
    count: lines.reduce((sum, line) => sum + line.quantity, 0),
    tax,
    mayDiscount: isOwner || settings.cashierDiscount,
    addToCart: (product: Product) => setCart((items) => addOne(items, product)),
    setCartQuantity: (product: Product, quantity: number) =>
      setCart((items) => setQuantity(items, product, quantity)),

    /** Stores the sale and empties the cart. Throws a ShopError when it cannot be sold. */
    async sell(discount: Discount | null, payment: Payment, totalCents: number): Promise<SavedSale> {
      if (!user) throw new ShopError('errPersonGone');
      const sale = await shop.write(async (db) => {
        if (discount && !settings.cashierDiscount) await requireOwner(db, user.id);
        return createSale(db, {
          items: lines.map(({ productId, quantity }) => ({ productId, quantity })),
          discount,
          tax,
          payment,
          expectedTotalCents: totalCents,
          staffName: user.name,
        });
      });
      setCart([]);
      return sale;
    },
  };
}
