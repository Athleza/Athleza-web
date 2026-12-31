import { NextResponse } from "next/server";

import { rejectIfSuspended } from "@/lib/safety/suspended";
import {
  isWithinPostWorkoutPromptWindow,
  isWorkoutStoryUnlocked,
} from "@/lib/sessions/checkin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export type ShareableVerifiedSession = {
  id: string;
  title: string;
  sport: string;
  location_label: string;
  city: string | null;
  starts_at: string;
  duration_minutes: number;
  max_participants: number;
  going_count: number;
  checked_in_at: string;
  checkin_verified_level: "venue" | "city";
};

export async function GET() {
  const supabase = await createServerSupabaseClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const suspendedResponse = await rejectIfSuspended(supabase);
  if (suspendedResponse) return suspendedResponse;

  const sinceIso = new Date(Date.now() - 72 * 3_600_000).toISOString();
  const { data: rsvpRows, error: rsvpError } = await supabase
    .from("session_rsvps")
    .select("session_id, checked_in_at, checkin_verified_level")
    .eq("user_id", authData.user.id)
    .eq("status", "going")
    .not("checked_in_at", "is", null)
    .gte("checked_in_at", sinceIso)
    .order("checked_in_at", { ascending: false })
    .limit(6);

  if (rsvpError) {
    // Gracefully return empty if GPS check-in migration is not yet applied.
    if (rsvpError.code === "42703") {
      return NextResponse.json({ sessions: [] });
    }
    return NextResponse.json({ error: "Could not load verified sessions." }, { status: 500 });
  }

  if (!rsvpRows || rsvpRows.length === 0) {
    return NextResponse.json({ sessions: [] });
  }

  const sessionIds = rsvpRows.map((row) => row.session_id);
  const [{ data: sessions }, { data: allRsvps }] = await Promise.all([
    supabase
      .from("sport_sessions")
      .select("id, title, sport, location_label, city, starts_at, duration_minutes, max_participants, status")
      .in("id", sessionIds)
      .eq("status", "scheduled"),
    supabase
      .from("session_rsvps")
      .select("session_id, status")
      .in("session_id", sessionIds)
      .eq("status", "going"),
  ]);

  const countBySession = new Map<string, number>();
  for (const r of allRsvps ?? []) {
    countBySession.set(r.session_id, (countBySession.get(r.session_id) ?? 0) + 1);
  }

  const rsvpBySession = new Map(rsvpRows.map((r) => [r.session_id, r]));
  const shareable: ShareableVerifiedSession[] = [];

  for (const session of sessions ?? []) {
    const myRsvp = rsvpBySession.get(session.id);
    if (!myRsvp?.checked_in_at) continue;

    if (
      isWorkoutStoryUnlocked({
        startsAtIso: session.starts_at,
        durationMinutes: session.duration_minutes,
        checkedInAt: myRsvp.checked_in_at,
      }) &&
      isWithinPostWorkoutPromptWindow(session.starts_at, session.duration_minutes)
    ) {
      shareable.push({
        id: session.id,
        title: session.title,
        sport: session.sport,
        location_label: session.location_label,
        city: session.city ?? null,
        starts_at: session.starts_at,
        duration_minutes: session.duration_minutes,
        max_participants: session.max_participants,
        going_count: countBySession.get(session.id) ?? 1,
        checked_in_at: myRsvp.checked_in_at,
        checkin_verified_level:
          myRsvp.checkin_verified_level === "city" ? "city" : "venue",
      });
    }
  }

  return NextResponse.json({ sessions: shareable });
}
