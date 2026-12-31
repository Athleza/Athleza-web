export const VENUE_CHECKIN_RADIUS_METERS = 500;
export const CITY_FALLBACK_RADIUS_METERS = 1_000;
export const MAX_CHECKIN_RADIUS_METERS = 1_000;
export const CHECKIN_EARLY_MINUTES = 15;
export const CHECKIN_LATE_AFTER_END_MINUTES = 180;
export const STORY_UNLOCK_AFTER_START_MINUTES = 15;
export const STORY_PROMPT_WINDOW_HOURS = 48;

const EARTH_RADIUS_METERS = 6_371_000;

export function haversineDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_METERS * c);
}

export type CheckinWindowState = "too_early" | "open" | "closed";

export function getCheckinWindowState(
  startsAtIso: string,
  durationMinutes: number,
  nowMs = Date.now(),
): CheckinWindowState {
  const startMs = Date.parse(startsAtIso);
  if (Number.isNaN(startMs)) return "closed";
  const safeDuration = Math.max(15, Math.min(480, durationMinutes || 60));
  const openAt = startMs - CHECKIN_EARLY_MINUTES * 60_000;
  const closeAt = startMs + (safeDuration + CHECKIN_LATE_AFTER_END_MINUTES) * 60_000;

  if (nowMs < openAt) return "too_early";
  if (nowMs > closeAt) return "closed";
  return "open";
}

/**
 * Unlocks the Verified Workout Flex / Match Score Story Card strictly after:
 * 1. The participant's on-site GPS check-in has been verified (`checkedInAt`), AND
 * 2. At least 15 minutes have elapsed since session start (or session ended).
 */
export function isWorkoutStoryUnlocked(params: {
  startsAtIso: string;
  durationMinutes: number;
  checkedInAt: string | null | undefined;
  nowMs?: number;
}): boolean {
  if (!params.checkedInAt) return false;
  const startMs = Date.parse(params.startsAtIso);
  if (Number.isNaN(startMs)) return false;
  const now = params.nowMs ?? Date.now();
  const minUnlockAt = startMs + Math.min(STORY_UNLOCK_AFTER_START_MINUTES, Math.max(5, params.durationMinutes)) * 60_000;
  return now >= minUnlockAt;
}

export function isWithinPostWorkoutPromptWindow(
  startsAtIso: string,
  durationMinutes: number,
  nowMs = Date.now(),
): boolean {
  const startMs = Date.parse(startsAtIso);
  if (Number.isNaN(startMs)) return false;
  const endMs = startMs + Math.max(15, durationMinutes || 60) * 60_000;
  const expiresAt = endMs + STORY_PROMPT_WINDOW_HOURS * 3_600_000;
  return nowMs <= expiresAt;
}
