import { describe, expect, it } from "vitest";

import {
  CITY_FALLBACK_RADIUS_METERS,
  getCheckinWindowState,
  haversineDistanceMeters,
  isWorkoutStoryUnlocked,
  VENUE_CHECKIN_RADIUS_METERS,
} from "./checkin";

describe("GPS session check-in & verified story unlock", () => {
  it("computes accurate Haversine distance for Toulouse venues", () => {
    // Prairie des Filtres -> ~220m away along Garonne (should PASS venue check-in)
    const nearby = haversineDistanceMeters(43.5978, 1.4384, 43.5994, 1.4401);
    expect(nearby).toBeLessThan(VENUE_CHECKIN_RADIUS_METERS);

    // Prairie des Filtres -> Capitole center (~1.1km, fails exact venue, passes city fallback)
    const sameCity = haversineDistanceMeters(43.5978, 1.4384, 43.6045, 1.4442);
    expect(sameCity).toBeGreaterThan(VENUE_CHECKIN_RADIUS_METERS);
    expect(sameCity).toBeLessThan(CITY_FALLBACK_RADIUS_METERS);

    // Toulouse -> Paris (~588km, fails both)
    const remote = haversineDistanceMeters(43.5978, 1.4384, 48.8566, 2.3522);
    expect(remote).toBeGreaterThan(500_000);
  });

  it("enforces check-in window from 15m before start until 3h after end", () => {
    const start = new Date("2026-12-31T18:00:00Z");
    const iso = start.toISOString();

    expect(getCheckinWindowState(iso, 60, start.getTime() - 30 * 60_000)).toBe("too_early");
    expect(getCheckinWindowState(iso, 60, start.getTime() - 10 * 60_000)).toBe("open");
    expect(getCheckinWindowState(iso, 60, start.getTime() + 45 * 60_000)).toBe("open");
    expect(getCheckinWindowState(iso, 60, start.getTime() + 250 * 60_000)).toBe("closed");
  });

  it("keeps workout flex story locked until verified on-site AND session underway", () => {
    const start = new Date("2026-12-31T18:00:00Z");
    const iso = start.toISOString();

    // Not checked in -> locked even after session ends
    expect(
      isWorkoutStoryUnlocked({
        startsAtIso: iso,
        durationMinutes: 60,
        checkedInAt: null,
        nowMs: start.getTime() + 90 * 60_000,
      }),
    ).toBe(false);

    // Checked in early (before start) -> still locked until 15m into workout
    expect(
      isWorkoutStoryUnlocked({
        startsAtIso: iso,
        durationMinutes: 60,
        checkedInAt: new Date(start.getTime() - 5 * 60_000).toISOString(),
        nowMs: start.getTime() + 5 * 60_000,
      }),
    ).toBe(false);

    // Checked in AND 20m into / after workout -> UNLOCKED!
    expect(
      isWorkoutStoryUnlocked({
        startsAtIso: iso,
        durationMinutes: 60,
        checkedInAt: new Date(start.getTime() - 2 * 60_000).toISOString(),
        nowMs: start.getTime() + 20 * 60_000,
      }),
    ).toBe(true);
  });
});
