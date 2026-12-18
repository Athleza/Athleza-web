import type { Locale } from "../config";
import { arDetails } from "./ar";
import { enDetails, type DetailsMessages } from "./en";
import { esDetails } from "./es";
import { faDetails } from "./fa";
import { frDetails } from "./fr";
import { hiDetails } from "./hi";
import { ptDetails } from "./pt";
import { zhDetails } from "./zh";

const DETAILS_DICTIONARIES: Record<Locale, DetailsMessages> = {
  en: enDetails,
  fr: frDetails,
  es: esDetails,
  pt: ptDetails,
  ar: arDetails,
  hi: hiDetails,
  zh: zhDetails,
  fa: faDetails,
};

export type { DetailsMessages };

export function getDetailsMessages(locale: Locale): DetailsMessages {
  return DETAILS_DICTIONARIES[locale] ?? enDetails;
}
