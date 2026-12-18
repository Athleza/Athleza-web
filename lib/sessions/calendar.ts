import { APP_NAME } from "@/lib/site-config";
import type { SportSessionRecord } from "@/lib/sessions/types";

function toIcsUtc(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

export function buildSessionIcsContent(
  session: Pick<
    SportSessionRecord,
    "id" | "title" | "sport" | "starts_at" | "duration_minutes" | "location_label" | "city" | "notes"
  >,
): string {
  const start = new Date(session.starts_at);
  const safeStart = Number.isNaN(start.getTime()) ? new Date() : start;
  const end = new Date(safeStart.getTime() + Math.max(15, session.duration_minutes) * 60_000);
  const locationParts = [session.location_label, session.city].filter(Boolean).join(", ");
  const descriptionParts = [
    `${APP_NAME} — ${session.sport}`,
    session.notes?.trim() ? session.notes.trim() : null,
  ]
    .filter(Boolean)
    .join("\n\n");

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${APP_NAME}//Sessions//EN`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${session.id}@spornest.com`,
    `DTSTAMP:${toIcsUtc(new Date())}`,
    `DTSTART:${toIcsUtc(safeStart)}`,
    `DTEND:${toIcsUtc(end)}`,
    `SUMMARY:${escapeIcsText(`${session.title} (${session.sport})`)}`,
    `LOCATION:${escapeIcsText(locationParts)}`,
    `DESCRIPTION:${escapeIcsText(descriptionParts)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return `${lines.join("\r\n")}\r\n`;
}

export function buildGoogleCalendarUrl(
  session: Pick<
    SportSessionRecord,
    "title" | "sport" | "starts_at" | "duration_minutes" | "location_label" | "city" | "notes"
  >,
): string {
  const start = new Date(session.starts_at);
  const safeStart = Number.isNaN(start.getTime()) ? new Date() : start;
  const end = new Date(safeStart.getTime() + Math.max(15, session.duration_minutes) * 60_000);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `${session.title} (${session.sport})`,
    dates: `${toIcsUtc(safeStart)}/${toIcsUtc(end)}`,
    location: [session.location_label, session.city].filter(Boolean).join(", "),
    details: `${APP_NAME}${session.notes ? ` — ${session.notes}` : ""}`,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function validateSessionInput(input: {
  title: string;
  sport: string;
  startsAt: string;
  durationMinutes: number;
  locationLabel: string;
  maxParticipants: number;
}): string | null {
  const title = input.title.trim();
  if (title.length < 3 || title.length > 100) {
    return "Title must be between 3 and 100 characters.";
  }
  if (!input.sport.trim()) {
    return "Select a sport.";
  }
  const date = new Date(input.startsAt);
  if (Number.isNaN(date.getTime()) || date.getTime() < Date.now() - 10 * 60_000) {
    return "Choose a valid upcoming date and time.";
  }
  if (!Number.isFinite(input.durationMinutes) || input.durationMinutes < 15 || input.durationMinutes > 480) {
    return "Duration must be between 15 and 480 minutes.";
  }
  const location = input.locationLabel.trim();
  if (location.length < 2 || location.length > 160) {
    return "Enter a park, court, gym, or meeting spot.";
  }
  if (!Number.isFinite(input.maxParticipants) || input.maxParticipants < 2 || input.maxParticipants > 100) {
    return "Capacity must be between 2 and 100 athletes.";
  }
  return null;
}
