export type SqlValue = string | number | null;

/** The part of expo-sqlite the shop uses. The tests run the same SQL on Node's own SQLite. */
export interface SqlDatabase {
  execAsync(source: string): Promise<void>;
  runAsync(source: string, params: SqlValue[]): Promise<{ lastInsertRowId: number; changes: number }>;
  getFirstAsync<T>(source: string, params: SqlValue[]): Promise<T | null>;
  getAllAsync<T>(source: string, params: SqlValue[]): Promise<T[]>;
}

export interface ShopDatabase {
  read<T>(work: (db: SqlDatabase) => Promise<T>): Promise<T>;
  write<T>(work: (db: SqlDatabase) => Promise<T>): Promise<T>;
  subscribe(listener: () => void): () => void;
}

/** Everything in `work` is stored, or nothing of it. */
export async function inTransaction<T>(db: SqlDatabase, work: () => Promise<T>): Promise<T> {
  await db.execAsync('BEGIN IMMEDIATE');
  try {
    const result = await work();
    await db.execAsync('COMMIT');
    return result;
  } catch (error) {
    // SQLite may have rolled back by itself already, for example when the phone is full
    await db.execAsync('ROLLBACK').catch(() => undefined);
    throw error;
  }
}

/**
 * All screens read and write through here, one after the other, so nothing can
 * slip into a half finished sale. After each write every open screen reads again.
 * Inside `work` use the `db` you are given: calling read or write there waits forever.
 */
export function createShopDatabase(db: SqlDatabase): ShopDatabase {
  let queue: Promise<unknown> = Promise.resolve();
  const listeners = new Set<() => void>();

  function enqueue<T>(task: () => Promise<T>): Promise<T> {
    const result = queue.then(task);
    queue = result.catch(() => undefined);
    return result;
  }

  return {
    read: (work) => enqueue(() => work(db)),
    async write(work) {
      const result = await enqueue(() => inTransaction(db, () => work(db)));
      listeners.forEach((listener) => listener());
      return result;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
