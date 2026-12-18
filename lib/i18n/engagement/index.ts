import type { Locale } from "../config";
import { arEngagement } from "./ar";
import { enEngagement, type EngagementMessages } from "./en";
import { esEngagement } from "./es";
import { faEngagement } from "./fa";
import { frEngagement } from "./fr";
import { hiEngagement } from "./hi";
import { ptEngagement } from "./pt";
import { zhEngagement } from "./zh";

export type { EngagementMessages };

const ENGAGEMENT_DICTIONARIES: Record<Locale, EngagementMessages> = {
  en: enEngagement,
  fr: frEngagement,
  es: esEngagement,
  pt: ptEngagement,
  ar: arEngagement,
  hi: hiEngagement,
  zh: zhEngagement,
  fa: faEngagement,
};

export function getEngagementMessages(locale: Locale): EngagementMessages {
  return ENGAGEMENT_DICTIONARIES[locale] ?? enEngagement;
}
