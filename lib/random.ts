import { getRandomValues } from 'expo-crypto';

/** Unguessable bytes, for the salt of a PIN and for recovery codes. */
export const randomBytes = (count: number): Uint8Array => getRandomValues(new Uint8Array(count));
