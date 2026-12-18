"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MapPin, UsersRound } from "lucide-react";

import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { useI18n } from "@/components/providers/i18n-provider";
import { translateSportName } from "@/lib/i18n";
import type { PublicGroupPreview } from "@/lib/sessions/types";
import { APP_NAME } from "@/lib/site-config";

export default function Home() {
  const { locale, messages, engagement, format } = useI18n();
  const t = messages.landing;
  const ex = engagement.explore;
  const [publicGroups, setPublicGroups] = useState<PublicGroupPreview[]>([]);

  useEffect(() => {
    let ignore = false;
    async function loadPreview() {
      try {
        const res = await fetch("/api/explore?limit=3");
        const body = (await res.json().catch(() => null)) as {
          groups?: PublicGroupPreview[];
        } | null;
        if (!ignore && Array.isArray(body?.groups)) {
          setPublicGroups(body.groups.slice(0, 3));
        }
      } catch {
        // Silent fallback when preview is unavailable.
      }
    }
    void loadPreview();
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-6">
        <div className="text-2xl font-bold tracking-tight">
          {APP_NAME}
        </div>

        <nav className="hidden items-center gap-8 text-sm text-slate-300 md:flex">
          <a className="transition hover:text-white" href="#how-it-works">
            {t.howItWorksNav}
          </a>

          <a className="transition hover:text-white" href="#rooms">
            {t.communityNav}
          </a>

          <Link className="transition hover:text-white" href="/explore">
            {ex.navLink}
          </Link>

          <a className="transition hover:text-white" href="#safety">
            {t.safetyNav}
          </a>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <LanguageSwitcher compact />

          <Link
            href="/login"
            className="rounded-full px-3 py-2 text-sm font-medium text-slate-200 transition hover:bg-white/10 sm:px-4"
          >
            {t.logIn}
          </Link>

          <Link
            href="/register"
            className="rounded-full bg-lime-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-lime-300 sm:px-5"
          >
            {format(t.joinApp, { appName: APP_NAME })}
          </Link>
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl items-center gap-14 px-6 py-20 lg:grid-cols-2 lg:py-28">
        <div>
          <div className="mb-6 inline-flex rounded-full border border-lime-400/30 bg-lime-400/10 px-4 py-2 text-sm text-lime-300">
            {t.heroBadge}
          </div>

          <h1 className="max-w-3xl text-5xl font-bold leading-tight tracking-tight sm:text-6xl lg:text-7xl">
            {t.heroTitleStart}
            <span className="text-lime-400">{t.heroTitleHighlight}</span>
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-8 text-slate-300">
            {t.heroSubtitle}
          </p>

          <div className="mt-9 flex flex-col gap-4 sm:flex-row">
            <Link
              href="/register"
              className="rounded-full bg-lime-400 px-7 py-4 text-center font-semibold text-slate-950 transition hover:bg-lime-300"
            >
              {t.ctaPrimary}
            </Link>

            <Link
              href="/explore"
              className="rounded-full border border-white/20 px-7 py-4 text-center font-semibold transition hover:bg-white/10"
            >
              {ex.viewAllPublic}
            </Link>
          </div>

          <div className="mt-10 flex flex-wrap gap-6 text-sm text-slate-400">
            <span>{t.trustFree}</span>
            <span>{t.trustLocal}</span>
            <span>{t.trustSafe}</span>
          </div>
        </div>

        <div className="relative">
          <div className="absolute -inset-4 rounded-3xl bg-lime-400/20 blur-3xl" />

          <div className="relative rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur">
            <div className="mb-6 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm text-slate-400">{t.previewEyebrow}</p>
                <h2 className="mt-1 text-2xl font-semibold">
                  {t.previewTitle}
                </h2>
              </div>

              <div className="rounded-full bg-lime-400/15 px-3 py-1 text-sm text-lime-300">
                {t.previewBadge}
              </div>
            </div>

            <div className="rounded-2xl bg-slate-900 p-5">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-lime-400 text-2xl">
                  🏃
                </div>

                <div>
                  <h3 className="font-semibold">{t.previewCardTitle}</h3>
                  <p className="mt-1 text-sm text-slate-400">
                    {t.previewCardMeta}
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-white/5 p-3">
                  <p className="text-lg font-semibold">{t.previewMetric1Value}</p>
                  <p className="text-xs text-slate-400">{t.previewMetric1Label}</p>
                </div>

                <div className="rounded-xl bg-white/5 p-3">
                  <p className="text-lg font-semibold">{t.previewMetric2Value}</p>
                  <p className="text-xs text-slate-400">{t.previewMetric2Label}</p>
                </div>

                <div className="rounded-xl bg-white/5 p-3">
                  <p className="text-lg font-semibold">{t.previewMetric3Value}</p>
                  <p className="text-xs text-slate-400">{t.previewMetric3Label}</p>
                </div>
              </div>

              <Link
                href="/register"
                className="mt-6 block w-full rounded-xl bg-white py-3 text-center font-semibold text-slate-950 transition hover:bg-slate-200"
              >
                {t.previewCta}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section
        id="how-it-works"
        className="border-t border-white/10 bg-slate-900/50"
      >
        <div className="mx-auto max-w-7xl px-6 py-20">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-widest text-lime-400">
              {t.howEyebrow}
            </p>

            <h2 className="mt-4 text-4xl font-bold">
              {t.howTitle}
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              { number: "01", title: t.step1Title, description: t.step1Desc },
              { number: "02", title: t.step2Title, description: t.step2Desc },
              { number: "03", title: t.step3Title, description: t.step3Desc },
            ].map((item) => (
              <article
                key={item.number}
                className="rounded-2xl border border-white/10 bg-white/5 p-6"
              >
                <p className="text-sm font-semibold text-lime-400">
                  {item.number}
                </p>

                <h3 className="mt-5 text-xl font-semibold">{item.title}</h3>

                <p className="mt-3 leading-7 text-slate-400">
                  {item.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="rooms" className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-6 py-20">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-widest text-lime-400">
                {publicGroups.length > 0 ? ex.landingEyebrow : t.communityEyebrow}
              </p>
              <h2 className="mt-4 max-w-2xl text-4xl font-bold">
                {publicGroups.length > 0
                  ? format(ex.landingTitle, { appName: APP_NAME })
                  : t.communityTitle}
              </h2>
              <p className="mt-4 max-w-2xl leading-7 text-slate-400">
                {publicGroups.length > 0 ? ex.landingSubtitle : t.communityDesc}
              </p>
            </div>
            <Link
              href="/explore"
              className="shrink-0 rounded-full border border-lime-400/35 bg-lime-400/10 px-5 py-2.5 text-sm font-semibold text-lime-300 transition hover:bg-lime-400/20"
            >
              {ex.viewAllPublic}
            </Link>
          </div>

          {publicGroups.length > 0 && (
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {publicGroups.map((group) => (
                <article
                  key={group.id}
                  className="flex flex-col rounded-2xl border border-white/10 bg-white/5 p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-lime-400/15 px-2.5 py-1 text-xs font-semibold text-lime-300">
                      {translateSportName(locale, group.sport)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                      <UsersRound className="size-3.5" aria-hidden="true" />
                      {format(ex.memberCount, { count: group.member_count })}
                    </span>
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-white">{group.name}</h3>
                  <p className="mt-2 line-clamp-2 flex-1 text-sm text-slate-400">
                    {group.description}
                  </p>
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="size-3.5 text-lime-300" aria-hidden="true" />
                      {[group.city, group.country].filter(Boolean).join(", ")}
                    </span>
                    <Link
                      href="/register"
                      className="font-semibold text-lime-300 hover:text-lime-200"
                    >
                      {ex.signUpToJoin}
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section id="safety" className="border-t border-white/10 bg-slate-900/50">
        <div className="mx-auto max-w-7xl px-6 py-20">
          <p className="text-sm font-semibold uppercase tracking-widest text-lime-400">
            {t.safetyEyebrow}
          </p>
          <h2 className="mt-4 max-w-2xl text-4xl font-bold">
            {t.safetyTitle}
          </h2>
          <p className="mt-4 max-w-2xl leading-7 text-slate-400">
            {format(t.safetyDesc, { appName: APP_NAME })}
          </p>
          <Link href="/safety" className="mt-6 inline-flex font-semibold text-lime-300 hover:text-lime-200">
            {t.safetyCta}
          </Link>
        </div>
      </section>

      <footer className="border-t border-white/10 bg-slate-950">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-10 text-sm text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>{format(t.footerBeta, { appName: APP_NAME })}</p>
          <nav aria-label="Legal and safety footer" className="flex flex-wrap gap-5 text-slate-300">
            <Link href="/terms" className="transition hover:text-lime-300">{t.footerTerms}</Link>
            <Link href="/privacy" className="transition hover:text-lime-300">{t.footerPrivacy}</Link>
            <Link href="/safety" className="transition hover:text-lime-300">{t.footerSafety}</Link>
            <Link href="/mentions-legales" className="transition hover:text-lime-300">{t.footerLegal}</Link>
            <Link href="/contact" className="transition hover:text-lime-300">{t.footerContact}</Link>
          </nav>
        </div>
      </footer>
    </main>
  );
}
