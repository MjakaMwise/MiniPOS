import { ShopError } from '../lib/errors.ts';
import {
  checkPin,
  hashSecret,
  matchesSecret,
  newRecoveryCode,
  plainCode,
  type RandomBytes,
} from '../lib/pin.ts';
import type { ShopDatabase, SqlDatabase } from './client.ts';

export type Role = 'owner' | 'cashier';

export interface Staff {
  id: number;
  name: string;
  role: Role;
  active: 0 | 1;
}

/** After this many wrong PINs in a row the person has to wait, each time longer. */
export const TRIES = 5;
const WAIT_MINUTES = [1, 5, 15, 60];

const COLUMNS = 'id, name, role, active';

/** The owner first, then the cashiers by name. */
export function listStaff(db: SqlDatabase): Promise<Staff[]> {
  return db.getAllAsync<Staff>(
    `SELECT ${COLUMNS} FROM staff ORDER BY role = 'owner' DESC, active DESC, name COLLATE NOCASE`,
    []
  );
}

export async function hasOwner(db: SqlDatabase): Promise<boolean> {
  return (await db.getFirstAsync(`SELECT id FROM staff WHERE role = 'owner'`, [])) !== null;
}

/** For everything a cashier may not do. The role comes from the records, not from the screen. */
export async function requireOwner(db: SqlDatabase, staffId: number): Promise<void> {
  const person = await db.getFirstAsync<Staff>(`SELECT ${COLUMNS} FROM staff WHERE id = ?`, [staffId]);
  if (person?.role !== 'owner') throw new ShopError('errOwnerOnly');
}

async function checkName(db: SqlDatabase, typed: string, id = 0): Promise<string> {
  const name = typed.trim();
  if (!name) throw new ShopError('errPersonName');
  const same = await db.getFirstAsync('SELECT id FROM staff WHERE name = ? COLLATE NOCASE AND id <> ?', [
    name,
    id,
  ]);
  if (same) throw new ShopError('errSamePerson', { name });
  return name;
}

/**
 * The first start: makes the owner and gives the recovery code, which is shown once.
 * `alsoStore` is stored together with the owner, or not at all.
 */
export async function createOwner(
  shop: ShopDatabase,
  { name, pin }: { name: string; pin: string },
  random: RandomBytes,
  alsoStore: (db: SqlDatabase) => Promise<void> = async () => undefined
): Promise<{ owner: Staff; recoveryCode: string }> {
  checkPin(pin);
  const recoveryCode = newRecoveryCode(random);
  const pinHash = await hashSecret(pin, random);
  const recoveryHash = await hashSecret(plainCode(recoveryCode), random);
  const owner = await shop.write(async (db) => {
    if (await hasOwner(db)) throw new ShopError('errOwnerExists');
    const ownerName = await checkName(db, name);
    const { lastInsertRowId: id } = await db.runAsync(
      `INSERT INTO staff (name, role, pin_hash, recovery_hash, created_at) VALUES (?, 'owner', ?, ?, ?)`,
      [ownerName, pinHash, recoveryHash, Date.now()]
    );
    await alsoStore(db);
    return { id, name: ownerName, role: 'owner', active: 1 } satisfies Staff;
  });
  return { owner, recoveryCode };
}

/**
 * Checks a PIN. The try is counted before the check, so closing the app half way does not
 * give a free one, and the count is only cleared by the right PIN.
 */
export async function signIn(
  shop: ShopDatabase,
  staffId: number,
  pin: string,
  now: () => number = Date.now
): Promise<Staff> {
  // An empty field is not a try
  if (!pin) throw new ShopError('errPinShape');
  const person = await shop.write(async (db) => {
    const row = await db.getFirstAsync<Staff & { pinHash: string; tries: number; lockedUntil: number }>(
      `SELECT ${COLUMNS}, pin_hash AS pinHash, failed_tries AS tries, locked_until AS lockedUntil
       FROM staff WHERE id = ? AND active = 1`,
      [staffId]
    );
    if (!row) throw new ShopError('errPersonGone');
    const wait = row.lockedUntil - now();
    // Longer than the longest wait: the clock of the phone was set back
    if (wait > 0 && wait <= Math.max(...WAIT_MINUTES) * 60_000) throw new ShopError('errLocked', { minutes: Math.ceil(wait / 60_000) });
    const tries = row.tries + 1;
    const round = Math.floor(tries / TRIES);
    const minutes = tries % TRIES === 0 ? WAIT_MINUTES[Math.min(round, WAIT_MINUTES.length) - 1] : 0;
    await db.runAsync('UPDATE staff SET failed_tries = ?, locked_until = ? WHERE id = ?', [
      tries,
      minutes ? now() + minutes * 60_000 : 0,
      staffId,
    ]);
    return { ...row, tries, minutes };
  });

  if (!(await matchesSecret(pin, person.pinHash))) {
    if (person.minutes) throw new ShopError('errLocked', { minutes: person.minutes });
    throw new ShopError('errPinWrong', { count: TRIES - (person.tries % TRIES) });
  }
  await shop.write((db) =>
    db.runAsync('UPDATE staff SET failed_tries = 0, locked_until = 0 WHERE id = ?', [staffId])
  );
  return { id: person.id, name: person.name, role: person.role, active: person.active };
}

/**
 * The owner forgot the PIN: the recovery code gives a new one, and the old code stops working.
 * The code has 78 bits, so guessing it is hopeless and it needs no lock.
 */
export async function recoverOwner(
  shop: ShopDatabase,
  { code, pin }: { code: string; pin: string },
  random: RandomBytes
): Promise<{ owner: Staff; recoveryCode: string }> {
  checkPin(pin);
  const owner = await shop.read((db) =>
    db.getFirstAsync<Staff & { recoveryHash: string }>(
      `SELECT ${COLUMNS}, recovery_hash AS recoveryHash FROM staff WHERE role = 'owner'`,
      []
    )
  );
  if (!owner || !(await matchesSecret(plainCode(code), owner.recoveryHash))) {
    throw new ShopError('errRecoveryCode');
  }
  const recoveryCode = await storeOwnerSecrets(shop, owner.id, pin, random);
  return { owner: { id: owner.id, name: owner.name, role: owner.role, active: owner.active }, recoveryCode };
}

async function storeOwnerSecrets(
  shop: ShopDatabase,
  ownerId: number,
  pin: string | null,
  random: RandomBytes
): Promise<string> {
  const recoveryCode = newRecoveryCode(random);
  const recoveryHash = await hashSecret(plainCode(recoveryCode), random);
  const pinHash = pin === null ? null : await hashSecret(pin, random);
  await shop.write((db) =>
    db.runAsync(
      `UPDATE staff SET recovery_hash = ?, pin_hash = COALESCE(?, pin_hash), failed_tries = 0, locked_until = 0
       WHERE id = ?`,
      [recoveryHash, pinHash, ownerId]
    )
  );
  return recoveryCode;
}

/** A new recovery code. It asks for the PIN again, because the phone may be in other hands. */
export async function renewRecoveryCode(
  shop: ShopDatabase,
  ownerId: number,
  currentPin: string,
  random: RandomBytes
): Promise<string> {
  await signIn(shop, ownerId, currentPin);
  await shop.read((db) => requireOwner(db, ownerId));
  return storeOwnerSecrets(shop, ownerId, null, random);
}

export interface StaffInput {
  name: string;
  /** Empty keeps the PIN there is */
  pin: string;
}

export async function addCashier(
  shop: ShopDatabase,
  ownerId: number,
  { name, pin }: StaffInput,
  random: RandomBytes
): Promise<number> {
  checkPin(pin);
  const pinHash = await hashSecret(pin, random);
  return shop.write(async (db) => {
    await requireOwner(db, ownerId);
    const { lastInsertRowId } = await db.runAsync(
      `INSERT INTO staff (name, role, pin_hash, created_at) VALUES (?, 'cashier', ?, ?)`,
      [await checkName(db, name), pinHash, Date.now()]
    );
    return lastInsertRowId;
  });
}

/** Changes a name or PIN. For the owner's own PIN the PIN of now is needed too. */
export async function updateStaff(
  shop: ShopDatabase,
  ownerId: number,
  id: number,
  { name, pin, currentPin = '' }: StaffInput & { currentPin?: string },
  random: RandomBytes
): Promise<void> {
  let pinHash: string | null = null;
  if (pin) {
    checkPin(pin);
    if (id === ownerId) await signIn(shop, ownerId, currentPin);
    pinHash = await hashSecret(pin, random);
  }
  await shop.write(async (db) => {
    await requireOwner(db, ownerId);
    // A new PIN also ends the waiting after wrong ones
    await db.runAsync(
      `UPDATE staff SET name = ?, pin_hash = COALESCE(?, pin_hash),
         failed_tries = CASE WHEN ? IS NULL THEN failed_tries ELSE 0 END,
         locked_until = CASE WHEN ? IS NULL THEN locked_until ELSE 0 END
       WHERE id = ?`,
      [await checkName(db, name, id), pinHash, pinHash, pinHash, id]
    );
  });
}

/** People are never deleted: their name stands on old sales. */
export async function setStaffActive(
  shop: ShopDatabase,
  ownerId: number,
  id: number,
  active: boolean
): Promise<void> {
  await shop.write(async (db) => {
    await requireOwner(db, ownerId);
    await db.runAsync(`UPDATE staff SET active = ? WHERE id = ? AND role = 'cashier'`, [active ? 1 : 0, id]);
  });
}
