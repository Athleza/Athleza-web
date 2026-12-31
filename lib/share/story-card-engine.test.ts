import { describe, expect, it } from "vitest";

import {
  buildStoryFilename,
  parseMatchScoreRows,
  pickDefaultAthleteTrait,
  pickSuggestedBackdrop,
  sanitizeCardText,
  wrapCanvasLines,
} from "./story-card-engine";

describe("Story Card Studio engine helpers", () => {
  it("sanitizes control characters and enforces max text length", () => {
    expect(sanitizeCardText("  Padel\n\r\t Match\x00  ", 40)).toBe("Padel Match");
    expect(sanitizeCardText("A".repeat(120), 20)).toHaveLength(20);
    expect(sanitizeCardText(null)).toBe("");
  });

  it("picks positive sport-matched athlete traits without surveillance wording", () => {
    expect(pickDefaultAthleteTrait("Padel", "session_complete")).toBe("COURT DOMINATOR");
    expect(pickDefaultAthleteTrait("Running", "session_complete")).toBe("PACE SETTER");
    expect(pickDefaultAthleteTrait("Football", "session_complete")).toBe("GAME CHANGER");
    expect(pickDefaultAthleteTrait("Padel", "match_recap")).toBe("CLUTCH PLAYER");
    expect(pickDefaultAthleteTrait("Running", "session_complete")).not.toContain("GPS");
  });

  it("suggests photorealistic sport and city-matched backdrops", () => {
    expect(pickSuggestedBackdrop("Running", "Toulouse").id).toBe("toulouse-garonne-run");
    expect(pickSuggestedBackdrop("Padel", "Toulouse").id).toBe("padel-court");
    expect(pickSuggestedBackdrop("Football", "Toulouse").id).toBe("urban-foot5");
    expect(pickSuggestedBackdrop("Cycling", "Toulouse").id).toBe("cycling-canal");
    expect(pickSuggestedBackdrop("Swimming", "Paris").id).toBe("swimming-pool");
  });

  it("parses multi-set and single match scores cleanly into aligned rows", () => {
    expect(parseMatchScoreRows("6-4 · 7-5")).toEqual({
      teamAScores: ["6", "7"],
      teamBScores: ["4", "5"],
    });
    expect(parseMatchScoreRows("5-3")).toEqual({
      teamAScores: ["5"],
      teamBScores: ["3"],
    });
    expect(parseMatchScoreRows("Victory!")).toBeNull();
  });

  it("produces safe, clean PNG filenames for all story modes", () => {
    expect(buildStoryFilename("session_complete", "Padel & Tennis!")).toBe(
      "athleza-padel-tennis-session_complete-story.png",
    );
    expect(buildStoryFilename("match_recap", "../evil")).toBe(
      "athleza-evil-match_recap-story.png",
    );
    expect(buildStoryFilename("looking_for_more", "")).toBe(
      "athleza-workout-looking_for_more-story.png",
    );
  });

  it("wraps long headlines cleanly within maxLines with ellipsis", () => {
    const fakeMeasure = (text: string) => text.length * 10;
    const lines = wrapCanvasLines(
      fakeMeasure,
      "Morning 5K Run along the Garonne River and Prairie des Filtres",
      180,
      2,
    );
    expect(lines.length).toBe(2);
    expect(lines[1].endsWith("…")).toBe(true);
  });
});
