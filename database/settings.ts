import { languages, type Language } from '../constants/i18n.ts';
import { FULL_RATE, type TaxMode } from '../lib/money.ts';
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
  /** Whether cashiers may give a discount. The owner always may. */
  cashierDiscount: boolean;
  /** When a backup file was last made on this device, 0 for never */
  lastBackupAt: number;
}

export const defaultSettings: Settings = {
  shopName: '',
  shopAddress: '',
  shopPhone: '',
  language: 'en',
  themeMode: 'light',
  taxMode: 'none',
  taxRate: 0,
  cashierDiscount: false,
  lastBackupAt: 0,
};

const isText = (value: unknown) => typeof value === 'string';
const oneOf = (values: readonly string[]) => (value: unknown) => values.includes(value as string);
const isWhole = (value: unknown) => Number.isInteger(value) && (value as number) >= 0;

const isValid: Record<keyof Settings, (value: unknown) => boolean> = {
  shopName: isText,
  shopAddress: isText,
  shopPhone: isText,
  language: oneOf(languages.map(({ code }) => code)),
  themeMode: oneOf(['light', 'dark', 'system']),
  taxMode: oneOf(['none', 'included', 'added']),
  taxRate: (value) => isWhole(value) && (value as number) <= FULL_RATE,
  cashierDiscount: (value) => typeof value === 'boolean',
  lastBackupAt: isWhole,
};

/** One row for each setting that was changed. A new setting needs no change of the tables. */
export async function loadSettings(db: SqlDatabase): Promise<Settings> {
  const rows = await db.getAllAsync<{ key: string; value: string }>(
    'SELECT key, value FROM settings',
    []
  );
  const settings: Record<string, unknown> = { ...defaultSettings };
  for (const { key, value } of rows) {
    // A value that makes no sense, for example from a changed backup file, is left out
    if (Object.hasOwn(isValid, key)) {
      const stored = parse(value);
      if (isValid[key as keyof Settings](stored)) settings[key] = stored;
    }
  }
  return settings as unknown as Settings;
}

function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

export async function saveSettings(db: SqlDatabase, changes: Partial<Settings>): Promise<void> {
  for (const [key, value] of Object.entries(changes)) {
    await db.runAsync(
      'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value',
      [key, JSON.stringify(value)]
    );
  }
}
