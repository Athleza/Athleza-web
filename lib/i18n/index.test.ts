import { sports as allSports } from "@/data/sports";
import { describe, expect, it } from "vitest";
import {
  detectLocaleFromHeader,
  formatMessage,
  getCatalog,
  getDetailsMessages,
  getEngagementMessages,
  getMessages,
  LOCALE_METADATA,
  normalizeLocale,
  SUPPORTED_LOCALES,
} from "./index";

describe("i18n configuration and dictionaries", () => {
  it("supports all 8 world languages with matching message shapes", () => {
    expect(SUPPORTED_LOCALES).toEqual(["en", "fr", "es", "pt", "ar", "hi", "zh", "fa"]);
    const base = getMessages("en");
    const baseSections = Object.keys(base) as Array<keyof typeof base>;
    const baseDetails = getDetailsMessages("en");
    const baseDetailSections = Object.keys(baseDetails) as Array<keyof typeof baseDetails>;
    const baseCatalog = getCatalog("en");
    const baseCatalogSections = Object.keys(baseCatalog) as Array<keyof typeof baseCatalog>;
    const baseEngagement = getEngagementMessages("en");
    const baseEngagementSections = Object.keys(baseEngagement) as Array<keyof typeof baseEngagement>;

    for (const locale of SUPPORTED_LOCALES) {
      const dict = getMessages(locale);
      expect(Object.keys(dict)).toEqual(baseSections);
      for (const section of baseSections) {
        expect(Object.keys(dict[section])).toEqual(Object.keys(base[section]));
      }

      const details = getDetailsMessages(locale);
      expect(Object.keys(details)).toEqual(baseDetailSections);
      for (const section of baseDetailSections) {
        expect(Object.keys(details[section])).toEqual(Object.keys(baseDetails[section]));
      }

      const catalog = getCatalog(locale);
      expect(Object.keys(catalog)).toEqual(baseCatalogSections);
      for (const section of baseCatalogSections) {
        expect(Object.keys(catalog[section])).toEqual(Object.keys(baseCatalog[section]));
      }

      const engagement = getEngagementMessages(locale);
      expect(Object.keys(engagement)).toEqual(baseEngagementSections);
      for (const section of baseEngagementSections) {
        expect(Object.keys(engagement[section])).toEqual(Object.keys(baseEngagement[section]));
      }

      for (const sport of allSports) {
        expect(catalog.sports[sport.name as keyof typeof catalog.sports]).toBeTruthy();
        expect(catalog.categories[sport.category as keyof typeof catalog.categories]).toBeTruthy();
      }
    }
  });

  it("marks Arabic and Persian as RTL and others as LTR", () => {
    expect(LOCALE_METADATA.ar.dir).toBe("rtl");
    expect(LOCALE_METADATA.fa.dir).toBe("rtl");
    expect(LOCALE_METADATA.en.dir).toBe("ltr");
    expect(LOCALE_METADATA.fr.dir).toBe("ltr");
    expect(LOCALE_METADATA.zh.dir).toBe("ltr");
  });

  it("detects and normalizes locales cleanly", () => {
    expect(normalizeLocale("fr-FR")).toBe("fr");
    expect(normalizeLocale("FA_IR")).toBe("fa");
    expect(normalizeLocale("xx")).toBe("en");
    expect(detectLocaleFromHeader("es-ES,es;q=0.9,en;q=0.8")).toBe("es");
    expect(detectLocaleFromHeader("de-DE;q=0.8,zh-CN;q=0.9")).toBe("zh");
  });

  it("formats template placeholders", () => {
    expect(formatMessage("Welcome to {appName}", { appName: "Spornest" })).toBe("Welcome to Spornest");
  });
});
