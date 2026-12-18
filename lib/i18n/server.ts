import { cookies, headers } from "next/headers";

import {
  DEFAULT_LOCALE,
  detectLocaleFromHeader,
  isSupportedLocale,
  LOCALE_COOKIE_NAME,
  type Locale,
} from "./config";

export async function getServerLocale(): Promise<Locale> {
  try {
    const cookieStore = await cookies();
    const fromCookie = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
    if (isSupportedLocale(fromCookie)) {
      return fromCookie;
    }

    const headerStore = await headers();
    const acceptLanguage = headerStore.get("accept-language");
    return detectLocaleFromHeader(acceptLanguage);
  } catch {
    return DEFAULT_LOCALE;
  }
}
