import type { TranslationKey, TranslationParams } from '../constants/i18n.ts';

/** A problem the cashier can solve. `key` is the text to show, in the language of the shop. */
export class ShopError extends Error {
  readonly key: TranslationKey;
  readonly params: TranslationParams;

  constructor(key: TranslationKey, params: TranslationParams = {}) {
    super(key);
    this.name = 'ShopError';
    this.key = key;
    this.params = params;
  }
}
