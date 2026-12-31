"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  CalendarDays,
  CalendarPlus,
  Check,
  Clock3,
  Download,
  LocateFixed,
  MapPin,
  Plus,
  ShieldCheck,
  Sparkles,
  UsersRound,
  X,
} from "lucide-react";

import { InviteShareButton } from "@/components/share/invite-share-button";
import { StoryCardStudioModal } from "@/components/share/story-card-studio-modal";
import type { StoryCardConfig, StoryCardMode } from "@/lib/share/story-card-engine";
import {
  getCheckinWindowState,
  isWorkoutStoryUnlocked,
} from "@/lib/sessions/checkin";
import { useI18n } from "@/components/providers/i18n-provider";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { InlineError } from "@/components/ui/inline-error";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getSortedSports, translateSportName } from "@/lib/i18n";
import { triggerEmailAlertDispatch } from "@/lib/email/client";
import {
  buildGoogleCalendarUrl,
  buildSessionIcsContent,
  validateSessionInput,
} from "@/lib/sessions/calendar";
import type {
  RsvpStatus,
  SessionRsvpRecord,
  SportSessionRecord,
} from "@/lib/sessions/types";
import { APP_NAME } from "@/lib/site-config";
import { cn } from "@/lib/utils";

type SessionsScope =
  | {
      kind: "group";
      groupId: string;
      groupName: string;
      defaultSport: string;
      city?: string | null;
      country?: string | null;
      canParticipate: boolean;
      canModerate: boolean;
      sharePath: string;
    }
  | {
      kind: "conversation";
      conversationId: string;
      partnerName: string;
      defaultSport?: string;
      canParticipate: boolean;
      sharePath: string;
    };

function defaultDateTimeLocal() {
  const target = new Date(Date.now() + 24 * 60 * 60_000);
  target.setMinutes(0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${target.getFullYear()}-${pad(target.getMonth() + 1)}-${pad(target.getDate())}T${pad(target.getHours())}:00`;
}

export function SessionsPanel({
  supabase,
  userId,
  scope,
  compact = false,
}: {
  supabase: SupabaseClient;
  userId: string;
  scope: SessionsScope;
  compact?: boolean;
}) {
  const { locale, engagement, format } = useI18n();
  const s = engagement.sessions;
  const ex = engagement.explore;
  const [sessions, setSessions] = useState<SportSessionRecord[]>([]);
  const [rsvps, setRsvps] = useState<SessionRsvpRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busySessionId, setBusySessionId] = useState<string | null>(null);
  const [checkingInSessionId, setCheckingInSessionId] = useState<string | null>(null);
  const [checkinFeedback, setCheckinFeedback] = useState<{
    sessionId: string;
    ok: boolean;
    message: string;
  } | null>(null);
  const [storyModalState, setStoryModalState] = useState<{
    config: Partial<StoryCardConfig>;
    allowedModes: StoryCardMode[];
  } | null>(null);

  const [title, setTitle] = useState("");
  const [sport, setSport] = useState(scope.defaultSport || "Running");
  const [startsAt, setStartsAt] = useState(defaultDateTimeLocal);
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [locationLabel, setLocationLabel] = useState("");
  const [maxParticipants, setMaxParticipants] = useState(
    scope.kind === "conversation" ? 2 : 8,
  );
  const [notes, setNotes] = useState("");

  const loadSessions = useCallback(async () => {
    setIsLoading(true);
    setError("");
    const column = scope.kind === "group" ? "group_id" : "conversation_id";
    const value = scope.kind === "group" ? scope.groupId : scope.conversationId;

    const { data, error: sessionError } = await supabase
      .from("sport_sessions")
      .select("*")
      .eq(column, value)
      .gte("starts_at", new Date(Date.now() - 48 * 3_600_000).toISOString())
      .order("starts_at", { ascending: true })
      .limit(20);

    if (sessionError) {
      setError(s.loadUnavailable);
      setIsLoading(false);
      return;
    }

    const loaded = (data ?? []) as SportSessionRecord[];
    setSessions(loaded);

    if (loaded.length > 0) {
      const sessionIds = loaded.map((item) => item.id);
      const { data: rsvpData, error: rsvpErr } = await supabase
        .from("session_rsvps")
        .select("session_id, user_id, status, checked_in_at, checkin_verified_level")
        .in("session_id", sessionIds);
      if (rsvpErr && rsvpErr.code === "42703") {
        const { data: fallbackRsvp } = await supabase
          .from("session_rsvps")
          .select("session_id, user_id, status")
          .in("session_id", sessionIds);
        setRsvps((fallbackRsvp ?? []) as SessionRsvpRecord[]);
      } else {
        setRsvps((rsvpData ?? []) as SessionRsvpRecord[]);
      }
    } else {
      setRsvps([]);
    }
    setIsLoading(false);
  }, [s.loadUnavailable, scope, supabase]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadSessions();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadSessions]);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    const validationError = validateSessionInput({
      title,
      sport,
      startsAt,
      durationMinutes,
      locationLabel,
      maxParticipants,
    });
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSubmitting(true);
    setError("");
    const { data, error: rpcError } = await supabase.rpc("create_sport_session", {
      session_title: title.trim(),
      session_sport: sport,
      session_starts_at: new Date(startsAt).toISOString(),
      session_duration_minutes: durationMinutes,
      session_location_label: locationLabel.trim(),
      session_max_participants: maxParticipants,
      session_notes: notes.trim() || null,
      target_group_id: scope.kind === "group" ? scope.groupId : null,
      target_conversation_id: scope.kind === "conversation" ? scope.conversationId : null,
      session_city: scope.kind === "group" ? scope.city ?? null : null,
      session_country: scope.kind === "group" ? scope.country ?? null : null,
    });

    setIsSubmitting(false);
    if (rpcError || !data) {
      setError(rpcError?.message ?? s.loadUnavailable);
      return;
    }

    const createdSessionId = (data as { id?: string } | null)?.id;
    const savedLocation = locationLabel.trim();
    const savedCity = scope.kind === "group" ? scope.city ?? "" : "";
    const savedCountry = scope.kind === "group" ? scope.country ?? "" : "";

    // Best-effort resolve public venue coordinates for accurate GPS check-in.
    if (createdSessionId && savedLocation) {
      const params = new URLSearchParams();
      params.set("city", savedLocation);
      if (savedCountry || savedCity) {
        params.set("country", [savedCity, savedCountry].filter(Boolean).join(", "));
      }
      void fetch(`/api/geo/resolve?${params.toString()}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((geo: { point?: { lat: number; lng: number } | null } | null) => {
          if (geo?.point && Number.isFinite(geo.point.lat) && Number.isFinite(geo.point.lng)) {
            return supabase.rpc("set_session_venue_coords", {
              target_session_id: createdSessionId,
              lat: geo.point.lat,
              lng: geo.point.lng,
            });
          }
          return null;
        })
        .catch(() => {
          // Optional best-effort venue geocoding
        });
    }

    setTitle("");
    setLocationLabel("");
    setNotes("");
    setStartsAt(defaultDateTimeLocal());
    setShowCreate(false);
    triggerEmailAlertDispatch();
    await loadSessions();
  }

  async function handleGpsCheckin(session: SportSessionRecord) {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setCheckinFeedback({
        sessionId: session.id,
        ok: false,
        message:
          locale === "fr"
            ? "La géolocalisation n’est pas disponible sur cet appareil."
            : locale === "fa"
              ? "GPS روی این مرورگر در دسترس نیست."
              : "GPS geolocation is not available on this device.",
      });
      return;
    }

    setCheckingInSessionId(session.id);
    setCheckinFeedback(null);

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10_000,
          maximumAge: 60_000,
        });
      });

      const response = await fetch("/api/sessions/checkin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          sessionId: session.id,
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        }),
      });
      const result = (await response.json().catch(() => null)) as {
        verified?: boolean;
        error?: string;
        checkedInAt?: string;
      } | null;

      if (!response.ok || !result?.verified) {
        setCheckinFeedback({
          sessionId: session.id,
          ok: false,
          message: result?.error ?? "Check-in could not be verified right now.",
        });
        return;
      }

      setCheckinFeedback({
        sessionId: session.id,
        ok: true,
        message:
          locale === "fr"
            ? "Présence vérifiée sur place ! Votre Carte Story est débloquée après la séance."
            : locale === "fa"
              ? "حضور تو با GPS تایید شد! بعد از انجام تمرین، کارت استوری تاییدشده‌ات باز میشه."
              : "On-site presence verified via GPS! Your Verified Story Card unlocks once your workout is underway.",
      });
      await loadSessions();
    } catch {
      setCheckinFeedback({
        sessionId: session.id,
        ok: false,
        message:
          locale === "fr"
            ? "Autorisez l’accès GPS dans votre navigateur pour confirmer votre présence sur place."
            : locale === "fa"
              ? "برای تایید حضور در محل تمرین، دسترسی لوکیشن (GPS) را در مرورگر تایید کن."
              : "Allow GPS location access in your browser to verify you are at the workout spot.",
      });
    } finally {
      setCheckingInSessionId(null);
    }
  }

  async function handleRsvp(sessionId: string, nextStatus: RsvpStatus | "leave") {
    setBusySessionId(sessionId);
    setError("");
    const { error: rsvpError } = await supabase.rpc("rsvp_sport_session", {
      target_session_id: sessionId,
      next_status: nextStatus,
    });
    setBusySessionId(null);
    if (rsvpError) {
      setError(rsvpError.message);
      return;
    }
    if (nextStatus !== "leave") {
      triggerEmailAlertDispatch();
    }
    await loadSessions();
  }

  async function handleCancel(sessionId: string) {
    setBusySessionId(sessionId);
    setError("");
    const { error: cancelError } = await supabase.rpc("cancel_sport_session", {
      target_session_id: sessionId,
    });
    setBusySessionId(null);
    if (cancelError) {
      setError(cancelError.message);
      return;
    }
    await loadSessions();
  }

  function downloadIcs(session: SportSessionRecord) {
    const ics = buildSessionIcsContent(session);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${session.sport.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-session.ics`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://athleza.com";

  return (
    <div className={cn("space-y-4", compact ? "" : "mx-auto max-w-4xl")}>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-surface/80 p-4 backdrop-blur-xl sm:p-5">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
            <CalendarPlus className="size-5 text-lime-300" aria-hidden="true" />
            <span>{s.sectionTitle}</span>
          </h2>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            {s.sectionSubtitle}
          </p>
        </div>

        {scope.canParticipate && (
          <Button
            type="button"
            variant={showCreate ? "outline" : "default"}
            size={compact ? "sm" : "default"}
            onClick={() => setShowCreate((current) => !current)}
          >
            {showCreate ? <X className="size-4" /> : <Plus className="size-4" />}
            <span>{showCreate ? s.closeForm : s.createButton}</span>
          </Button>
        )}
      </div>

      {error && <InlineError>{error}</InlineError>}

      {showCreate && scope.canParticipate && (
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-3xl border border-lime-400/25 bg-slate-900/90 p-5 shadow-elevated"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-xs font-medium text-slate-300">
                {s.titleLabel}
              </span>
              <Input
                required
                minLength={3}
                maxLength={100}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder={s.titlePlaceholder}
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-300">
                {s.sportLabel}
              </span>
              <select
                value={sport}
                onChange={(event) => setSport(event.target.value)}
                className="h-9 w-full rounded-lg border border-input bg-slate-950 px-3 text-sm"
              >
                {getSortedSports(locale).map((item) => (
                  <option key={item.id} value={item.name}>
                    {translateSportName(locale, item.name)}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-300">
                {s.startsAtLabel}
              </span>
              <Input
                type="datetime-local"
                required
                value={startsAt}
                onChange={(event) => setStartsAt(event.target.value)}
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-300">
                {s.locationLabel}
              </span>
              <Input
                required
                minLength={2}
                maxLength={160}
                value={locationLabel}
                onChange={(event) => setLocationLabel(event.target.value)}
                placeholder={s.locationPlaceholder}
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-slate-300">
                  {s.durationLabel}
                </span>
                <Input
                  type="number"
                  min={15}
                  max={480}
                  step={15}
                  value={durationMinutes}
                  onChange={(event) => setDurationMinutes(Number(event.target.value) || 60)}
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-slate-300">
                  {s.capacityLabel}
                </span>
                <Input
                  type="number"
                  min={2}
                  max={100}
                  value={maxParticipants}
                  onChange={(event) => setMaxParticipants(Number(event.target.value) || 2)}
                />
              </label>
            </div>

            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-xs font-medium text-slate-300">
                {s.notesLabel}
              </span>
              <Textarea
                rows={2}
                maxLength={600}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder={s.notesPlaceholder}
              />
            </label>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="submit" disabled={isSubmitting}>
              <CalendarPlus className="size-4" />
              <span>{isSubmitting ? s.creating : s.submitCreate}</span>
            </Button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="h-32 animate-pulse rounded-2xl border border-white/10 bg-white/5" />
      ) : sessions.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={s.emptyTitle}
          description={s.emptyDesc}
          className="rounded-2xl border border-dashed border-white/12 py-10"
        />
      ) : (
        <div className="space-y-3">
          {sessions.map((session) => {
            const sessionRsvps = rsvps.filter((item) => item.session_id === session.id);
            const goingCount = sessionRsvps.filter((item) => item.status === "going").length;
            const myRsvpRecord = sessionRsvps.find((item) => item.user_id === userId);
            const myRsvp = myRsvpRecord?.status;
            const isCheckedIn = Boolean(myRsvpRecord?.checked_in_at);
            const isCancelled = session.status === "cancelled";
            const checkinWindow = getCheckinWindowState(
              session.starts_at,
              session.duration_minutes,
            );
            const canCheckInNow =
              !isCancelled && myRsvp === "going" && !isCheckedIn && checkinWindow === "open";
            const storyUnlocked =
              !isCancelled &&
              myRsvp === "going" &&
              isWorkoutStoryUnlocked({
                startsAtIso: session.starts_at,
                durationMinutes: session.duration_minutes,
                checkedInAt: myRsvpRecord?.checked_in_at,
              });
            const spotsLeft = Math.max(0, session.max_participants - goingCount);
            const isFull = spotsLeft === 0;
            const isHost = session.host_id === userId;
            const canCancel = isHost || (scope.kind === "group" && scope.canModerate);
            const formattedDate = new Intl.DateTimeFormat(locale, {
              dateStyle: "medium",
              timeStyle: "short",
            }).format(new Date(session.starts_at));
            const shareUrl = `${origin}${scope.sharePath}`;
            const inviteText = format(ex.inviteSessionText, {
              title: session.title,
              sport: translateSportName(locale, session.sport),
              location: session.location_label,
              date: formattedDate,
              appName: APP_NAME,
              url: shareUrl,
            });

            return (
              <article
                key={session.id}
                className={cn(
                  "rounded-2xl border p-4 transition sm:p-5",
                  isCancelled
                    ? "border-red-400/20 bg-red-950/15 opacity-75"
                    : "border-white/10 bg-surface/85 shadow-surface",
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-lime-400/15 px-2.5 py-1 text-xs font-semibold text-lime-300">
                        {translateSportName(locale, session.sport)}
                      </span>
                      {isCancelled ? (
                        <span className="rounded-full bg-red-500/15 px-2.5 py-1 text-xs font-medium text-red-300">
                          {s.cancelledBadge}
                        </span>
                      ) : isFull ? (
                        <span className="rounded-full bg-amber-400/15 px-2.5 py-1 text-xs font-medium text-amber-300">
                          {s.fullBadge}
                        </span>
                      ) : (
                        <span className="rounded-full border border-white/10 px-2.5 py-1 text-xs text-slate-300">
                          {format(s.spotsLeft, { left: spotsLeft })}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2.5 text-lg font-bold text-white">
                      {session.title}
                    </h3>
                  </div>

                  <div className="text-end text-xs text-slate-300">
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/5 px-2.5 py-1">
                      <UsersRound className="size-3.5 text-lime-300" aria-hidden="true" />
                      {format(s.spotsTaken, {
                        going: goingCount,
                        max: session.max_participants,
                      })}
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-300 sm:text-sm">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="size-4 text-lime-300" aria-hidden="true" />
                    {formattedDate}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock3 className="size-4 text-lime-300" aria-hidden="true" />
                    {format(s.durationMins, { min: session.duration_minutes })}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="size-4 text-lime-300" aria-hidden="true" />
                    {session.location_label}
                  </span>
                </div>

                {session.notes && (
                  <p className="mt-3 whitespace-pre-wrap text-sm text-muted-foreground">
                    {session.notes}
                  </p>
                )}

                {checkinFeedback && checkinFeedback.sessionId === session.id && (
                  <p
                    role={checkinFeedback.ok ? "status" : "alert"}
                    className={`mt-3 rounded-xl px-3 py-2 text-xs font-medium ${
                      checkinFeedback.ok
                        ? "bg-lime-400/12 text-lime-200"
                        : "bg-red-500/15 text-red-200"
                    }`}
                  >
                    {checkinFeedback.message}
                  </p>
                )}

                {storyUnlocked && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C1EE69]/35 bg-[#C1EE69]/10 px-3.5 py-2.5">
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C1EE69]">
                      <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
                      <span>
                        {locale === "fr"
                          ? "Séance vérifiée ! Partagez votre Carte Story en 1 clic."
                          : locale === "fa"
                            ? "تمرین تو با GPS تایید شد! کارت استوری تاییدشده‌ات آماده‌ست 🔥"
                            : "Workout GPS-verified! Your Story Card is unlocked and ready to flex."}
                      </span>
                    </p>
                    <Button
                      type="button"
                      size="xs"
                      className="bg-[#C1EE69] font-bold text-[#07120A] hover:bg-[#d2f58a]"
                      onClick={() =>
                        setStoryModalState({
                          allowedModes: ["session_complete", "match_recap"],
                          config: {
                            mode: "session_complete",
                            theme: "scene",
                            sport: session.sport,
                            title: session.title,
                            location: session.location_label,
                            city: session.city ?? (scope.kind === "group" ? scope.city ?? "" : ""),
                            dateLabel: formattedDate,
                            durationMinutes: session.duration_minutes,
                            athletesCount: Math.max(1, goingCount),
                            maxParticipants: session.max_participants,
                            verifiedOnSite: true,
                          },
                        })
                      }
                    >
                      <Sparkles className="size-3.5" aria-hidden="true" />
                      <span>
                        {locale === "fr"
                          ? "Partager en Story"
                          : locale === "fa"
                            ? "استوری کن 🔥"
                            : "Share Verified Story"}
                      </span>
                    </Button>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {!isCancelled && scope.canParticipate ? (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          variant={myRsvp === "going" ? "default" : "outline"}
                          disabled={
                            busySessionId === session.id ||
                            (isFull && myRsvp !== "going")
                          }
                          onClick={() => void handleRsvp(session.id, "going")}
                        >
                          <Check className="size-3.5" aria-hidden="true" />
                          <span>{myRsvp === "going" ? s.goingBadge : s.imIn}</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant={myRsvp === "interested" ? "secondary" : "ghost"}
                          disabled={busySessionId === session.id}
                          onClick={() => void handleRsvp(session.id, "interested")}
                        >
                          <Sparkles className="size-3.5" aria-hidden="true" />
                          <span>{s.interested}</span>
                        </Button>
                        {myRsvp && !isHost && (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={busySessionId === session.id}
                            onClick={() => void handleRsvp(session.id, "leave")}
                          >
                            {s.leave}
                          </Button>
                        )}
                        {canCheckInNow && (
                          <Button
                            type="button"
                            size="sm"
                            className="bg-[#C1EE69] font-bold text-[#07120A] hover:bg-[#d2f58a]"
                            disabled={checkingInSessionId === session.id}
                            onClick={() => void handleGpsCheckin(session)}
                          >
                            <LocateFixed className="size-3.5" aria-hidden="true" />
                            <span>
                              {checkingInSessionId === session.id
                                ? locale === "fr"
                                  ? "Vérification GPS…"
                                  : locale === "fa"
                                    ? "در حال چک GPS…"
                                    : "Checking GPS…"
                                : locale === "fr"
                                  ? "Check-in GPS sur place"
                                  : locale === "fa"
                                    ? "رسیدم سر تمرین (GPS)"
                                    : "GPS Check-in on-site"}
                            </span>
                          </Button>
                        )}
                        {isCheckedIn && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#C1EE69]/40 bg-[#C1EE69]/12 px-2.5 py-1 text-xs font-semibold text-[#C1EE69]">
                            <ShieldCheck className="size-3.5" aria-hidden="true" />
                            <span>
                              {locale === "fr"
                                ? "Vérifié sur place"
                                : locale === "fa"
                                  ? "حضور تاییدشده GPS"
                                  : "GPS Verified"}
                            </span>
                          </span>
                        )}
                      </>
                    ) : !isCancelled ? (
                      <span className="text-xs text-muted-foreground">
                        {s.joinGroupToRsvp}
                      </span>
                    ) : null}

                    {!isCancelled && canCancel && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="text-red-300 hover:text-red-200"
                        disabled={busySessionId === session.id}
                        onClick={() => void handleCancel(session.id)}
                      >
                        {s.cancelSession}
                      </Button>
                    )}
                  </div>

                  {!isCancelled && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        type="button"
                        size="xs"
                        variant="ghost"
                        onClick={() => downloadIcs(session)}
                      >
                        <Download className="size-3.5" aria-hidden="true" />
                        <span>{s.addToCalendar}</span>
                      </Button>
                      <Button
                        nativeButton={false}
                        size="xs"
                        variant="ghost"
                        render={
                          <a
                            href={buildGoogleCalendarUrl(session)}
                            target="_blank"
                            rel="noopener noreferrer"
                          />
                        }
                      >
                        {s.googleCalendar}
                      </Button>
                      {spotsLeft > 0 && checkinWindow !== "closed" && (
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          className="border-lime-400/35 bg-lime-400/10 text-lime-200 hover:bg-lime-400/20"
                          onClick={() =>
                            setStoryModalState({
                              allowedModes: ["looking_for_more"],
                              config: {
                                mode: "looking_for_more",
                                theme: "scene",
                                sport: session.sport,
                                title: session.title,
                                location: session.location_label,
                                city: session.city ?? (scope.kind === "group" ? scope.city ?? "" : ""),
                                dateLabel: formattedDate,
                                durationMinutes: session.duration_minutes,
                                athletesCount: Math.max(1, goingCount),
                                maxParticipants: session.max_participants,
                              },
                            })
                          }
                        >
                          <Sparkles className="size-3.5" aria-hidden="true" />
                          <span>
                            {locale === "fr"
                              ? "Story : Places dispo"
                              : locale === "fa"
                                ? "استوری دعوت نفر آخر"
                                : "Invite Story"}
                          </span>
                        </Button>
                      )}
                      <InviteShareButton
                        title={session.title}
                        text={inviteText}
                        url={shareUrl}
                        label={s.shareInvite}
                        copiedLabel={s.inviteCopied}
                        variant="ghost"
                        size="xs"
                      />
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {storyModalState && (
        <StoryCardStudioModal
          initialConfig={storyModalState.config}
          allowedModes={storyModalState.allowedModes}
          onClose={() => setStoryModalState(null)}
        />
      )}
    </div>
  );
}
