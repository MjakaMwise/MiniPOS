import type { Product } from '../database/products.ts';

export interface CartItem {
  productId: number;
  quantity: number;
}

export interface CartLine extends CartItem {
  product: Product;
  lineCents: number;
  /** More in the cart than on the shelf, for example after the stock was corrected */
  tooMany: boolean;
}

/** Sets how many of a product are in the cart: never more than in stock, and none removes it. */
export function setQuantity(cart: CartItem[], product: Product, quantity: number): CartItem[] {
  const allowed = Math.min(quantity, product.stockQuantity);
  if (allowed <= 0) return cart.filter((item) => item.productId !== product.id);
  if (cart.some((item) => item.productId === product.id)) {
    return cart.map((item) =>
      item.productId === product.id ? { ...item, quantity: allowed } : item
    );
  }
  return [...cart, { productId: product.id, quantity: allowed }];
}

export function addOne(cart: CartItem[], product: Product): CartItem[] {
  const inCart = cart.find((item) => item.productId === product.id)?.quantity ?? 0;
  return setQuantity(cart, product, inCart + 1);
}

/** The cart with today's names, prices and stock. */
export function toLines(cart: CartItem[], products: Product[]): CartLine[] {
  return cart.flatMap((item) => {
    const product = products.find((p) => p.id === item.productId);
    if (!product) return [];
    return [
      {
        ...item,
        product,
        lineCents: product.priceCents * item.quantity,
        tooMany: item.quantity > product.stockQuantity,
      },
    ];
  });
}

/** Products whose name or category contains the text, or whose barcode is exactly the text. */
export function searchProducts(products: Product[], text: string): Product[] {
  const query = text.trim().toLowerCase();
  if (!query) return products;
  return products.filter(
    (p) =>
      p.name.toLowerCase().includes(query) ||
      p.category.toLowerCase().includes(query) ||
      p.barcode?.toLowerCase() === query
  );
}
