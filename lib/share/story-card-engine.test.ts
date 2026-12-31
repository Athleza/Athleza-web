import { describe, expect, it } from "vitest";

import {
  buildStoryCtaDomain,
  buildStoryFilename,
  sanitizeCardText,
  wrapCanvasLines,
} from "./story-card-engine";

describe("Story Card Studio engine helpers", () => {
  it("sanitizes control characters and enforces max text length", () => {
    expect(sanitizeCardText("  Padel\n\r\t Match\x00  ", 40)).toBe("Padel Match");
    expect(sanitizeCardText("A".repeat(120), 20)).toHaveLength(20);
    expect(sanitizeCardText(null)).toBe("");
  });

  it("routes Toulouse story cards directly to athleza.com/toulouse", () => {
    expect(buildStoryCtaDomain("Toulouse")).toBe("athleza.com/toulouse");
    expect(buildStoryCtaDomain("Toulouse, France")).toBe("athleza.com/toulouse");
    expect(buildStoryCtaDomain("Paris")).toBe("athleza.com");
    expect(buildStoryCtaDomain("")).toBe("athleza.com");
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
