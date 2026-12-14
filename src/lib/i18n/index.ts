import type { Locale } from "@/lib/i18n/config";
import { enDictionary, type Dictionary } from "@/lib/i18n/dictionaries/en";
import { zhDictionary } from "@/lib/i18n/dictionaries/zh";

const DICTIONARIES: Record<Locale, Dictionary> = {
  en: enDictionary,
  zh: zhDictionary,
};

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale];
}

export type { Dictionary, Locale };
