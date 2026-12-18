export {
  DEFAULT_LOCALE,
  detectLocaleFromHeader,
  isSupportedLocale,
  LOCALE_COOKIE_NAME,
  LOCALE_METADATA,
  LOCALE_STORAGE_KEY,
  normalizeLocale,
  SUPPORTED_LOCALES,
  type Locale,
  type LocaleInfo,
} from "./config";

import type { Locale } from "./config";
import { arMessages } from "./dictionaries/ar";
import { enMessages, type Messages } from "./dictionaries/en";
import { esMessages } from "./dictionaries/es";
import { faMessages } from "./dictionaries/fa";
import { frMessages } from "./dictionaries/fr";
import { hiMessages } from "./dictionaries/hi";
import { ptMessages } from "./dictionaries/pt";
import { zhMessages } from "./dictionaries/zh";

const DICTIONARIES: Record<Locale, Messages> = {
  en: enMessages,
  fr: frMessages,
  es: esMessages,
  pt: ptMessages,
  ar: arMessages,
  hi: hiMessages,
  zh: zhMessages,
  fa: faMessages,
};

export type { Messages };
export { getDetailsMessages, type DetailsMessages } from "./details";
export { getEngagementMessages, type EngagementMessages } from "./engagement";
export {
  getCatalog,
  getSortedSports,
  translateCategoryName,
  translateFrequency,
  translateGoal,
  translateIntensity,
  translateLanguageName,
  translateLevel,
  translateLookingFor,
  translateMatchReason,
  translateSportName,
  translateTimePeriod,
  type CatalogDictionary,
} from "./catalog";

export function getMessages(locale: Locale): Messages {
  return DICTIONARIES[locale] ?? enMessages;
}

export function formatMessage(
  template: string,
  values?: Record<string, string | number>,
): string {
  if (!values) return template;
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    key in values ? String(values[key]) : match,
  );
}
