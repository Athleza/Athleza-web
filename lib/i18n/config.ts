export const SUPPORTED_LOCALES = ["en", "fr", "es", "pt", "ar", "hi", "zh", "fa"] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE_NAME = "spornest_locale";
export const LOCALE_STORAGE_KEY = "spornest_locale";

export type LocaleInfo = {
  code: Locale;
  nativeName: string;
  englishName: string;
  shortLabel: string;
  dir: "ltr" | "rtl";
};

export const LOCALE_METADATA: Record<Locale, LocaleInfo> = {
  en: { code: "en", nativeName: "English", englishName: "English", shortLabel: "EN", dir: "ltr" },
  fr: { code: "fr", nativeName: "Français", englishName: "French", shortLabel: "FR", dir: "ltr" },
  es: { code: "es", nativeName: "Español", englishName: "Spanish", shortLabel: "ES", dir: "ltr" },
  pt: { code: "pt", nativeName: "Português", englishName: "Portuguese", shortLabel: "PT", dir: "ltr" },
  ar: { code: "ar", nativeName: "العربية", englishName: "Arabic", shortLabel: "AR", dir: "rtl" },
  hi: { code: "hi", nativeName: "हिन्दी", englishName: "Hindi", shortLabel: "HI", dir: "ltr" },
  zh: { code: "zh", nativeName: "中文", englishName: "Chinese", shortLabel: "ZH", dir: "ltr" },
  fa: { code: "fa", nativeName: "فارسی", englishName: "Persian", shortLabel: "FA", dir: "rtl" },
};

export function isSupportedLocale(value: unknown): value is Locale {
  return typeof value === "string" && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

export function normalizeLocale(value: string | null | undefined): Locale {
  if (!value) return DEFAULT_LOCALE;
  const cleaned = value.trim().toLowerCase();
  if (isSupportedLocale(cleaned)) return cleaned;
  const base = cleaned.split(/[-_]/)[0];
  return isSupportedLocale(base) ? base : DEFAULT_LOCALE;
}

export function detectLocaleFromHeader(acceptLanguage: string | null | undefined): Locale {
  if (!acceptLanguage) return DEFAULT_LOCALE;
  const candidates = acceptLanguage
    .split(",")
    .map((entry) => {
      const [langPart, ...params] = entry.trim().split(";");
      const qParam = params.find((p) => p.trim().startsWith("q="));
      const q = qParam ? Number(qParam.trim().slice(2)) : 1;
      return { lang: langPart.trim(), q: Number.isFinite(q) ? q : 0 };
    })
    .sort((a, b) => b.q - a.q);

  for (const candidate of candidates) {
    const base = candidate.lang.toLowerCase().split(/[-_]/)[0];
    if (isSupportedLocale(base)) {
      return base;
    }
  }

  return DEFAULT_LOCALE;
}
