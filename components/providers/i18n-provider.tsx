"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";

import {
  DEFAULT_LOCALE,
  formatMessage,
  getCatalog,
  getDetailsMessages,
  getEngagementMessages,
  getMessages,
  isSupportedLocale,
  LOCALE_COOKIE_NAME,
  LOCALE_METADATA,
  LOCALE_STORAGE_KEY,
  type CatalogDictionary,
  type DetailsMessages,
  type EngagementMessages,
  type Locale,
  type Messages,
} from "@/lib/i18n";

type I18nContextValue = {
  locale: Locale;
  dir: "ltr" | "rtl";
  messages: Messages;
  details: DetailsMessages;
  catalog: CatalogDictionary;
  engagement: EngagementMessages;
  setLocale: (nextLocale: Locale) => void;
  format: (template: string, values?: Record<string, string | number>) => string;
};

const defaultContextValue: I18nContextValue = {
  locale: DEFAULT_LOCALE,
  dir: LOCALE_METADATA[DEFAULT_LOCALE].dir,
  messages: getMessages(DEFAULT_LOCALE),
  details: getDetailsMessages(DEFAULT_LOCALE),
  catalog: getCatalog(DEFAULT_LOCALE),
  engagement: getEngagementMessages(DEFAULT_LOCALE),
  setLocale: () => {},
  format: formatMessage,
};

const I18nContext = createContext<I18nContextValue>(defaultContextValue);

export function I18nProvider({
  initialLocale = DEFAULT_LOCALE,
  children,
}: {
  initialLocale?: Locale;
  children: ReactNode;
}) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useEffect(() => {
    const dir = LOCALE_METADATA[locale].dir;
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
  }, [locale]);

  const setLocale = useCallback(
    (nextLocale: Locale) => {
      if (!isSupportedLocale(nextLocale) || nextLocale === locale) return;
      setLocaleState(nextLocale);
      document.documentElement.lang = nextLocale;
      document.documentElement.dir = LOCALE_METADATA[nextLocale].dir;
      try {
        document.cookie = `${LOCALE_COOKIE_NAME}=${nextLocale}; path=/; max-age=31536000; SameSite=Lax`;
        window.localStorage.setItem(LOCALE_STORAGE_KEY, nextLocale);
      } catch {
        // Ignore storage access errors.
      }
      router.refresh();
    },
    [locale, router],
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      dir: LOCALE_METADATA[locale].dir,
      messages: getMessages(locale),
      details: getDetailsMessages(locale),
      catalog: getCatalog(locale),
      engagement: getEngagementMessages(locale),
      setLocale,
      format: formatMessage,
    }),
    [locale, setLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
