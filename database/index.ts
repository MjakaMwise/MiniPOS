import { openDatabaseAsync } from 'expo-sqlite';
import { Platform } from 'react-native';

import { ShopError } from '@/lib/errors';
import { createShopDatabase, type ShopDatabase, type SqlDatabase } from './client';
import { migrate } from './schema';

const DATABASE_NAME = 'minimartpos.db';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Opens the shop's records on this device and brings the tables up to date. */
export async function openShopDatabase(): Promise<ShopDatabase> {
  if (Platform.OS !== 'web') return open();

  // Browsers only give a page its own files on https or localhost
  if (!window.isSecureContext) throw new ShopError('errInsecurePage');
  // Ask the browser not to clear the records when the disk gets full
  navigator.storage?.persist?.().catch(() => undefined);

  // After a reload the old page can hold the file for a moment longer
  for (let attempt = 1; ; attempt++) {
    try {
      return await open();
    } catch (error) {
      const inUse = /access handle|NoModificationAllowed/i.test(String(error));
      if (!inUse) throw error;
      if (attempt === 6) throw new ShopError('errOtherTab');
      await wait(300);
    }
  }
}

async function open(): Promise<ShopDatabase> {
  const db = await openDatabaseAsync(DATABASE_NAME);
  await migrate(db);
  return createShopDatabase(db);
}

/** An empty database in memory, to try a backup file without touching the shop. */
export async function withTrialDatabase<T>(work: (db: SqlDatabase) => Promise<T>): Promise<T> {
  const db = await openDatabaseAsync(':memory:', { useNewConnection: true });
  try {
    return await work(db);
  } finally {
    await db.closeAsync().catch(() => undefined);
  }
}
