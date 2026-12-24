import {
  getTranslation,
  type Language,
  type TranslationKey,
  type TranslationParams,
} from '@/constants/i18n';
import { useAppContext } from '@/context/AppContext';
import { ShopError } from '@/lib/errors';

export type Translate = (key: TranslationKey, params?: TranslationParams) => string;

export function useTranslation(): { t: Translate; language: Language } {
  const { language } = useAppContext().settings;
  return { t: (key, params) => getTranslation(key, language, params), language };
}

/** The text for a problem: what the shop reported, or that nothing was saved. */
export function errorText(error: unknown, t: Translate): string {
  if (error instanceof ShopError) return t(error.key, error.params);
  console.error(error);
  return t('errUnknown');
}
