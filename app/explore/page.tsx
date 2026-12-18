"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Compass,
  LayoutGrid,
  Map as MapIcon,
  MapPin,
  Search,
  UsersRound,
} from "lucide-react";

import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import {
  PrivacyZoneMap,
  type PrivacyMapMarker,
} from "@/components/map/privacy-zone-map";
import { InviteShareButton } from "@/components/share/invite-share-button";
import { useI18n } from "@/components/providers/i18n-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { resolveApproximateGeoPoint } from "@/lib/geo/cities";
import { getSortedSports, translateSportName } from "@/lib/i18n";
import type { PublicGroupPreview } from "@/lib/sessions/types";
import { APP_NAME } from "@/lib/site-config";

export default function ExplorePage() {
  const { locale, messages, engagement, format } = useI18n();
  const ex = engagement.explore;
  const mp = engagement.map;
  const [groups, setGroups] = useState<PublicGroupPreview[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sportFilter, setSportFilter] = useState("");
  const [viewMode, setViewMode] = useState<"list" | "map">("list");

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const response = await fetch("/api/explore?limit=36");
        const result = (await response.json().catch(() => null)) as {
          groups?: PublicGroupPreview[];
        } | null;
        if (!ignore) {
          setGroups(Array.isArray(result?.groups) ? result.groups : []);
        }
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }
    void load();
    return () => {
      ignore = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase(locale);
    return groups.filter((group) => {
      const matchesSport = !sportFilter || group.sport === sportFilter;
      const matchesSearch =
        !query ||
        [
          group.name,
          group.description,
          group.city ?? "",
          group.country,
          group.sport,
          translateSportName(locale, group.sport),
        ].some((field) => field.toLocaleLowerCase(locale).includes(query));
      return matchesSport && matchesSearch;
    });
  }, [groups, locale, search, sportFilter]);

  const mapMarkers = useMemo<PrivacyMapMarker[]>(() => {
    return filtered.flatMap((group) => {
      const point = resolveApproximateGeoPoint({
        city: group.city,
        country: group.country,
        seed: group.id,
      });
      if (!point) return [];
      return [
        {
          id: group.id,
          title: group.name,
          subtitle: [group.city, group.country].filter(Boolean).join(", "),
          sport: group.sport,
          badge: format(ex.memberCount, { count: group.member_count }),
          lat: point.lat,
          lng: point.lng,
          href: "/register",
          actionLabel: ex.signUpToJoin,
        },
      ];
    });
  }, [ex.memberCount, ex.signUpToJoin, filtered, format]);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://spornest.com";

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-white/10 bg-slate-950/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-lg font-bold tracking-tight hover:text-lime-300"
            >
              <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
              <span>{APP_NAME}</span>
            </Link>
            <span className="hidden rounded-full border border-lime-400/30 bg-lime-400/10 px-2.5 py-0.5 text-xs font-medium text-lime-300 sm:inline-flex">
              {ex.previewBadge}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher compact />
            <Button
              nativeButton={false}
              render={<Link href="/login" />}
              variant="ghost"
              size="sm"
            >
              {messages.landing.logIn}
            </Button>
            <Button nativeButton={false} render={<Link href="/register" />} size="sm">
              {format(messages.landing.joinApp, { appName: APP_NAME })}
            </Button>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-6 py-12">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.22em] text-lime-300">
              <Compass className="size-4" aria-hidden="true" />
              <span>{ex.heroEyebrow}</span>
            </p>
            <h1 className="mt-3 max-w-3xl text-3xl font-bold tracking-tight sm:text-5xl">
              {ex.heroTitle}
            </h1>
            <p className="mt-3 max-w-2xl text-slate-400">{ex.heroSubtitle}</p>
          </div>

          <div className="inline-flex shrink-0 rounded-xl border border-white/10 bg-white/5 p-1">
            <Button
              type="button"
              size="sm"
              variant={viewMode === "list" ? "default" : "ghost"}
              onClick={() => setViewMode("list")}
            >
              <LayoutGrid className="size-4" />
              <span>{mp.listView}</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant={viewMode === "map" ? "default" : "ghost"}
              onClick={() => setViewMode("map")}
            >
              <MapIcon className="size-4" />
              <span>{mp.mapView}</span>
            </Button>
          </div>
        </div>

        <div className="mt-8 grid gap-3 rounded-3xl border border-white/10 bg-white/5 p-4 sm:grid-cols-3">
          <label className="relative sm:col-span-2">
            <span className="sr-only">{messages.groups.searchPlaceholder}</span>
            <Search
              className="pointer-events-none absolute top-1/2 start-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={messages.groups.searchPlaceholder}
              className="ps-9"
            />
          </label>

          <select
            value={sportFilter}
            onChange={(event) => setSportFilter(event.target.value)}
            aria-label={messages.groups.allSports}
            className="h-9 w-full rounded-lg border border-input bg-slate-900 px-3 text-sm"
          >
            <option value="">{messages.groups.allSports}</option>
            {getSortedSports(locale).map((item) => (
              <option key={item.id} value={item.name}>
                {translateSportName(locale, item.name)}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-8">
          {isLoading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }, (_, index) => (
                <div
                  key={index}
                  className="h-64 animate-pulse rounded-3xl border border-white/10 bg-white/5"
                />
              ))}
            </div>
          ) : viewMode === "map" ? (
            <PrivacyZoneMap markers={mapMarkers} />
          ) : filtered.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-white/15 p-12 text-center">
              <h2 className="text-lg font-semibold text-white">
                {ex.emptyTitle}
              </h2>
              <p className="mt-2 text-sm text-slate-400">{ex.emptyDesc}</p>
              <Button
                nativeButton={false}
                render={<Link href="/register" />}
                className="mt-6"
              >
                {ex.signUpToJoin}
              </Button>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((group) => {
                const targetUrl = `${origin}/explore`;
                const inviteText = format(ex.inviteGroupText, {
                  name: group.name,
                  sport: translateSportName(locale, group.sport),
                  appName: APP_NAME,
                  url: targetUrl,
                });

                return (
                  <article
                    key={group.id}
                    className="flex flex-col rounded-3xl border border-white/10 bg-slate-900/90 p-6 shadow-surface"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-lime-400/15 px-3 py-1 text-xs font-semibold text-lime-300">
                        {translateSportName(locale, group.sport)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                        <UsersRound className="size-3.5" aria-hidden="true" />
                        {format(ex.memberCount, { count: group.member_count })}
                      </span>
                    </div>

                    <h2 className="mt-4 text-xl font-bold text-white">
                      {group.name}
                    </h2>

                    <p className="mt-2 line-clamp-3 flex-1 text-sm leading-6 text-slate-400">
                      {group.description}
                    </p>

                    <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-400">
                      <MapPin className="size-3.5 text-lime-300" aria-hidden="true" />
                      <span>
                        {[group.city, group.country].filter(Boolean).join(", ")}
                      </span>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4">
                      <InviteShareButton
                        title={group.name}
                        text={inviteText}
                        url={targetUrl}
                        label={ex.shareGroup}
                        copiedLabel={ex.inviteCopied}
                        variant="ghost"
                        size="sm"
                      />
                      <Button
                        nativeButton={false}
                        render={<Link href="/register" />}
                        size="sm"
                      >
                        {ex.signUpToJoin}
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
