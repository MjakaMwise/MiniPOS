import { useAppContext } from '@/context/AppContext';
import { salesTotals } from '@/database/sales';
import { useLiveQuery } from './useLiveQuery';

const readTotals = (db: Parameters<typeof salesTotals>[0]) => salesTotals(db);

/** What was sold today and this week, in cents. To store a sale, see useCart. */
export function useSales() {
  const totals = useLiveQuery(readTotals);
  return totals ?? { todayCents: 0, weekCents: 0, lastSaleAt: null };
}
