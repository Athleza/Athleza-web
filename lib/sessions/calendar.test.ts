import { describe, expect, it } from "vitest";
import { approximateDistanceKm, resolveApproximateGeoPoint, resolveCityCoordinates } from "@/lib/geo/cities";
import { buildGoogleCalendarUrl, buildSessionIcsContent, validateSessionInput } from "./calendar";

describe("sessions calendar and validation", () => {
  it("builds valid ICS content and Google Calendar URL", () => {
    const sample = {
      id: "123e4567-e89b-12d3-a456-426614174000",
      title: "Morning Padel",
      sport: "Padel",
      starts_at: "2027-05-01T10:00:00.000Z",
      duration_minutes: 90,
      location_label: "Court 2, Paris",
      city: "Paris",
      notes: "Bring balls",
    };

    const ics = buildSessionIcsContent(sample);
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("SUMMARY:Morning Padel (Padel)");
    expect(ics).toContain("LOCATION:Court 2\\, Paris\\, Paris");
    expect(ics).toContain("END:VCALENDAR");

    const url = buildGoogleCalendarUrl(sample);
    expect(url).toContain("calendar.google.com/calendar/render");
    expect(url).toContain("Morning+Padel");
  });

  it("validates upcoming session timestamps and bounds", () => {
    const future = new Date(Date.now() + 3_600_000).toISOString();
    expect(
      validateSessionInput({
        title: "5K Run",
        sport: "Running",
        startsAt: future,
        durationMinutes: 60,
        locationLabel: "Parc Monceau",
        maxParticipants: 8,
      }),
    ).toBeNull();

    expect(
      validateSessionInput({
        title: "Hi",
        sport: "Running",
        startsAt: future,
        durationMinutes: 60,
        locationLabel: "Parc",
        maxParticipants: 8,
      }),
    ).not.toBeNull();
  });

  it("resolves privacy-safe approximate coordinates for known cities", () => {
    const paris = resolveCityCoordinates("Paris", "France");
    const lyon = resolveCityCoordinates("Lyon", "France");
    expect(paris).not.toBeNull();
    expect(lyon).not.toBeNull();
    if (paris && lyon) {
      expect(approximateDistanceKm(paris, lyon)).toBeGreaterThan(350);
    }

    const fuzzy = resolveApproximateGeoPoint({
      city: "Tehran",
      country: "Iran",
      seed: "group-1",
    });
    expect(fuzzy?.isApproximate).toBe(true);
  });
});
