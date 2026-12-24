import type { Language } from '../constants/i18n.ts';
import type { TaxMode } from '../lib/money.ts';
import type { SqlDatabase } from './client.ts';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface Settings {
  /** Empty until the shop is set up */
  shopName: string;
  shopAddress: string;
  shopPhone: string;
  language: Language;
  themeMode: ThemeMode;
  taxMode: TaxMode;
  /** Hundredths of a per cent: 1600 is 16% */
  taxRate: number;
}

export const defaultSettings: Settings = {
  shopName: '',
  shopAddress: '',
  shopPhone: '',
  language: 'en',
  themeMode: 'light',
  taxMode: 'none',
  taxRate: 0,
};

/** One row for each setting that was changed. A new setting needs no change of the tables. */
export async function loadSettings(db: SqlDatabase): Promise<Settings> {
  const rows = await db.getAllAsync<{ key: string; value: string }>(
    'SELECT key, value FROM settings',
    []
  );
  const stored = Object.fromEntries(
    rows.filter((row) => row.key in defaultSettings).map((row) => [row.key, JSON.parse(row.value)])
  );
  return { ...defaultSettings, ...stored };
}

export async function saveSettings(db: SqlDatabase, changes: Partial<Settings>): Promise<void> {
  for (const [key, value] of Object.entries(changes)) {
    await db.runAsync(
      'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value',
      [key, JSON.stringify(value)]
    );
  }
}
