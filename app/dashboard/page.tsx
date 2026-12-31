"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, MapPin, RefreshCw, Sparkles, UserRoundCheck, UsersRound } from "lucide-react";

import { StoryCardStudioModal } from "@/components/share/story-card-studio-modal";
import { Button } from "@/components/ui/button";
import { InlineError } from "@/components/ui/inline-error";
import { LoadingState } from "@/components/ui/loading-state";
import { useI18n } from "@/components/providers/i18n-provider";
import { useAuth } from "@/hooks/use-auth";
import { APP_NAME } from "@/lib/site-config";

type DashboardProfile = {
  display_name: string | null;
  avatar_url: string | null;
  birth_date: string | null;
  bio: string | null;
  city_name: string | null;
  country_name: string | null;
  languages: string[] | null;
  looking_for: string[] | null;
};

type DashboardData = {
  profile: DashboardProfile | null;
  sportsCount: number;
  connectionCount: number;
  nearbyAthleteCount: number | null;
};

const emptyDashboard: DashboardData = {
  profile: null,
  sportsCount: 0,
  connectionCount: 0,
  nearbyAthleteCount: null,
};

function DashboardSkeleton() {
  return (
    <div className="mt-8 grid gap-5 md:grid-cols-3" aria-hidden="true">
      {Array.from({ length: 3 }, (_, index) => (
        <div
          key={index}
          className="h-56 animate-pulse rounded-2xl border border-white/10 bg-slate-900/80"
        />
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const { user, isAuthLoading } = useAuth();
  const { locale, messages, format } = useI18n();
  const t = messages.dashboard;
  const [showStoryStudio, setShowStoryStudio] = useState(false);
  const [dashboard, setDashboard] = useState<DashboardData>(emptyDashboard);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const requestGeneration = useRef(0);
  const activeController = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!isAuthLoading && !user) {
      router.replace("/login");
    }
  }, [isAuthLoading, router, user]);

  const loadDashboard = useCallback(async () => {
    if (isAuthLoading || !user) return;

    const generation = requestGeneration.current + 1;
    requestGeneration.current = generation;
    activeController.current?.abort();
    const controller = new AbortController();
    activeController.current = controller;

    setIsLoading(true);
    setError("");

    try {
      const response = await fetch("/api/dashboard", {
        method: "GET",
        cache: "no-store",
        signal: controller.signal,
      });
      const result: unknown = await response.json().catch(() => null);

      if (
        controller.signal.aborted ||
        requestGeneration.current !== generation
      ) {
        return;
      }

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        const safeMessage =
          typeof result === "object" &&
          result !== null &&
          "error" in result &&
          typeof result.error === "object" &&
          result.error !== null &&
          "message" in result.error &&
          typeof result.error.message === "string"
            ? result.error.message
            : "Your dashboard could not be loaded. Please try again.";
        setError(safeMessage);
        return;
      }

      if (
        typeof result !== "object" ||
        result === null ||
        !("dashboard" in result)
      ) {
        setError("Your dashboard returned an invalid response. Please try again.");
        return;
      }

      setDashboard(result.dashboard as DashboardData);
    } catch (requestError) {
      if (
        requestError instanceof DOMException &&
        requestError.name === "AbortError"
      ) {
        return;
      }
      if (requestGeneration.current === generation) {
        setError("The dashboard request failed. Check your connection and retry.");
      }
    } finally {
      if (
        !controller.signal.aborted &&
        requestGeneration.current === generation
      ) {
        setIsLoading(false);
      }
    }
  }, [isAuthLoading, router, user]);

  useEffect(() => {
    if (isAuthLoading || !user) return;

    const timeoutId = window.setTimeout(() => {
      void loadDashboard();
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
      requestGeneration.current += 1;
      activeController.current?.abort();
    };
  }, [isAuthLoading, loadDashboard, user]);

  const profileCompletion = useMemo(() => {
    const profile = dashboard.profile;
    const completedItems = [
      Boolean(profile?.display_name?.trim()),
      Boolean(profile?.avatar_url),
      Boolean(profile?.birth_date),
      Boolean(profile?.bio?.trim()),
      Boolean(profile?.city_name?.trim()),
      Boolean(profile?.country_name?.trim()),
      Boolean(profile?.languages?.length),
      Boolean(profile?.looking_for?.length),
      dashboard.sportsCount > 0,
    ].filter(Boolean).length;

    return Math.round((completedItems / 9) * 100);
  }, [dashboard]);

  const discoverHref = useMemo(() => {
    const params = new URLSearchParams();
    if (dashboard.profile?.city_name) {
      params.set("city", dashboard.profile.city_name);
    }
    if (dashboard.profile?.country_name) {
      params.set("country", dashboard.profile.country_name);
    }
    const query = params.toString();
    return query ? `/discover?${query}` : "/discover";
  }, [dashboard.profile]);

  const firstName =
    dashboard.profile?.display_name?.trim().split(/\s+/)[0] ||
    user?.user_metadata?.first_name ||
    t.athleteFallback;

  if (isAuthLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-transparent text-white">
        <LoadingState label={t.loading} />
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-transparent px-6 text-white">
        <p className="text-center text-sm text-slate-400">
          {t.redirecting}
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-transparent">
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="rounded-3xl border border-white/10 bg-white/5 p-6 sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-lime-400">
            {format(t.eyebrow, { appName: APP_NAME })}
          </p>

          <h1 className="mt-4 text-3xl font-bold sm:text-4xl">
            {format(t.welcomeUser, { name: firstName })}
          </h1>

          <p className="mt-4 max-w-2xl text-slate-300">
            {t.subtitle}
          </p>

          {error ? (
            <InlineError className="mt-8 items-center justify-between gap-4">
              <span>{error}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void loadDashboard()}
              >
                <RefreshCw />
                {messages.common.retry}
              </Button>
            </InlineError>
          ) : isLoading ? (
            <DashboardSkeleton />
          ) : (
            <div className="mt-8 grid gap-5 md:grid-cols-3">
              <article className="flex min-h-56 flex-col rounded-2xl border border-white/10 bg-slate-900 p-6">
                <UserRoundCheck className="size-5 text-lime-400" aria-hidden="true" />
                <p className="mt-4 text-sm text-slate-400">{t.profileCompletion}</p>
                <p className="mt-2 text-3xl font-bold text-lime-400">
                  {profileCompletion}%
                </p>
                <p className="mt-2 text-sm text-slate-400">
                  {profileCompletion === 100
                    ? t.profileReady
                    : t.profileNeedsDetails}
                </p>
                <Link
                  href={dashboard.sportsCount > 0 ? "/profile" : "/profile/sports"}
                  className="mt-auto inline-flex items-center gap-1 pt-5 text-sm font-semibold text-lime-400 hover:text-lime-300"
                >
                  {profileCompletion === 100 ? t.reviewProfile : t.completeProfile}
                  <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
                </Link>
              </article>

              <article className="flex min-h-56 flex-col rounded-2xl border border-white/10 bg-slate-900 p-6">
                <MapPin className="size-5 text-lime-400" aria-hidden="true" />
                <p className="mt-4 text-sm text-slate-400">{t.athletesNearby}</p>
                <p className="mt-2 text-3xl font-bold text-lime-400">
                  {dashboard.nearbyAthleteCount ?? "—"}
                </p>
                <p className="mt-2 text-sm text-slate-400">
                  {!dashboard.profile?.city_name
                    ? t.addCityHint
                    : dashboard.nearbyAthleteCount === 0
                      ? format(t.noNearbyInCity, { city: dashboard.profile.city_name })
                      : format(t.discoverInCity, { city: dashboard.profile.city_name })}
                </p>
                <Link
                  href={dashboard.profile?.city_name ? discoverHref : "/profile"}
                  className="mt-auto inline-flex items-center gap-1 pt-5 text-sm font-semibold text-lime-400 hover:text-lime-300"
                >
                  {dashboard.profile?.city_name ? t.discoverNearbyBtn : t.addLocationBtn}
                  <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
                </Link>
              </article>

              <article className="flex min-h-56 flex-col rounded-2xl border border-white/10 bg-slate-900 p-6">
                <UsersRound className="size-5 text-lime-400" aria-hidden="true" />
                <p className="mt-4 text-sm text-slate-400">{t.connections}</p>
                <p className="mt-2 text-3xl font-bold text-lime-400">
                  {dashboard.connectionCount}
                </p>
                <p className="mt-2 text-sm text-slate-400">
                  {dashboard.connectionCount === 0
                    ? t.connectionsEmptyDesc
                    : t.connectionsActiveDesc}
                </p>
                <Link
                  href={dashboard.connectionCount > 0 ? "/connections" : discoverHref}
                  className="mt-auto inline-flex items-center gap-1 pt-5 text-sm font-semibold text-lime-400 hover:text-lime-300"
                >
                  {dashboard.connectionCount > 0 ? t.viewConnections : t.findAthletes}
                  <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
                </Link>
              </article>
            </div>
          )}

          {!isLoading && !error && (
            <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#C1EE69]/25 bg-gradient-to-r from-[#C1EE69]/10 via-slate-900/90 to-slate-900 p-5 sm:flex-row sm:items-center">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#C1EE69]">
                  <Sparkles className="size-3.5" aria-hidden="true" />
                  <span>
                    {locale === "fr"
                      ? "Partager votre séance"
                      : locale === "fa"
                        ? "کارت استوری تمرین (مثل Strava)"
                        : "Share your workout"}
                  </span>
                </p>
                <p className="mt-1.5 text-sm text-slate-200">
                  {locale === "fr"
                    ? "Créez une carte Instagram Story 9:16 avec votre photo, votre score de match ou un sticker transparent."
                    : locale === "fa"
                      ? "بعد از تمرین یا بازی پدل/فوتبال، کارت استوری ۹:۱۶ با عکس خودت، نتیجه بازی یا استیکر شفاف بساز و تو اینستاگرام پُز بده!"
                      : "Generate a 9:16 Instagram Story card with your workout photo, match score, or transparent sticker overlay."}
                </p>
              </div>
              <Button
                type="button"
                onClick={() => setShowStoryStudio(true)}
                className="shrink-0 bg-[#C1EE69] font-bold text-[#07120A] hover:bg-[#d2f58a]"
              >
                <Sparkles className="size-4" aria-hidden="true" />
                <span>
                  {locale === "fr"
                    ? "Créer une Story"
                    : locale === "fa"
                      ? "ساخت کارت استوری"
                      : "Create Story Card"}
                </span>
              </Button>
            </div>
          )}
        </div>
      </section>

      {showStoryStudio && (
        <StoryCardStudioModal
          initialConfig={{
            mode: "session_complete",
            city: dashboard.profile?.city_name || "Toulouse",
            location: dashboard.profile?.city_name || "Toulouse",
            athleteHandle: firstName,
          }}
          onClose={() => setShowStoryStudio(false)}
        />
      )}
    </main>
  );
}
