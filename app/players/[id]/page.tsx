"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useI18n } from "@/components/providers/i18n-provider";
import { useAuth } from "@/hooks/use-auth";
import { ProfileShield } from "@/components/safety/profile-shield";
import { ReportDialog } from "@/components/safety/report-dialog";
import {
  translateCategoryName,
  translateFrequency,
  translateGoal,
  translateIntensity,
  translateLanguageName,
  translateLevel,
  translateLookingFor,
  translateSportName,
  translateTimePeriod,
} from "@/lib/i18n";
import { triggerEmailAlertDispatch } from "@/lib/email/client";
import type { AthleteTrustSummary, KudoBadge } from "@/lib/sessions/types";
import { safeStorageImageUrl } from "@/lib/supabase/storage-url";

type ProfileRow = {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  age: number | null;
  bio: string | null;
  city_name: string | null;
  country_name: string | null;
  languages: string[] | null;
  looking_for: string[] | null;
  ready_this_week?: boolean | null;
};

type SportRow = {
  id: number;
  sport_name: string;
  category: string | null;
  level: string | null;
  goals: string[] | null;
  preferred_intensity: string | null;
  frequency: string | null;
  is_primary: boolean | null;
};

type AvailabilityRow = {
  day_of_week: number;
  time_period: string;
  flexible: boolean | null;
};

const dayNames: Record<number, string> = {
  0: "Sunday",
  1: "Monday",
  2: "Tuesday",
  3: "Wednesday",
  4: "Thursday",
  5: "Friday",
  6: "Saturday",
};

function calculateAge(birthDate: string | null) {
  if (!birthDate) {
    return undefined;
  }

  const birth = new Date(birthDate);
  const today = new Date();

  if (Number.isNaN(birth.getTime())) {
    return undefined;
  }

  let age = today.getFullYear() - birth.getFullYear();

  const monthDifference = today.getMonth() - birth.getMonth();

  if (
    monthDifference < 0 ||
    (monthDifference === 0 &&
      today.getDate() < birth.getDate())
  ) {
    age--;
  }

  return age;
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export default function PublicPlayerPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { supabase, user, isAuthLoading } = useAuth();
  const { locale, details, engagement, format } = useI18n();
  const tp = details.players;
  const pf = details.profileFull;
  const tr = engagement.trust;
  const localizedDayNames: Record<number, string> = {
    0: pf.sun,
    1: pf.mon,
    2: pf.tue,
    3: pf.wed,
    4: pf.thu,
    5: pf.fri,
    6: pf.sat,
  };

  const playerId = params.id;
  const currentUserId = user?.id ?? "";

  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [sports, setSports] = useState<SportRow[]>([]);
  const [availability, setAvailability] = useState<AvailabilityRow[]>([]);
  const [trustSummary, setTrustSummary] = useState<AthleteTrustSummary | null>(null);
  const [busyBadge, setBusyBadge] = useState<KudoBadge | null>(null);

  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const [isSendingRequest, setIsSendingRequest] = useState(false);

  const [connectionStatus, setConnectionStatus] = useState<
    "none" | "pending" | "accepted" | "declined"
  >("none");

  const [isIncomingRequest, setIsIncomingRequest] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);

  useEffect(() => {
    if (isAuthLoading) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    const authenticatedUserId = user.id;

    async function loadPlayer() {
      const { data: block } = await supabase.from("user_blocks").select("id").eq("blocker_id", authenticatedUserId).eq("blocked_id", playerId).maybeSingle();
      setIsBlocked(Boolean(block));
      const { data: existingConnection, error: connectionError } =
        await supabase
          .from("connections")
          .select("status, sender_id, receiver_id")
          .or(
            `and(sender_id.eq.${authenticatedUserId},receiver_id.eq.${playerId}),and(sender_id.eq.${playerId},receiver_id.eq.${authenticatedUserId})`
          )
          .maybeSingle();

      if (connectionError) {
        console.error("Connection error:", {
          message: connectionError.message,
          details: connectionError.details,
          hint: connectionError.hint,
          code: connectionError.code,
        });

        setMessage(
          `Connection error: ${connectionError.message || "Unknown error"}`
        );
      } else if (existingConnection) {
        setConnectionStatus(
          existingConnection.status as
          | "pending"
          | "accepted"
          | "declined"
        );

        setIsIncomingRequest(
          existingConnection.receiver_id === authenticatedUserId
        );
      }
      const isOwnProfile = playerId === authenticatedUserId;
      const profileResult = isOwnProfile
        ? await supabase
            .from("profiles")
            .select(`
              id,
              display_name,
              avatar_url,
              birth_date,
              bio,
              city_name,
              country_name,
              languages,
              looking_for
            `)
            .eq("id", playerId)
            .maybeSingle()
        : await supabase
            .from("public_profiles")
            .select(`
              id,
              display_name,
              avatar_url,
              age,
              bio,
              city_name,
              country_name,
              languages,
              looking_for
            `)
            .eq("id", playerId)
            .maybeSingle();
      const { data: profileData, error: profileError } = profileResult;

      if (profileError) {
        setMessage("This athlete profile could not be loaded. Please try again.");
        setIsLoading(false);
        return;
      }

      if (!profileData) {
        setMessage("This profile could not be found.");
        setIsLoading(false);
        return;
      }

      const profileWithAge: ProfileRow = isOwnProfile
        ? {
            id: profileData.id,
            display_name: profileData.display_name,
            avatar_url: profileData.avatar_url,
            age: calculateAge((profileData as { birth_date: string | null }).birth_date) ?? null,
            bio: profileData.bio,
            city_name: profileData.city_name,
            country_name: profileData.country_name,
            languages: profileData.languages,
            looking_for: profileData.looking_for,
            ready_this_week: false,
          }
        : profileData as ProfileRow;

      if (!isOwnProfile) {
        const { data: readyCheck } = await supabase
          .from("public_profiles")
          .select("ready_this_week")
          .eq("id", playerId)
          .maybeSingle();
        if (readyCheck && "ready_this_week" in readyCheck) {
          profileWithAge.ready_this_week = Boolean(
            (readyCheck as { ready_this_week?: boolean | null }).ready_this_week,
          );
        }
      }

      const { data: trustRows } = await supabase.rpc("get_athlete_trust_summary", {
        target_user_id: playerId,
      });
      if (Array.isArray(trustRows) && trustRows[0]) {
        setTrustSummary(trustRows[0] as AthleteTrustSummary);
      }

      const { data: sportsData, error: sportsError } =
        await supabase
          .from("user_sports")
          .select(
            `
              id,
              sport_name,
              category,
              level,
              goals,
              preferred_intensity,
              frequency,
              is_primary
            `
          )
          .eq("user_id", playerId)
          .order("is_primary", { ascending: false });

      if (sportsError) {
        setMessage("This athlete’s sports could not be loaded. Please try again.");
        setIsLoading(false);
        return;
      }

      const { data: availabilityData, error: availabilityError } =
        await supabase
          .from("user_availability")
          .select("day_of_week, time_period, flexible")
          .eq("user_id", playerId)
          .order("day_of_week", { ascending: true });

      if (availabilityError) {
        setMessage("This athlete’s availability could not be loaded. Please try again.");
        setIsLoading(false);
        return;
      }

      setProfile(profileWithAge);
      setSports(sportsData || []);
      setAvailability(availabilityData || []);
      setIsLoading(false);
    }

    loadPlayer();
  }, [isAuthLoading, playerId, router, supabase, user]);

  const age = profile?.age ?? undefined;

  const displayName = profile?.display_name || "Athlete";

  const groupedAvailability = useMemo(() => {
    return availability.reduce<Record<number, string[]>>(
      (groups, item) => {
        if (!groups[item.day_of_week]) {
          groups[item.day_of_week] = [];
        }

        groups[item.day_of_week].push(item.time_period);
        return groups;
      },
      {}
    );
  }, [availability]);

  const flexibleSchedule = availability.some(
    (item) => Boolean(item.flexible)
  );

  const isOwnProfile =
    Boolean(currentUserId) && currentUserId === playerId;
  async function handleConnect() {
    if (!currentUserId || !playerId) {
      return;
    }

    setMessage("");
    setIsSendingRequest(true);

    const { error } = await supabase.from("connections").insert({
      sender_id: currentUserId,
      receiver_id: playerId,
      status: "pending",
    });

    if (error) {
      setMessage("The connection request could not be sent. Please try again.");
      setIsSendingRequest(false);
      return;
    }

    setConnectionStatus("pending");
    setIsSendingRequest(false);
    triggerEmailAlertDispatch();
  }

  async function handleRemoveConnection() {
    if (!currentUserId || !playerId) {
      return;
    }

    if (!window.confirm("Are you sure you want to disconnect?")) {
      return;
    }
    setMessage("");

    const { error } = await supabase
      .from("connections")
      .delete()
      .or(
        `and(sender_id.eq.${currentUserId},receiver_id.eq.${playerId}),and(sender_id.eq.${playerId},receiver_id.eq.${currentUserId})`
      );

    if (error) {
      setMessage("The connection request could not be cancelled. Please try again.");
      return;
    }

    setConnectionStatus("none");
    setIsIncomingRequest(false);
  }

  async function handleMessage() {
    if (!playerId) return;

    const { data, error } = await supabase.rpc(
      "get_or_create_direct_conversation",
      {
        other_user_id: playerId,
      }
    );

    if (error) {
      setMessage("The conversation could not be opened. Please try again.");
      return;
    }

    router.push(`/rooms/${data}`);
  }

  async function handleBlock() {
    const response = await fetch(isBlocked ? `/api/safety/blocks?targetId=${playerId}` : "/api/safety/blocks", {
      method: isBlocked ? "DELETE" : "POST",
      headers: { "content-type": "application/json" },
      body: isBlocked ? undefined : JSON.stringify({ targetId: playerId }),
    });
    const result = await response.json();
    if (!response.ok) return setMessage(result.error ?? "Block setting could not be changed.");
    setIsBlocked(!isBlocked);
    if (!isBlocked) { setConnectionStatus("none"); setIsIncomingRequest(false); }
  }


  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <p className="text-slate-400">Loading profile...</p>
      </main>
    );
  }

  if (!profile || message) {
    return (
      <main className="min-h-screen bg-slate-950 text-white">
        <section className="mx-auto max-w-3xl px-6 py-20">
          <div className="rounded-3xl border border-white/10 bg-white/5 p-10 text-center">
            <h1 className="text-2xl font-semibold">
              Profile unavailable
            </h1>

            <p className="mt-3 text-slate-400">
              {message || "This profile could not be loaded."}
            </p>

            <Link
              href="/discover"
              className="mt-6 inline-flex rounded-xl bg-lime-400 px-6 py-3 font-semibold text-slate-950 transition hover:bg-lime-300"
            >
              Back to Discover
            </Link>
          </div>
        </section>
      </main>
    );
  }

  const avatarSrc = safeStorageImageUrl(profile.avatar_url);

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <section className="mx-auto max-w-6xl px-6 py-14">
        <Link
          href="/discover"
          className="text-sm font-medium text-slate-400 transition hover:text-white"
        >
          ← Back to Discover
        </Link>

        <ProfileShield enabled={!isOwnProfile}>
          <div className="mt-8 overflow-hidden rounded-[2rem] border border-white/10 bg-slate-900">
            <div className="relative min-h-64 bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950">
              <div className="flex min-h-64 items-center justify-center">
                <div className="relative flex h-40 w-40 items-center justify-center overflow-hidden rounded-full border-4 border-white/10 bg-slate-800 shadow-2xl shadow-black/30">
                  {avatarSrc ? (
                    <>
                      <Image
                        src={avatarSrc}
                        alt={`${displayName} profile`}
                        width={160}
                        height={160}
                        unoptimized
                        draggable={false}
                        className="pointer-events-none h-full w-full object-cover select-none"
                      />
                      {!isOwnProfile && (
                        <div
                          aria-hidden="true"
                          className="absolute inset-0"
                          onContextMenu={(event) => event.preventDefault()}
                          onDragStart={(event) => event.preventDefault()}
                        />
                      )}
                    </>
                  ) : (
                  <span className="text-5xl font-bold text-lime-400">
                    {getInitials(displayName)}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-9">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-lime-400">
                  Athlete profile
                </p>

                <h1 className="mt-3 text-4xl font-bold tracking-tight">
                  {displayName}
                  {typeof age === "number" ? `, ${age}` : ""}
                </h1>

                {profile.ready_this_week && (
                  <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-lime-400/35 bg-lime-400/10 px-3 py-1 text-xs font-medium text-lime-300">
                    <span className="size-2 animate-pulse rounded-full bg-lime-400" />
                    <span>{tr.readyBadge}</span>
                  </p>
                )}

                {(profile.city_name || profile.country_name) && (
                  <p className="mt-3 text-slate-400">
                    📍{" "}
                    {[profile.city_name, profile.country_name]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-3">
                {isOwnProfile ? (
                  <Link
                    href="/profile"
                    className="rounded-xl bg-lime-400 px-6 py-3 font-semibold text-slate-950 transition hover:bg-lime-300"
                  >
                    Edit my profile
                  </Link>
                ) : (
                  <>
                    {connectionStatus === "accepted" ? (
                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={handleMessage}
                          className="rounded-xl border border-lime-400 px-6 py-3 font-semibold text-lime-400 transition hover:bg-lime-400 hover:text-slate-950"
                        >
                          Message
                        </button>

                        <button
                          type="button"
                          onClick={handleRemoveConnection}
                          className="rounded-xl bg-lime-400 px-6 py-3 font-semibold text-slate-950 transition hover:bg-lime-300"
                        >
                          Disconnect
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (connectionStatus === "pending" && isIncomingRequest) {
                            router.push("/connections");
                            return;
                          }

                          if (connectionStatus === "pending") {
                            handleRemoveConnection();
                            return;
                          }

                          handleConnect();
                        }}
                        disabled={isSendingRequest}
                        className="rounded-xl bg-lime-400 px-6 py-3 font-semibold text-slate-950 transition hover:bg-lime-300 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isSendingRequest
                          ? tp.pleaseWait
                          : connectionStatus === "pending" && isIncomingRequest
                            ? tp.reviewRequest
                            : connectionStatus === "pending"
                              ? tp.cancelRequest
                              : tp.connect}
                      </button>
                    )}

                    <button type="button" onClick={() => void handleBlock()} className="rounded-xl border border-white/10 px-5 py-3 font-semibold text-slate-200 transition hover:bg-white/5">{isBlocked ? tp.unblock : tp.block}</button>
                    <ReportDialog targetType="user" targetId={playerId} />
                  </>
                )}
              </div>
            </div>

            {profile.bio && (
              <div className="mt-10">
                <h2 className="text-xl font-semibold">{tp.about}</h2>

                <p className="mt-3 max-w-3xl leading-7 text-slate-400">
                  {profile.bio}
                </p>
              </div>
            )}

            <div className="mt-10 grid gap-8 lg:grid-cols-[1.3fr_0.7fr]">
              <div className="space-y-8">
                <section>
                  <div className="flex items-center justify-between gap-4">
                    <h2 className="text-xl font-semibold">{tp.sports}</h2>

                    <p className="text-sm text-slate-500">
                      {sports.length}
                    </p>
                  </div>

                  {sports.length === 0 ? (
                    <div className="mt-4 rounded-2xl border border-dashed border-white/10 p-6 text-sm text-slate-500">
                      {tp.noSportsYet}
                    </div>
                  ) : (
                    <div className="mt-4 space-y-4">
                      {sports.map((sport) => (
                        <article
                          key={sport.id}
                          className="rounded-2xl border border-white/10 bg-slate-950/60 p-5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-4">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-lg font-semibold">
                                  {translateSportName(locale, sport.sport_name)}
                                </h3>

                                {sport.is_primary && (
                                  <span className="rounded-full bg-lime-400/10 px-3 py-1 text-xs font-medium text-lime-300">
                                    {tp.primarySportBadge}
                                  </span>
                                )}
                              </div>

                              {sport.category && (
                                <p className="mt-1 text-sm text-slate-500">
                                  {translateCategoryName(locale, sport.category)}
                                </p>
                              )}
                            </div>

                            {sport.level && (
                              <span className="rounded-full border border-white/10 px-3 py-2 text-sm text-slate-300">
                                {translateLevel(locale, sport.level)}
                              </span>
                            )}
                          </div>

                          <div className="mt-4 flex flex-wrap gap-2">
                            {sport.preferred_intensity && (
                              <span className="rounded-full bg-white/5 px-3 py-2 text-xs text-slate-300">
                                {translateIntensity(locale, sport.preferred_intensity)}
                              </span>
                            )}

                            {sport.frequency && (
                              <span className="rounded-full bg-white/5 px-3 py-2 text-xs text-slate-300">
                                {translateFrequency(locale, sport.frequency)}
                              </span>
                            )}

                            {(sport.goals || []).map((goal) => (
                              <span
                                key={goal}
                                className="rounded-full border border-white/10 px-3 py-2 text-xs text-slate-300"
                              >
                                {translateGoal(locale, goal)}
                              </span>
                            ))}
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>

                <section>
                  <h2 className="text-xl font-semibold">{tp.availability}</h2>

                  {availability.length === 0 ? (
                    <div className="mt-4 rounded-2xl border border-dashed border-white/10 p-6 text-sm text-slate-500">
                      {tp.noAvailYet}
                    </div>
                  ) : (
                    <div className="mt-4 rounded-2xl border border-white/10 bg-slate-950/60 p-5">
                      <div className="space-y-4">
                        {Object.entries(groupedAvailability).map(
                          ([day, periods]) => (
                            <div
                              key={day}
                              className="flex flex-col gap-2 border-b border-white/5 pb-4 last:border-b-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <p className="font-medium text-slate-200">
                                {localizedDayNames[Number(day)] ?? dayNames[Number(day)]}
                              </p>

                              <div className="flex flex-wrap gap-2">
                                {periods.map((period) => (
                                  <span
                                    key={period}
                                    className="rounded-full bg-white/5 px-3 py-2 text-xs text-slate-300"
                                  >
                                    {translateTimePeriod(locale, period)}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )
                        )}
                      </div>

                      {flexibleSchedule && (
                        <p className="mt-5 rounded-xl bg-lime-400/10 px-4 py-3 text-sm text-lime-300">
                          {tp.flexibleHint}
                        </p>
                      )}
                    </div>
                  )}
                </section>
              </div>

              <aside className="space-y-6">
                <section className="rounded-2xl border border-white/10 bg-slate-950/60 p-5">
                  <h2 className="font-semibold">{tp.languages}</h2>

                  {profile.languages &&
                    profile.languages.length > 0 ? (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {profile.languages.map((language) => (
                        <span
                          key={language}
                          className="rounded-full border border-white/10 px-3 py-2 text-sm text-slate-300"
                        >
                          {translateLanguageName(locale, language)}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-slate-500">
                      {tp.noLanguages}
                    </p>
                  )}
                </section>

                <section className="rounded-2xl border border-white/10 bg-slate-950/60 p-5">
                  <h2 className="font-semibold">{tp.openTo}</h2>

                  {profile.looking_for &&
                    profile.looking_for.length > 0 ? (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {profile.looking_for.map((option) => (
                        <span
                          key={option}
                          className="rounded-full bg-lime-400/10 px-3 py-2 text-sm text-lime-300"
                        >
                          {translateLookingFor(locale, option)}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-slate-500">
                      {tp.noPrefs}
                    </p>
                  )}
                </section>

                {trustSummary && (
                  <section className="rounded-2xl border border-white/10 bg-slate-950/60 p-5">
                    <h2 className="font-semibold text-white">{tr.kudosTitle}</h2>
                    <p className="mt-1 text-xs text-slate-400">{tr.kudosSubtitle}</p>

                    <div className="mt-4 grid grid-cols-2 gap-2 text-center">
                      <div className="rounded-xl bg-white/5 p-3">
                        <p className="text-lg font-bold text-lime-300">
                          {trustSummary.sessions_attended}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {format(tr.sessionsAttended, {
                            count: trustSummary.sessions_attended,
                          })}
                        </p>
                      </div>
                      <div className="rounded-xl bg-white/5 p-3">
                        <p className="text-lg font-bold text-lime-300">
                          {trustSummary.total_kudos}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {format(tr.kudosTotal, {
                            count: trustSummary.total_kudos,
                          })}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 space-y-2">
                      {(
                        [
                          ["on_time", trustSummary.on_time_count],
                          ["great_energy", trustSummary.great_energy_count],
                          ["welcoming", trustSummary.welcoming_count],
                          ["team_player", trustSummary.team_player_count],
                        ] as const
                      ).map(([badgeKey, count]) => {
                        const given = trustSummary.viewer_badges.includes(badgeKey);
                        const canClick =
                          !isOwnProfile &&
                          trustSummary.can_endorse &&
                          busyBadge === null;
                        return (
                          <button
                            key={badgeKey}
                            type="button"
                            disabled={!canClick}
                            onClick={async () => {
                              setBusyBadge(badgeKey);
                              const { error: kudoError } = await supabase.rpc(
                                "toggle_athlete_kudo",
                                {
                                  target_user_id: playerId,
                                  badge_name: badgeKey,
                                },
                              );
                              if (!kudoError) {
                                const { data: updatedRows } = await supabase.rpc(
                                  "get_athlete_trust_summary",
                                  { target_user_id: playerId },
                                );
                                if (Array.isArray(updatedRows) && updatedRows[0]) {
                                  setTrustSummary(updatedRows[0] as AthleteTrustSummary);
                                }
                              }
                              setBusyBadge(null);
                            }}
                            className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-start text-xs transition ${
                              given
                                ? "border-lime-400 bg-lime-400/15 text-lime-200"
                                : "border-white/10 bg-white/3 text-slate-300"
                            } ${canClick ? "hover:border-lime-400/50" : "cursor-default"}`}
                          >
                            <span>{tr[badgeKey]}</span>
                            <span className="rounded-full bg-white/10 px-2 py-0.5 font-semibold">
                              {count}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {!isOwnProfile && !trustSummary.can_endorse && (
                      <p className="mt-3 text-[11px] text-slate-500">
                        {tr.kudosEligibility}
                      </p>
                    )}
                  </section>
                )}

                {!isOwnProfile && (
                  <section className="rounded-2xl border border-white/10 bg-slate-950/60 p-5">
                    <h2 className="font-semibold">{tp.safetyTitle}</h2>

                    <p className="mt-3 text-sm leading-6 text-slate-500">
                      {tp.safetyBody}
                    </p>
                  </section>
                )}
              </aside>
            </div>
          </div>
        </div>
        </ProfileShield>
      </section>
    </main>
  );
}
