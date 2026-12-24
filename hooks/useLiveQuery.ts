import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { useAppContext } from '@/context/AppContext';
import type { SqlDatabase } from '@/database/client';

/**
 * Reads from the shop's records, and reads again after every change of them and when the
 * app comes back to the front (it may be another day). `query` must be a fixed function,
 * or one from useCallback.
 */
export function useLiveQuery<T>(query: (db: SqlDatabase) => Promise<T>): T | undefined {
  const { shop } = useAppContext();
  const [data, setData] = useState<T>();

  useEffect(() => {
    let open = true;
    const load = () => {
      shop.read(query).then(
        (result) => {
          if (open) setData(result);
        },
        (error) => {
          // Shown by the ErrorBoundary in app/_layout.tsx
          if (open) {
            setData(() => {
              throw error;
            });
          }
        }
      );
    };
    load();
    const stopListening = shop.subscribe(load);
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') load();
    });
    return () => {
      open = false;
      stopListening();
      appState.remove();
    };
  }, [shop, query]);

  return data;
}
