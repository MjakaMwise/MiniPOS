import { useAppContext } from '@/context/AppContext';
import { addExampleProducts } from '@/database/examples';
import {
  addProduct,
  correctStock,
  deleteProduct,
  listProducts,
  listProductsWithoutCost,
  setProductActive,
  updateProduct,
  type CorrectionInput,
  type Product,
  type ProductInput,
} from '@/database/products';
import { useLiveQuery } from './useLiveQuery';

const NONE: Product[] = [];

/** `products` are those on sale, `allProducts` also those that are switched off. */
export function useInventory() {
  const { ownerWrite, isOwner, user } = useAppContext();
  const all = useLiveQuery(isOwner ? listProducts : listProductsWithoutCost);
  const allProducts = all ?? NONE;

  return {
    allProducts,
    products: allProducts.filter((p) => p.active),
    loading: all === undefined,
    addProduct: (input: ProductInput & { stockQuantity: number }) =>
      ownerWrite((db) => addProduct(db, input)),
    updateProduct: (id: number, input: ProductInput) =>
      ownerWrite((db) => updateProduct(db, id, input)),
    setProductActive: (id: number, active: boolean) =>
      ownerWrite((db) => setProductActive(db, id, active)),
    deleteProduct: (id: number) => ownerWrite((db) => deleteProduct(db, id)),
    correctStock: (input: Omit<CorrectionInput, 'staffName'>) =>
      ownerWrite((db) => correctStock(db, { ...input, staffName: user?.name ?? '' })),
    addExamples: () => ownerWrite(addExampleProducts),
  };
}
