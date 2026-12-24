import { pbkdf2Async } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';

import { ShopError } from './errors.ts';

// A PIN is never kept. Kept is a slow, salted hash: "pbkdf2-sha256$rounds$salt$hash".
// The rounds are measured when the PIN is made, so that a check takes about `hashing.targetMs` on that phone.

const KIND = 'pbkdf2-sha256';
const MIN_ROUNDS = 10_000;
const MAX_ROUNDS = 600_000;

/** The tests make it shorter */
export const hashing = { targetMs: 400 };

export type RandomBytes = (count: number) => Uint8Array;

const slowHash = (secret: string, salt: Uint8Array, rounds: number) =>
  pbkdf2Async(sha256, secret, salt, { c: rounds, dkLen: 32 });

async function measureRounds(): Promise<number> {
  const salt = new Uint8Array(16);
  for (let sample = 1000; ; sample *= 2) {
    const start = Date.now();
    await slowHash('measure', salt, sample);
    const ms = Date.now() - start;
    // The first short runs are slower than the rest, so only a longer one counts
    if (ms >= hashing.targetMs / 4 || sample >= MAX_ROUNDS) {
      const rounds = Math.round((sample * hashing.targetMs) / Math.max(1, ms));
      return Math.min(MAX_ROUNDS, Math.max(MIN_ROUNDS, rounds));
    }
  }
}

export async function hashSecret(secret: string, random: RandomBytes): Promise<string> {
  const salt = random(16);
  const count = await measureRounds();
  const hash = await slowHash(secret, salt, count);
  return [KIND, count, bytesToHex(salt), bytesToHex(hash)].join('$');
}

export async function matchesSecret(secret: string, stored: string): Promise<boolean> {
  const [kind, rounds, salt, hash] = stored.split('$');
  if (kind !== KIND || !hash) return false;
  const typed = await slowHash(secret, hexToBytes(salt), Number(rounds));
  const right = hexToBytes(hash);
  let difference = typed.length ^ right.length;
  typed.forEach((byte, i) => (difference |= byte ^ right[i]));
  return difference === 0;
}

/** 4 to 8 digits, and not one that everybody tries first, such as 1111 or 1234. */
export function checkPin(pin: string): void {
  if (!/^\d{4,8}$/.test(pin)) throw new ShopError('errPinShape');
  const steps = new Set([...pin].slice(1).map((digit, i) => Number(digit) - Number(pin[i])));
  const step = [...steps][0];
  if (steps.size === 1 && Math.abs(step) <= 1) throw new ShopError('errPinEasy');
}

// Without the letters and digits that look alike: I L O U 0 1
const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTVWXYZ23456789';

/** 16 letters and digits in groups of four, for the owner who forgets the PIN. */
export function newRecoveryCode(random: RandomBytes): string {
  let code = '';
  while (code.length < 16) {
    for (const byte of random(32)) {
      // 240 is a multiple of 30, so every letter is equally likely
      if (byte < 240 && code.length < 16) code += CODE_LETTERS[byte % 30];
    }
  }
  return code.match(/.{4}/g)!.join('-');
}

/** What was typed, without spaces, dashes and small letters. */
export const plainCode = (typed: string) => typed.toUpperCase().replace(/[^A-Z0-9]/g, '');
