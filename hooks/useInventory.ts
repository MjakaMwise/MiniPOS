import { useAppContext } from '@/context/AppContext';
import { addExampleProducts } from '@/database/examples';
import {
  addProduct,
  deleteProduct,
  listProducts,
  updateProduct,
  type Product,
  type ProductInput,
} from '@/database/products';
import { useLiveQuery } from './useLiveQuery';

const NONE: Product[] = [];

export function useInventory() {
  const { shop } = useAppContext();
  const products = useLiveQuery(listProducts);

  return {
    products: products ?? NONE,
    loading: products === undefined,
    addProduct: (input: ProductInput) => shop.write((db) => addProduct(db, input)),
    updateProduct: (id: number, input: ProductInput) =>
      shop.write((db) => updateProduct(db, id, input)),
    deleteProduct: (id: number) => shop.write((db) => deleteProduct(db, id)),
    addExamples: () => shop.write(addExampleProducts),
  };
}
