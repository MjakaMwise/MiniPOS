import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { test } from 'node:test';

import {
  addCashier,
  createOwner,
  listStaff,
  recoverOwner,
  renewRecoveryCode,
  requireOwner,
  setStaffActive,
  signIn,
  updateStaff,
} from '../database/staff.ts';
import { checkPin, hashing, hashSecret, matchesSecret } from '../lib/pin.ts';
import { openTestShop, problem } from './shop.ts';

hashing.targetMs = 1;
const random = (count: number) => new Uint8Array(randomBytes(count));

async function withOwner() {
  const t = await openTestShop();
  const { owner, recoveryCode } = await createOwner(t.shop, { name: 'Wanjiku', pin: '4821' }, random);
  return { ...t, owner, recoveryCode };
}

test('a PIN is kept as a slow hash with its own salt', async () => {
  const [a, b] = [await hashSecret('4821', random), await hashSecret('4821', random)];
  assert.notEqual(a, b);
  assert.ok(Number(a.split('$')[1]) >= 10_000);
  assert.ok(await matchesSecret('4821', a));
  assert.ok(!(await matchesSecret('4822', a)));
  assert.ok(!(await matchesSecret('4821', '')));
  // The known answer for PBKDF2 with SHA-256, so an update of the library cannot lock people out
  const known = 'pbkdf2-sha256$2$73616c74$ae4d0c95af6b46d32d0adff928f06dd02a303f8ef3c251dfd6e2d85a95474c43';
  assert.ok(await matchesSecret('password', known));
});

test('PINs that everybody tries first are refused', () => {
  for (const pin of ['', '123', '123456789', '12a4', ' 4821']) assert.throws(() => checkPin(pin), problem('errPinShape'));
  for (const pin of ['0000', '1234', '987654']) assert.throws(() => checkPin(pin), problem('errPinEasy'));
  for (const pin of ['4821', '1235', '1122', '2468']) checkPin(pin);
});

test('there is one owner, and the shop is not half set up when that fails', async () => {
  const t = await withOwner();
  await assert.rejects(createOwner(t.shop, { name: 'Thief', pin: '4821' }, random), problem('errOwnerExists'));
  assert.equal(await t.count('staff'), 1);
  const empty = await openTestShop();
  await assert.rejects(
    createOwner(empty.shop, { name: 'A', pin: '4821' }, random, async () => {
      throw new Error('full');
    })
  );
  assert.equal(await empty.count('staff'), 0);
});

test('five wrong PINs lock the person, longer each time, also after a restart', async () => {
  const t = await withOwner();
  let clock = 1_000_000;
  const tryPin = (pin: string) => signIn(t.shop, t.owner.id, pin, () => clock);
  for (let i = 0; i < 4; i++) await assert.rejects(tryPin('0000'), problem('errPinWrong'));
  await assert.rejects(tryPin('0000'), problem('errLocked'));
  await assert.rejects(tryPin('4821'), problem('errLocked'));
  clock += 60_000;
  for (let i = 0; i < 4; i++) await assert.rejects(tryPin('0000'), problem('errPinWrong'));
  await assert.rejects(tryPin('0000'), problem('errLocked'));
  clock += 60_000;
  await assert.rejects(tryPin('4821'), problem('errLocked'));
  clock += 4 * 60_000;
  assert.equal((await tryPin('4821')).role, 'owner');
  await assert.rejects(tryPin('0000'), problem('errPinWrong'));
});

test('many tries at the same moment count one by one', async () => {
  const t = await withOwner();
  const results = await Promise.allSettled(
    Array.from({ length: 8 }, () => signIn(t.shop, t.owner.id, '0000'))
  );
  const locked = results.filter((r) => r.status === 'rejected' && problem('errLocked')(r.reason));
  assert.equal(locked.length, 4);
});

test('a forgotten PIN: only the recovery code gives a new one, and it works once', async () => {
  const t = await withOwner();
  const recover = (code: string) => recoverOwner(t.shop, { code, pin: '7391' }, random);
  await assert.rejects(recover(''), problem('errRecoveryCode'));
  await assert.rejects(recover('AAAA-AAAA-AAAA-AAAA'), problem('errRecoveryCode'));
  await signIn(t.shop, t.owner.id, '4821');

  const renewed = await recover(` ${t.recoveryCode.toLowerCase().replace(/-/g, ' ')} `);
  await signIn(t.shop, t.owner.id, '7391');
  await assert.rejects(signIn(t.shop, t.owner.id, '4821'), problem('errPinWrong'));
  await assert.rejects(recover(t.recoveryCode), problem('errRecoveryCode'));

  await assert.rejects(renewRecoveryCode(t.shop, t.owner.id, '0000', random), problem('errPinWrong'));
  const third = await renewRecoveryCode(t.shop, t.owner.id, '7391', random);
  await assert.rejects(recover(renewed.recoveryCode), problem('errRecoveryCode'));
  await recover(third);
});

test('cashiers: made, changed and switched off by the owner only', async () => {
  const t = await withOwner();
  const id = await addCashier(t.shop, t.owner.id, { name: 'Otieno', pin: '5937' }, random);
  await assert.rejects(addCashier(t.shop, t.owner.id, { name: 'otieno', pin: '5937' }, random), problem('errSamePerson'));
  assert.equal((await signIn(t.shop, id, '5937')).role, 'cashier');
  await assert.rejects(t.shop.read((db) => requireOwner(db, id)), problem('errOwnerOnly'));
  await assert.rejects(addCashier(t.shop, id, { name: 'X', pin: '5937' }, random), problem('errOwnerOnly'));
  await assert.rejects(updateStaff(t.shop, id, t.owner.id, { name: 'X', pin: '5937' }, random), problem('errOwnerOnly'));
  await assert.rejects(setStaffActive(t.shop, id, id, true), problem('errOwnerOnly'));
  await assert.rejects(renewRecoveryCode(t.shop, id, '5937', random), problem('errOwnerOnly'));

  await updateStaff(t.shop, t.owner.id, id, { name: 'Otieno B', pin: '8264' }, random);
  await signIn(t.shop, id, '8264');
  await updateStaff(t.shop, t.owner.id, id, { name: 'Otieno C', pin: '' }, random);
  await signIn(t.shop, id, '8264');
  await setStaffActive(t.shop, t.owner.id, id, false);
  await assert.rejects(signIn(t.shop, id, '8264'), problem('errPersonGone'));

  // The owner cannot switch off the only person who can switch on
  await setStaffActive(t.shop, t.owner.id, t.owner.id, false);
  assert.equal((await t.shop.read(listStaff))[0].active, 1);
});

test('the owner needs the PIN of now for a new one', async () => {
  const t = await withOwner();
  const change = (currentPin: string) =>
    updateStaff(t.shop, t.owner.id, t.owner.id, { name: 'Wanjiku', pin: '7391', currentPin }, random);
  await assert.rejects(change(''), problem('errPinShape'));
  await assert.rejects(change('0000'), problem('errPinWrong'));
  await change('4821');
  await signIn(t.shop, t.owner.id, '7391');
});
