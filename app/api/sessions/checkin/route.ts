import { NextResponse } from "next/server";

import { resolveCityCoordinates } from "@/lib/geo/cities";
import { consumeEdgeRateLimit } from "@/lib/safety/rate-limit";
import { rejectIfSuspended } from "@/lib/safety/suspended";
import { UUID_PATTERN } from "@/lib/safety/validation";
import {
  CITY_FALLBACK_RADIUS_METERS,
  getCheckinWindowState,
  haversineDistanceMeters,
  MAX_CHECKIN_RADIUS_METERS,
  VENUE_CHECKIN_RADIUS_METERS,
} from "@/lib/sessions/checkin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const suspendedResponse = await rejectIfSuspended(supabase);
  if (suspendedResponse) return suspendedResponse;

  const allowed = await consumeEdgeRateLimit({
    namespace: "session_gps_checkin_user",
    identifier: authData.user.id,
    limit: 15,
    windowSeconds: 900,
  });
  if (!allowed) {
    return NextResponse.json(
      { error: "Too many check-in attempts. Wait a few minutes and try again." },
      { status: 429 },
    );
  }

  const body = (await request.json().catch(() => null)) as {
    sessionId?: unknown;
    lat?: unknown;
    lng?: unknown;
  } | null;

  const sessionId = typeof body?.sessionId === "string" ? body.sessionId.trim() : "";
  const lat = typeof body?.lat === "number" ? body.lat : Number.NaN;
  const lng = typeof body?.lng === "number" ? body.lng : Number.NaN;

  if (
    !UUID_PATTERN.test(sessionId) ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return NextResponse.json({ error: "Invalid session or GPS coordinates." }, { status: 400 });
  }

  const { data: session, error: sessionError } = await supabase
    .from("sport_sessions")
    .select("id, starts_at, duration_minutes, status, city, country, venue_lat, venue_lng")
    .eq("id", sessionId)
    .maybeSingle();

  if (sessionError) {
    if (sessionError.code === "42703") {
      return NextResponse.json(
        { error: "GPS check-in database migration is pending." },
        { status: 503 },
      );
    }
    return NextResponse.json({ error: "Session could not be verified." }, { status: 500 });
  }

  if (!session || session.status !== "scheduled") {
    return NextResponse.json({ error: "Session not found or cancelled." }, { status: 404 });
  }

  const { data: rsvp } = await supabase
    .from("session_rsvps")
    .select("status, checked_in_at, checkin_verified_level")
    .eq("session_id", sessionId)
    .eq("user_id", authData.user.id)
    .maybeSingle();

  if (!rsvp || rsvp.status !== "going") {
    return NextResponse.json(
      { error: "Confirm 'I'm in' (Going) on this session before checking in." },
      { status: 403 },
    );
  }

  if (rsvp.checked_in_at) {
    return NextResponse.json({
      verified: true,
      alreadyCheckedIn: true,
      level: rsvp.checkin_verified_level ?? "venue",
      checkedInAt: rsvp.checked_in_at,
    });
  }

  const windowState = getCheckinWindowState(session.starts_at, session.duration_minutes);
  if (windowState === "too_early") {
    return NextResponse.json(
      { error: "Check-in opens 15 minutes before the session starts." },
      { status: 400 },
    );
  }
  if (windowState === "closed") {
    return NextResponse.json(
      { error: "The check-in window for this session has closed." },
      { status: 400 },
    );
  }

  // Server-side Haversine distance verification — user coordinates are NEVER persisted.
  let targetLat: number | null = typeof session.venue_lat === "number" ? session.venue_lat : null;
  let targetLng: number | null = typeof session.venue_lng === "number" ? session.venue_lng : null;
  let verifiedLevel: "venue" | "city" = "venue";
  let allowedRadius = VENUE_CHECKIN_RADIUS_METERS;

  if (targetLat === null || targetLng === null) {
    const cityPoint = session.city
      ? resolveCityCoordinates(session.city, session.country ?? undefined)
      : null;
    if (!cityPoint) {
      return NextResponse.json(
        { error: "This session does not have a verifiable venue location yet." },
        { status: 400 },
      );
    }
    targetLat = cityPoint.lat;
    targetLng = cityPoint.lng;
    verifiedLevel = "city";
    allowedRadius = CITY_FALLBACK_RADIUS_METERS;
  }

  const effectiveRadius = Math.min(allowedRadius, MAX_CHECKIN_RADIUS_METERS);
  const distanceMeters = haversineDistanceMeters(lat, lng, targetLat, targetLng);
  if (distanceMeters > effectiveRadius) {
    const distanceLabel =
      distanceMeters >= 1000
        ? `~${(distanceMeters / 1000).toFixed(1)} km`
        : `~${distanceMeters} m`;
    const limitLabel =
      effectiveRadius >= 1000 ? `${effectiveRadius / 1000} km` : `${effectiveRadius} m`;
    return NextResponse.json(
      {
        error: `You appear to be ${distanceLabel} away from the session spot (max ${limitLabel}). Check in once you arrive on-site!`,
        distanceMeters,
        maxRadiusMeters: effectiveRadius,
      },
      { status: 403 },
    );
  }

  let admin;
  try {
    admin = createSupabaseAdminClient();
  } catch {
    return NextResponse.json({ error: "Verification service unavailable." }, { status: 503 });
  }

  const { data: checkedInAt, error: verifyError } = await admin.rpc("verify_session_checkin", {
    target_session_id: sessionId,
    target_user_id: authData.user.id,
    verified_level: verifiedLevel,
  });

  if (verifyError) {
    return NextResponse.json({ error: "Could not record check-in right now." }, { status: 500 });
  }

  return NextResponse.json({
    verified: true,
    level: verifiedLevel,
    checkedInAt: typeof checkedInAt === "string" ? checkedInAt : new Date().toISOString(),
    distanceMeters,
  });
}
