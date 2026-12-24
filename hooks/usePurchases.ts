import { useAppContext } from '@/context/AppContext';
import {
  cancelPurchase,
  createPurchase,
  listPurchases,
  type Purchase,
  type PurchaseInput,
} from '@/database/purchases';
import { useLiveQuery } from './useLiveQuery';

const NONE: Purchase[] = [];

/** For the owner: a purchase shows what the products cost. */
export function usePurchases() {
  const { ownerWrite } = useAppContext();
  const purchases = useLiveQuery(listPurchases);

  return {
    purchases: purchases ?? NONE,
    createPurchase: (input: PurchaseInput) => ownerWrite((db) => createPurchase(db, input)),
    cancelPurchase: (id: number, reason: string) =>
      ownerWrite((db) => cancelPurchase(db, { id, reason })),
  };
}
