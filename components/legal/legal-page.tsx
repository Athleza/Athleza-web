"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { useI18n } from "@/components/providers/i18n-provider";
import {
  APP_NAME,
  HOSTING_PROVIDER_ADDRESS,
  HOSTING_PROVIDER_CONTACT,
  HOSTING_PROVIDER_NAME,
} from "@/lib/site-config";

export type LegalTitleKey = "terms" | "privacy" | "safety" | "mentions" | "contact";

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

export function LocalizedLegalDocument({
  pageKey,
  legalOwnerName = "",
  supportContact = "",
  privacyContact = "",
}: {
  pageKey: LegalTitleKey;
  legalOwnerName?: string;
  supportContact?: string;
  privacyContact?: string;
}) {
  const { details, format } = useI18n();
  const b = details.legalBody;
  const vars = {
    appName: APP_NAME,
    legalOwnerName,
    supportContact,
    privacyContact,
    hostingProviderName: HOSTING_PROVIDER_NAME,
    hostingProviderAddress: HOSTING_PROVIDER_ADDRESS,
    hostingProviderContact: HOSTING_PROVIDER_CONTACT,
  };

  const sections: Array<{ title: string; paragraphs: string[] }> =
    pageKey === "terms"
      ? [
          { title: b.termsS1Title, paragraphs: [format(b.termsS1Body, vars)] },
          { title: b.termsS2Title, paragraphs: [format(b.termsS2Body, vars)] },
          { title: b.termsS3Title, paragraphs: [format(b.termsS3Body, vars)] },
          { title: b.termsS4Title, paragraphs: [format(b.termsS4Body, vars)] },
          { title: b.termsS5Title, paragraphs: [format(b.termsS5Body, vars)] },
        ]
      : pageKey === "privacy"
        ? [
            { title: b.privacyS1Title, paragraphs: [format(b.privacyS1Body, vars)] },
            { title: b.privacyS2Title, paragraphs: [format(b.privacyS2Body, vars)] },
            { title: b.privacyS3Title, paragraphs: [format(b.privacyS3Body, vars)] },
            { title: b.privacyS4Title, paragraphs: [format(b.privacyS4Body, vars)] },
            { title: b.privacyS5Title, paragraphs: [format(b.privacyS5Body, vars)] },
            { title: b.privacyS6Title, paragraphs: [format(b.privacyS6Body, vars)] },
          ]
        : pageKey === "safety"
          ? [
              { title: b.safetyS1Title, paragraphs: [format(b.safetyS1Body, vars)] },
              { title: b.safetyS2Title, paragraphs: [format(b.safetyS2Body, vars)] },
              { title: b.safetyS3Title, paragraphs: [format(b.safetyS3Body, vars)] },
              { title: b.safetyS4Title, paragraphs: [format(b.safetyS4Body, vars)] },
            ]
          : pageKey === "mentions"
            ? [
                {
                  title: b.mentionsS1Title,
                  paragraphs: [format(b.mentionsS1Body1, vars), format(b.mentionsS1Body2, vars)],
                },
                { title: b.mentionsS2Title, paragraphs: [format(b.mentionsS2Body, vars)] },
                {
                  title: b.mentionsS3Title,
                  paragraphs: [format(b.mentionsS3Body1, vars), format(b.mentionsS3Body2, vars)],
                },
              ]
            : [
                { title: b.contactS1Title, paragraphs: [format(b.contactS1Body, vars)] },
                { title: b.contactS2Title, paragraphs: [format(b.contactS2Body, vars)] },
                { title: b.contactS3Title, paragraphs: [format(b.contactS3Body, vars)] },
              ];

  return (
    <LegalPage pageKey={pageKey} title="" description="">
      {sections.map((section) => (
        <section key={section.title}>
          <h2>{section.title}</h2>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </section>
      ))}
    </LegalPage>
  );
}
