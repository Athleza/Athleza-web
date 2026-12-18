import { sports as allSports } from "@/data/sports";
import type { Locale } from "../config";
import { arCatalog } from "./ar";
import { enCatalog, type CatalogDictionary } from "./en";
import { esCatalog } from "./es";
import { faCatalog } from "./fa";
import { frCatalog } from "./fr";
import { hiCatalog } from "./hi";
import { ptCatalog } from "./pt";
import { zhCatalog } from "./zh";

export type { CatalogDictionary };

const CATALOGS: Record<Locale, CatalogDictionary> = {
  en: enCatalog,
  fr: frCatalog,
  es: esCatalog,
  pt: ptCatalog,
  ar: arCatalog,
  hi: hiCatalog,
  zh: zhCatalog,
  fa: faCatalog,
};

export function getCatalog(locale: Locale): CatalogDictionary {
  return CATALOGS[locale] ?? enCatalog;
}

export function translateValue(
  map: Record<string, string>,
  value: string | null | undefined,
): string {
  if (!value) return "";
  return map[value] ?? value;
}

export function translateSportName(locale: Locale, sportName: string): string {
  return translateValue(getCatalog(locale).sports, sportName);
}

export function translateCategoryName(locale: Locale, category: string): string {
  return translateValue(getCatalog(locale).categories, category);
}

export function translateLanguageName(locale: Locale, language: string): string {
  return translateValue(getCatalog(locale).languages, language);
}

export function translateLookingFor(locale: Locale, option: string): string {
  return translateValue(getCatalog(locale).lookingFor, option);
}

export function translateLevel(locale: Locale, level: string): string {
  return translateValue(getCatalog(locale).levels, level);
}

export function translateGoal(locale: Locale, goal: string): string {
  return translateValue(getCatalog(locale).goals, goal);
}

export function translateIntensity(locale: Locale, intensity: string): string {
  return translateValue(getCatalog(locale).intensities, intensity);
}

export function translateFrequency(locale: Locale, frequency: string): string {
  return translateValue(getCatalog(locale).frequencies, frequency);
}

export function translateTimePeriod(locale: Locale, period: string): string {
  return translateValue(getCatalog(locale).timePeriods, period);
}

export function translateMatchReason(
  locale: Locale,
  reason: string,
  format: (template: string, values?: Record<string, string | number>) => string,
): string {
  const catalog = getCatalog(locale);

  if (reason.startsWith("You both enjoy ")) {
    const sport = reason.slice("You both enjoy ".length);
    return format(catalog.matchReasons.bothEnjoy, {
      sport: translateSportName(locale, sport),
    });
  }

  if (reason.startsWith("You both speak ")) {
    const language = reason.slice("You both speak ".length);
    return format(catalog.matchReasons.bothSpeak, {
      language: translateLanguageName(locale, language),
    });
  }

  if (reason.startsWith("You are both looking for ")) {
    const goal = reason.slice("You are both looking for ".length);
    return format(catalog.matchReasons.bothLookingFor, {
      goal: translateLookingFor(locale, goal),
    });
  }

  if (reason === "You may still be a good sports match") {
    return catalog.matchReasons.goodMatchFallback;
  }

  return reason;
}

export function getSortedSports(locale: Locale) {
  return allSports.slice().sort((a, b) =>
    translateSportName(locale, a.name).localeCompare(
      translateSportName(locale, b.name),
      locale,
    ),
  );
}
