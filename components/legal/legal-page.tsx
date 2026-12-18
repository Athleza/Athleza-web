"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { useI18n } from "@/components/providers/i18n-provider";
import { APP_NAME } from "@/lib/site-config";

type LegalTitleKey = "terms" | "privacy" | "safety" | "mentions" | "contact";

export function LegalPage({
  title,
  description,
  pageKey,
  children,
}: {
  title: string;
  description: string;
  pageKey?: LegalTitleKey;
  children: ReactNode;
}) {
  const { messages, format } = useI18n();
  const t = messages.legal;

  const localizedTitle = pageKey
    ? {
        terms: t.termsTitle,
        privacy: t.privacyTitle,
        safety: t.safetyTitle,
        mentions: t.mentionsTitle,
        contact: t.contactTitle,
      }[pageKey]
    : title;

  const localizedDescription = pageKey
    ? format(
        {
          terms: t.termsDesc,
          privacy: t.privacyDesc,
          safety: t.safetyDesc,
          mentions: t.mentionsDesc,
          contact: t.contactDesc,
        }[pageKey],
        { appName: APP_NAME },
      )
    : description;

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="text-sm font-medium text-slate-400 transition hover:text-white">
          {format(t.backToApp, { appName: APP_NAME })}
        </Link>
        <LanguageSwitcher compact />
      </div>
      <h1 className="mt-6 text-4xl font-bold">{localizedTitle}</h1>
      <p className="mt-3 text-lg text-muted-foreground">{localizedDescription}</p>
      <div className="prose prose-invert mt-10 max-w-none space-y-8 [&_h2]:text-2xl [&_h2]:font-semibold [&_p]:leading-7 [&_p]:text-slate-300">
        {children}
      </div>
      <nav aria-label={t.navAriaLabel} className="mt-12 flex flex-wrap gap-4 border-t border-white/10 pt-6 text-sm text-lime-300">
        <Link href="/terms">{t.terms}</Link>
        <Link href="/privacy">{t.privacy}</Link>
        <Link href="/safety">{t.safety}</Link>
        <Link href="/mentions-legales">{t.legalNotice}</Link>
        <Link href="/contact">{t.contact}</Link>
      </nav>
    </main>
  );
}
