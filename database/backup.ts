import { ShopError } from '../lib/errors.ts';
import { MAX_MONEY_CENTS, MAX_QUANTITY } from '../lib/money.ts';
import type { ShopDatabase, SqlDatabase } from './client.ts';
import { migrate, migrations } from './schema.ts';
import { saveSettings } from './settings.ts';

// A backup is one JSON file with all records. The people and their PINs are not in it:
// on a new phone the owner chooses a new PIN, and a lost file does not give a PIN away.

const APP = 'minimartpos';
/** Parents before their children: in this order the rows can be stored */
const TABLES = [
  'products',
  'sales',
  'sale_items',
  'purchases',
  'purchase_items',
  'stock_corrections',
  'settings',
] as const;

type Table = (typeof TABLES)[number];
type Row = Record<string, string | number | null>;

export interface BackupFile {
  app: typeof APP;
  /** How many steps of `migrations` the tables had done */
  tablesVersion: number;
  createdAt: number;
  shopName: string;
  tables: Record<Table, Row[]>;
}

/** What is in a file or on the phone, to compare before something is replaced */
export interface RecordCounts {
  products: number;
  sales: number;
  purchases: number;
  lastSaleAt: number | null;
}

export interface CheckedBackup {
  createdAt: number;
  shopName: string;
  counts: RecordCounts;
  /** The rows, already in the tables of this version of the app */
  tables: Record<Table, Row[]>;
}

export async function countRecords(db: SqlDatabase): Promise<RecordCounts> {
  const row = await db.getFirstAsync<RecordCounts>(
    `SELECT (SELECT COUNT(*) FROM products) AS products, (SELECT COUNT(*) FROM sales) AS sales,
       (SELECT COUNT(*) FROM purchases) AS purchases, (SELECT MAX(created_at) FROM sales) AS lastSaleAt`,
    []
  );
  return row ?? { products: 0, sales: 0, purchases: 0, lastSaleAt: null };
}

async function readTables(db: SqlDatabase): Promise<Record<Table, Row[]>> {
  const tables = {} as Record<Table, Row[]>;
  for (const table of TABLES) tables[table] = await db.getAllAsync<Row>(`SELECT * FROM ${table}`, []);
  return tables;
}

/** The text of the backup file. */
export async function makeBackup(db: SqlDatabase, shopName: string, now = Date.now()): Promise<string> {
  const file: BackupFile = {
    app: APP,
    tablesVersion: migrations.length,
    createdAt: now,
    shopName,
    tables: await readTables(db),
  };
  return JSON.stringify(file);
}

/** "minimartpos-backup-2026-12-24-1530.json", with the time of this device */
export function backupFileName(now = new Date()): string {
  const two = (n: number) => String(n).padStart(2, '0');
  const day = [now.getFullYear(), two(now.getMonth() + 1), two(now.getDate())].join('-');
  return `minimartpos-backup-${day}-${two(now.getHours())}${two(now.getMinutes())}.json`;
}

/** Only columns the tables really have are filled, so nothing in a file can become SQL. */
async function insertRows(db: SqlDatabase, table: Table, rows: Row[]): Promise<void> {
  const columns = await db.getAllAsync<{ name: string }>(`SELECT name FROM pragma_table_info(?)`, [table]);
  const names = columns.map(({ name }) => name);
  await db.runAsync(
    `INSERT INTO ${table} (${names.join(', ')})
     SELECT ${names.map((name) => `json_extract(value, '$.${name}')`).join(', ')} FROM json_each(?)`,
    [JSON.stringify(rows)]
  );
}

/** The last moment a date can hold. A later one cannot be shown, and would break the page it is on. */
const MAX_TIME = 8.64e15;
const wrongTime = (table: string, column: string) =>
  `SELECT 1 FROM ${table} WHERE ${column} NOT BETWEEN 0 AND ${MAX_TIME}`;

// Each of these finds rows that the app can never have written. The tables check the rest.
const IMPOSSIBLE = [
  `SELECT 1 FROM pragma_foreign_key_check`,
  `SELECT 1 FROM products WHERE trim(name) = '' OR price_cents > ${MAX_MONEY_CENTS}
     OR cost_cents > ${MAX_MONEY_CENTS} OR stock_quantity > ${MAX_QUANTITY}`,
  `SELECT 1 FROM purchases WHERE trim(supplier_name) = '' OR total_cents > ${MAX_MONEY_CENTS}`,
  `SELECT 1 FROM sales WHERE subtotal_cents > ${MAX_MONEY_CENTS} OR subtotal_cents IS NOT
     (SELECT SUM(line_total_cents) FROM sale_items WHERE sale_id = sales.id)`,
  wrongTime('sales', 'created_at'),
  wrongTime('sales', 'cancelled_at'),
  wrongTime('purchases', 'created_at'),
  wrongTime('purchases', 'cancelled_at'),
  wrongTime('stock_corrections', 'created_at'),
];

/**
 * Reads a backup file and stores it in `trial`, an empty database in memory, where every rule of
 * the tables is checked and a file of an older version is brought up to date. The shop itself
 * is not touched. Throws a ShopError when the file cannot be used.
 */
export async function checkBackup(text: string, trial: SqlDatabase): Promise<CheckedBackup> {
  let file: Partial<BackupFile> | null;
  try {
    file = JSON.parse(text);
  } catch {
    throw new ShopError('errBackupBroken');
  }
  if (file?.app !== APP) throw new ShopError('errNotABackup');
  const { tables, tablesVersion, createdAt, shopName } = file;
  if (!Number.isInteger(tablesVersion) || tablesVersion! < 2) throw new ShopError('errBackupBroken');
  if (!Number.isInteger(createdAt) || createdAt! < 0 || createdAt! > MAX_TIME) {
    throw new ShopError('errBackupBroken');
  }
  if (tablesVersion! > migrations.length) throw new ShopError('errBackupNewer');

  try {
    await migrate(trial, migrations.slice(0, tablesVersion));
    for (const table of TABLES) {
      // A table that a later version added is not in older files
      const exists = await trial.getFirstAsync('SELECT 1 FROM pragma_table_info(?)', [table]);
      if (!exists) continue;
      const rows = tables?.[table];
      if (!Array.isArray(rows)) throw new Error(`no ${table}`);
      await insertRows(trial, table, rows);
    }
    await migrate(trial);
    for (const query of IMPOSSIBLE) {
      if (await trial.getFirstAsync(query, [])) throw new Error(query);
    }
    return {
      createdAt: createdAt!,
      shopName: String(shopName ?? ''),
      counts: await countRecords(trial),
      tables: await readTables(trial),
    };
  } catch (error) {
    if (!(error instanceof ShopError)) console.warn('The backup file was refused', error);
    throw new ShopError('errBackupBroken');
  }
}

async function emptyTables(db: SqlDatabase, tables: readonly Table[]): Promise<void> {
  for (const table of [...tables].reverse()) await db.runAsync(`DELETE FROM ${table}`, []);
  // Numbers go on from the records that are loaded, or start at 1
  for (const table of tables) await db.runAsync('DELETE FROM sqlite_sequence WHERE name = ?', [table]);
}

/** Replaces all records by those of a checked file, or changes nothing. People and PINs stay. */
export function loadBackup(shop: ShopDatabase, backup: CheckedBackup): Promise<void> {
  return shop.write(async (db) => {
    await emptyTables(db, TABLES);
    for (const table of TABLES) await insertRows(db, table, backup.tables[table]);
    await saveSettings(db, { lastBackupAt: backup.createdAt });
  });
}

/** Back to a shop without products and sales. The settings, people and PINs stay. */
export function eraseRecords(shop: ShopDatabase): Promise<void> {
  return shop.write((db) => emptyTables(db, TABLES.filter((table) => table !== 'settings')));
}
