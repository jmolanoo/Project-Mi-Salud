import type { Language } from '../types/common';
import { en } from './en';
import { es, type TranslationKey } from './es';
import { pt } from './pt';

export const dictionaries: Record<Language, Record<TranslationKey, string>> = {
  es,
  en,
  pt,
};

export type { TranslationKey };
