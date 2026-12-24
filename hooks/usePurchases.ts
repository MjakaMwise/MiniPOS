import { useAppContext } from '@/context/AppContext';
import { createPurchase, listPurchases, type Purchase, type PurchaseInput } from '@/database/purchases';
import { useLiveQuery } from './useLiveQuery';

const NONE: Purchase[] = [];

export function usePurchases() {
  const { shop } = useAppContext();
  const purchases = useLiveQuery(listPurchases);

  return {
    purchases: purchases ?? NONE,
    createPurchase: (input: PurchaseInput) => shop.write((db) => createPurchase(db, input)),
  };
}
