import { APP_NAME } from "@/lib/site-config";

export type StoryCardMode = "session_complete" | "match_recap" | "looking_for_more";
export type StoryCardTheme = "scene" | "photo" | "sticker" | "dark";

export type StoryBackdropScene = {
  id: string;
  label: string;
  locationHint: string;
  src: string;
  sports: string[];
  cities?: string[];
};

export const STORY_BACKDROP_SCENES: StoryBackdropScene[] = [
  {
    id: "toulouse-garonne-run",
    label: "Garonne · Toulouse",
    locationHint: "Pont Neuf & Riverbank",
    src: "/images/story-backdrops/toulouse-garonne-run.jpg",
    sports: ["running", "jogging", "trail", "walking", "marathon", "athletics"],
    cities: ["toulouse", "blagnac", "colomiers", "balma"],
  },
  {
    id: "padel-court",
    label: "Padel Court",
    locationHint: "Glass Court Action",
    src: "/images/landing/padel.jpg",
    sports: ["padel", "tennis", "squash", "badminton", "pickleball", "table tennis"],
  },
  {
    id: "urban-foot5",
    label: "Urban Foot 5",
    locationHint: "Floodlit Turf Pitch",
    src: "/images/story-backdrops/urban-foot5.jpg",
    sports: ["football", "soccer", "futsal", "rugby", "basketball", "handball", "volleyball"],
  },
  {
    id: "cycling-canal",
    label: "Canal du Midi",
    locationHint: "Tree-Lined Cycling Path",
    src: "/images/story-backdrops/cycling-canal-midi.jpg",
    sports: ["cycling", "road cycling", "mountain biking", "gravel", "biking", "triathlon"],
  },
  {
    id: "swimming-pool",
    label: "Lap Pool",
    locationHint: "Shared Swim Lane",
    src: "/images/landing/swimming.jpg",
    sports: ["swimming", "water polo", "surfing", "kayaking", "rowing", "paddleboard"],
  },
  {
    id: "running-track",
    label: "Sunset Run",
    locationHint: "City Running Crew",
    src: "/images/landing/running.jpg",
    sports: ["running", "jogging", "athletics", "crossfit", "fitness", "gym"],
  },
  {
    id: "alpine-ski",
    label: "Alpine Peaks",
    locationHint: "Pyrénées & Mountains",
    src: "/images/landing/ski.jpg",
    sports: ["skiing", "ski", "snowboarding", "hiking", "climbing", "mountaineering", "trail"],
  },
  {
    id: "waterfront-squad",
    label: "Squad Energy",
    locationHint: "Outdoor Community",
    src: "/images/landing/community.jpg",
    sports: [],
  },
];

export const ATHLETE_TRAIT_PRESETS: string[] = [
  "PACE SETTER",
  "COURT DOMINATOR",
  "GAME CHANGER",
  "PURE DISCIPLINE",
  "UNSTOPPABLE",
  "CLUTCH PLAYER",
  "BUILT DIFFERENT",
  "IN THE ZONE",
  "PEAK FORM",
  "EARLY GRINDER",
  "SQUAD CAPTAIN",
  "ALL HEART",
];

export function pickDefaultAthleteTrait(sport: string, mode: StoryCardMode): string {
  if (mode === "looking_for_more") return "SQUAD CALL";
  if (mode === "match_recap") return "CLUTCH PLAYER";

  const s = sanitizeCardText(sport, 40).toLowerCase();
  if (/padel|tennis|squash|badminton|pickleball/.test(s)) return "COURT DOMINATOR";
  if (/run|jog|trail|marathon|athletic/.test(s)) return "PACE SETTER";
  if (/foot|soccer|futsal|basket|rugby|volley|handball/.test(s)) return "GAME CHANGER";
  if (/cycl|bike|velo|gravel|triathlon/.test(s)) return "UNSTOPPABLE";
  if (/swim|gym|fit|crossfit|yoga|pilates|box/.test(s)) return "PURE DISCIPLINE";
  if (/ski|snow|hike|climb|mount/.test(s)) return "PEAK FORM";
  return "IN THE ZONE";
}

export function pickSuggestedBackdrop(sport: string, city?: string): StoryBackdropScene {
  const s = sanitizeCardText(sport, 40).toLowerCase();
  const c = sanitizeCardText(city, 40).toLowerCase();

  // Prefer city + sport match first (e.g. Running in Toulouse -> Garonne Pont Neuf)
  if (c) {
    const citySportMatch = STORY_BACKDROP_SCENES.find(
      (scene) =>
        scene.cities?.some((item) => c.includes(item)) &&
        scene.sports.some((item) => s.includes(item) || item.includes(s)),
    );
    if (citySportMatch) return citySportMatch;
  }

  // Exact or substring sport match
  if (s) {
    const sportMatch = STORY_BACKDROP_SCENES.find((scene) =>
      scene.sports.some((item) => s.includes(item) || item.includes(s)),
    );
    if (sportMatch) return sportMatch;
  }

  // Default authentic outdoor crew backdrop
  return STORY_BACKDROP_SCENES[STORY_BACKDROP_SCENES.length - 1];
}

export type ParsedMatchScore = {
  teamAScores: string[];
  teamBScores: string[];
};

/**
 * Parses tennis/padel multi-set strings like "6-4 · 7-5" or single match scores
 * like "5-3" into crisp side-by-side tabular columns so numbers never jumble.
 */
export function parseMatchScoreRows(rawScore: string): ParsedMatchScore | null {
  const cleaned = sanitizeCardText(rawScore, 36);
  if (!cleaned) return null;

  const pairs = cleaned.match(/\d{1,2}\s*[-:]\s*\d{1,2}/g);
  if (!pairs || pairs.length === 0 || pairs.length > 5) return null;

  const teamAScores: string[] = [];
  const teamBScores: string[] = [];

  for (const pair of pairs) {
    const [a, b] = pair.split(/[-:]/).map((part) => part.trim());
    if (!a || !b) return null;
    teamAScores.push(a);
    teamBScores.push(b);
  }

  return { teamAScores, teamBScores };
}

export type StoryCardConfig = {
  mode: StoryCardMode;
  theme: StoryCardTheme;
  sport: string;
  title: string;
  location: string;
  city: string;
  dateLabel: string;
  durationMinutes: number;
  athletesCount: number;
  maxParticipants: number;
  teamA: string;
  teamB: string;
  score: string;
  vibeNote: string;
  athleteHandle: string;
  athleteTrait?: string;
  suggestedSceneId?: string;
  verifiedOnSite?: boolean;
};

export const STORY_WIDTH = 1080;
export const STORY_HEIGHT = 1920;

export function sanitizeCardText(raw: string | null | undefined, maxLen = 80): string {
  if (!raw) return "";
  return raw
    .replace(/[\x00-\x1f\x7f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

export function buildStoryFilename(mode: StoryCardMode, sport: string): string {
  const safeSport =
    sanitizeCardText(sport, 30)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "workout";
  const safeMode = mode.replace(/[^a-z_]/g, "");
  return `athleza-${safeSport}-${safeMode}-story.png`;
}

export function wrapCanvasLines(
  measureWidth: (text: string) => number,
  text: string,
  maxWidth: number,
  maxLines = 3,
): string[] {
  const cleaned = sanitizeCardText(text, 160);
  if (!cleaned) return [];
  const words = cleaned.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (measureWidth(candidate) <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        if (lines.length >= maxLines) break;
        current = word;
      } else {
        lines.push(word);
        if (lines.length >= maxLines) break;
        current = "";
      }
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }

  if (lines.length === maxLines && words.join(" ").length > lines.join(" ").length) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] = last.length > 2 ? `${last.slice(0, -1)}…` : `${last}…`;
  }

  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawBrandMark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save();
  ctx.shadowColor = "rgba(193, 238, 105, 0.42)";
  ctx.shadowBlur = 24;
  drawRoundedRect(ctx, x, y, size, size, size * 0.28);
  ctx.fillStyle = "#C1EE69";
  ctx.fill();
  ctx.shadowBlur = 0;

  // Signature Athleza pulse mark
  ctx.strokeStyle = "#07120A";
  ctx.lineWidth = Math.max(5, size * 0.11);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x + size * 0.19, y + size * 0.56);
  ctx.lineTo(x + size * 0.35, y + size * 0.56);
  ctx.lineTo(x + size * 0.45, y + size * 0.26);
  ctx.lineTo(x + size * 0.58, y + size * 0.74);
  ctx.lineTo(x + size * 0.69, y + size * 0.48);
  ctx.lineTo(x + size * 0.81, y + size * 0.48);
  ctx.stroke();
  ctx.restore();
}

function drawSpacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  baselineY: number,
  trackingPx: number,
) {
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((acc, w) => acc + w, 0) + Math.max(0, chars.length - 1) * trackingPx;
  let cursor = centerX - totalWidth / 2;
  for (let i = 0; i < chars.length; i += 1) {
    ctx.fillText(chars[i], cursor, baselineY);
    cursor += widths[i] + trackingPx;
  }
}

function measureSpacedTextWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  trackingPx: number,
): number {
  const chars = Array.from(text);
  const sum = chars.reduce((acc, ch) => acc + ctx.measureText(ch).width, 0);
  return sum + Math.max(0, chars.length - 1) * trackingPx;
}

function drawBigAthlezaSignature(ctx: CanvasRenderingContext2D, width: number, centerY: number) {
  const brandWord = APP_NAME.toUpperCase();
  const markSize = 82;
  const gap = 26;
  const tracking = 15;

  ctx.save();
  ctx.font = "900 72px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
  const wordWidth = measureSpacedTextWidth(ctx, brandWord, tracking);
  const totalW = markSize + gap + wordWidth;
  const startX = (width - totalW) / 2;

  drawBrandMark(ctx, startX, centerY - markSize / 2, markSize);

  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 4;

  const wordCenterX = startX + markSize + gap + wordWidth / 2;
  drawSpacedText(ctx, brandWord, wordCenterX, centerY + 26, tracking);
  ctx.restore();
}

function drawCoverPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const canvasRatio = width / height;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > canvasRatio) {
    sw = img.naturalHeight * canvasRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / canvasRatio;
    sy = (img.naturalHeight - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, width, height);
}

/**
 * Renders a crisp 1080x1920 (9:16) Strava-style Story Card onto a 2D canvas:
 * - Pure floating typography over the user's photo or auto-suggested real environment backdrop
 * - Positive athlete trait badge (never surveillance-style GPS text)
 * - Clean broadcast-aligned scoreboard for match recaps
 * - One bold, unmistakable ATHLEZA signature at bottom (no .com URL clutter)
 */
export function drawStoryCardToCanvas(
  ctx: CanvasRenderingContext2D,
  config: StoryCardConfig,
  backgroundPhoto: HTMLImageElement | null,
): void {
  const W = STORY_WIDTH;
  const H = STORY_HEIGHT;
  ctx.clearRect(0, 0, W, H);

  const sport = sanitizeCardText(config.sport, 36) || "Sport";
  const title = sanitizeCardText(config.title, 72) || `${sport} Session`;
  const location = sanitizeCardText(config.location, 72);
  const city = sanitizeCardText(config.city, 40);
  const dateLabel = sanitizeCardText(config.dateLabel, 48);
  const duration = Math.max(10, Math.min(600, Math.round(config.durationMinutes || 60)));
  const athletesCount = Math.max(1, Math.min(200, Math.round(config.athletesCount || 1)));
  const maxParticipants = Math.max(
    athletesCount,
    Math.min(200, Math.round(config.maxParticipants || athletesCount)),
  );
  const spotsLeft = Math.max(0, maxParticipants - athletesCount);
  const teamA = sanitizeCardText(config.teamA, 28) || "TEAM A";
  const teamB = sanitizeCardText(config.teamB, 28) || "TEAM B";
  const score = sanitizeCardText(config.score, 26) || "6-4 · 7-5";
  const vibeNote = sanitizeCardText(config.vibeNote, 96);
  const athleteTrait =
    sanitizeCardText(config.athleteTrait, 28).toUpperCase() ||
    pickDefaultAthleteTrait(sport, config.mode);

  const isSticker = config.theme === "sticker";
  const hasPhoto = (config.theme === "photo" || config.theme === "scene") && backgroundPhoto !== null;

  // 1. Background Layer
  if (hasPhoto && backgroundPhoto) {
    drawCoverPhoto(ctx, backgroundPhoto, W, H);

    // Light top scrim for crisp badge readability (leaves middle 60% completely open!)
    const topScrim = ctx.createLinearGradient(0, 0, 0, 420);
    topScrim.addColorStop(0, "rgba(2, 6, 23, 0.62)");
    topScrim.addColorStop(1, "rgba(2, 6, 23, 0)");
    ctx.fillStyle = topScrim;
    ctx.fillRect(0, 0, W, 420);

    // Smooth cinematic lower scrim so pure floating typography pops cleanly
    const bottomScrim = ctx.createLinearGradient(0, 860, 0, H);
    bottomScrim.addColorStop(0, "rgba(2, 6, 23, 0)");
    bottomScrim.addColorStop(0.45, "rgba(2, 6, 23, 0.68)");
    bottomScrim.addColorStop(1, "rgba(2, 6, 23, 0.94)");
    ctx.fillStyle = bottomScrim;
    ctx.fillRect(0, 860, W, H - 860);
  } else if (!isSticker) {
    // Sleek Athleza Dark Studio fallback
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, "#02061E");
    bgGrad.addColorStop(0.55, "#06112C");
    bgGrad.addColorStop(1, "#020617");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    const limeGlow = ctx.createRadialGradient(W * 0.82, H * 0.16, 40, W * 0.82, H * 0.16, 680);
    limeGlow.addColorStop(0, "rgba(193, 238, 105, 0.24)");
    limeGlow.addColorStop(0.5, "rgba(193, 238, 105, 0.06)");
    limeGlow.addColorStop(1, "rgba(193, 238, 105, 0)");
    ctx.fillStyle = limeGlow;
    ctx.fillRect(0, 0, W, H);
  }

  // 2. Top Floating Header: Positive Athlete Trait Badge + Sport Pill
  const padX = 76;
  ctx.save();
  ctx.font = "900 28px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
  const traitText = `✦  ${athleteTrait}`;
  const traitW = Math.min(560, ctx.measureText(traitText).width + 64);
  drawRoundedRect(ctx, padX, 118, traitW, 64, 32);
  ctx.fillStyle =
    config.mode === "looking_for_more" ? "#C1EE69" : "rgba(4, 8, 26, 0.62)";
  ctx.fill();
  ctx.strokeStyle = "rgba(193, 238, 105, 0.78)";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = config.mode === "looking_for_more" ? "#07120A" : "#C1EE69";
  ctx.textAlign = "center";
  ctx.fillText(traitText, padX + traitW / 2, 160, traitW - 36);

  // Sport Pill on Top-Right
  const sportText = sport.toUpperCase();
  ctx.font = "800 25px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
  const sportW = Math.min(340, ctx.measureText(sportText).width + 54);
  const sportX = W - padX - sportW;
  drawRoundedRect(ctx, sportX, 122, sportW, 56, 28);
  ctx.fillStyle = "rgba(4, 8, 26, 0.56)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  ctx.fillText(sportText, sportX + sportW / 2, 159, sportW - 28);
  ctx.restore();

  // 3. Lower Floating Strava-Style Graphic Stack
  const cardW = W - padX * 2;
  const brandCenterY = H - 155;

  if (config.mode === "match_recap") {
    // Clean Broadcast-Grade Match Scoreboard Floating at Lower Third
    const parsed = parseMatchScoreRows(score);
    const boardH = parsed ? 390 : 320;
    const boardY = brandCenterY - 125 - boardH;

    // Floating location + title above scoreboard
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 4;

    ctx.fillStyle = "#C1EE69";
    ctx.fillRect(padX, boardY - 142, 68, 6);
    ctx.font = "800 28px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
    const metaTop = [location || city, dateLabel].filter(Boolean).join("  ·  ").toUpperCase();
    ctx.fillText(metaTop || sport.toUpperCase(), padX + 86, boardY - 130, cardW - 86);

    ctx.font = "900 66px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
    ctx.fillStyle = "#FFFFFF";
    const titleLines = wrapCanvasLines((s) => ctx.measureText(s).width, title, cardW, 2);
    let ty = boardY - 48 - (titleLines.length - 1) * 74;
    for (const line of titleLines) {
      ctx.fillText(line, padX, ty, cardW);
      ty += 74;
    }
    ctx.restore();

    // Scoreboard Surface
    ctx.save();
    drawRoundedRect(ctx, padX, boardY, cardW, boardH, 36);
    ctx.fillStyle = "rgba(4, 8, 26, 0.82)";
    ctx.fill();
    ctx.strokeStyle = "rgba(193, 238, 105, 0.52)";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Header row inside scoreboard
    ctx.font = "800 24px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
    ctx.fillStyle = "#C1EE69";
    ctx.fillText("FINAL SCORE", padX + 40, boardY + 56);
    ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
    ctx.textAlign = "right";
    ctx.fillText(`${duration} MIN  ·  ${athletesCount} PLAYERS`, padX + cardW - 40, boardY + 56);
    ctx.textAlign = "left";

    if (parsed) {
      const setCount = parsed.teamAScores.length;
      const boxSize = setCount >= 4 ? 80 : 92;
      const boxGap = 16;
      const scoresBlockW = setCount * boxSize + (setCount - 1) * boxGap;
      const rowX = padX + 34;
      const rowW = cardW - 68;
      const rowH = 122;

      const drawTeamRow = (
        y: number,
        teamLabel: string,
        scores: string[],
        highlight: boolean,
      ) => {
        drawRoundedRect(ctx, rowX, y, rowW, rowH, 24);
        ctx.fillStyle = highlight
          ? "rgba(193, 238, 105, 0.16)"
          : "rgba(255, 255, 255, 0.06)";
        ctx.fill();
        ctx.strokeStyle = highlight
          ? "rgba(193, 238, 105, 0.5)"
          : "rgba(255, 255, 255, 0.14)";
        ctx.lineWidth = 2;
        ctx.stroke();

        // Status dot
        ctx.beginPath();
        ctx.arc(rowX + 34, y + rowH / 2, 10, 0, Math.PI * 2);
        ctx.fillStyle = highlight ? "#C1EE69" : "rgba(255, 255, 255, 0.35)";
        ctx.fill();

        // Team name
        const maxTeamW = rowW - scoresBlockW - 96;
        ctx.font = highlight
          ? "900 38px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif"
          : "700 36px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
        ctx.fillStyle = highlight ? "#FFFFFF" : "#CBD5E1";
        ctx.fillText(teamLabel.toUpperCase(), rowX + 62, y + rowH / 2 + 13, maxTeamW);

        // Crisp separated tabular score boxes
        const startScoreX = rowX + rowW - scoresBlockW - 18;
        scores.forEach((digit, idx) => {
          const bx = startScoreX + idx * (boxSize + boxGap);
          const by = y + (rowH - boxSize) / 2;
          drawRoundedRect(ctx, bx, by, boxSize, boxSize, 18);
          ctx.fillStyle = highlight ? "#C1EE69" : "rgba(255, 255, 255, 0.12)";
          ctx.fill();

          ctx.font = "900 50px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
          ctx.fillStyle = highlight ? "#07120A" : "#FFFFFF";
          ctx.textAlign = "center";
          ctx.fillText(digit, bx + boxSize / 2, by + boxSize / 2 + 18, boxSize - 12);
          ctx.textAlign = "left";
        });
      };

      drawTeamRow(boardY + 86, teamA, parsed.teamAScores, true);
      drawTeamRow(boardY + 228, teamB, parsed.teamBScores, false);
    } else {
      // Fallback single clean score line if user entered custom non-numeric score
      ctx.textAlign = "center";
      ctx.font = "700 32px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
      ctx.fillStyle = "#CBD5E1";
      ctx.fillText(`${teamA.toUpperCase()}  VS  ${teamB.toUpperCase()}`, W / 2, boardY + 134, cardW - 64);

      ctx.font = "900 92px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
      ctx.fillStyle = "#C1EE69";
      ctx.fillText(score, W / 2, boardY + 244, cardW - 64);
      ctx.textAlign = "left";
    }
    ctx.restore();
  } else {
    // Pure Strava-Style Floating Typography Stack (ZERO opaque dark boxes!)
    const metricsY = brandCenterY - 220;
    const dividerY = metricsY - 84;

    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.88)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 4;

    // Wrap title upwards cleanly above the hairline divider
    ctx.font = "900 82px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
    const titleLines = wrapCanvasLines((s) => ctx.measureText(s).width, title, cardW, 2);
    const hasVibe = Boolean(vibeNote);
    const vibeOffset = hasVibe ? 68 : 0;
    const titleBottomY = dividerY - 36 - vibeOffset;
    const titleTopY = titleBottomY - (titleLines.length - 1) * 94;

    // Lime accent bar + venue/date eyebrow
    const eyebrowY = titleTopY - 86;
    ctx.fillStyle = "#C1EE69";
    ctx.fillRect(padX, eyebrowY - 11, 68, 6);

    const eyebrowText = [location || city, dateLabel]
      .filter(Boolean)
      .join("  ·  ")
      .toUpperCase() || sport.toUpperCase();
    ctx.font = "800 30px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
    ctx.fillStyle = "#C1EE69";
    ctx.fillText(eyebrowText, padX + 86, eyebrowY, cardW - 86);

    // Bold Headline
    ctx.font = "900 82px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
    ctx.fillStyle = "#FFFFFF";
    let ty = titleTopY;
    for (const line of titleLines) {
      ctx.fillText(line, padX, ty, cardW);
      ty += 94;
    }

    // Optional personal vibe / pace note
    if (hasVibe) {
      ctx.font = "600 34px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
      ctx.fillStyle = "rgba(248, 250, 252, 0.92)";
      ctx.fillText(`“${vibeNote}”`, padX, dividerY - 34, cardW);
    }

    // Crisp hairline divider (Strava signature)
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(255, 255, 255, 0.32)";
    ctx.fillRect(padX, dividerY, cardW, 2.5);

    // 3 Pure Floating Metrics (Zero boxes — photo breathes right through!)
    ctx.shadowColor = "rgba(0, 0, 0, 0.88)";
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 4;

    const metrics =
      config.mode === "looking_for_more"
        ? [
            {
              label: "SPOTS OPEN",
              value: spotsLeft > 0 ? `${spotsLeft} LEFT` : "FULL",
              accent: true,
            },
            { label: "CONFIRMED", value: `${athletesCount}/${maxParticipants}`, accent: false },
            { label: "TIME", value: `${duration} MIN`, accent: false },
          ]
        : [
            { label: "TIME", value: `${duration} MIN`, accent: true },
            {
              label: "SQUAD",
              value: `${athletesCount} ${athletesCount === 1 ? "ATHLETE" : "PROS"}`,
              accent: false,
            },
            { label: "CITY", value: (city || location || sport).toUpperCase(), accent: false },
          ];

    const colW = cardW / 3;
    metrics.forEach((metric, index) => {
      const colX = padX + index * colW;
      ctx.font = "700 26px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
      ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
      ctx.fillText(metric.label, colX, metricsY, colW - 24);

      ctx.font = "900 58px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
      ctx.fillStyle = metric.accent ? "#C1EE69" : "#FFFFFF";
      ctx.fillText(metric.value, colX, metricsY + 68, colW - 24);
    });
    ctx.restore();
  }

  // 4. ONE Bold, Large, Unmistakable ATHLEZA Brand Signature (No .com!)
  drawBigAthlezaSignature(ctx, W, brandCenterY);
}

export async function exportStoryCardPng(
  config: StoryCardConfig,
  backgroundPhoto: HTMLImageElement | null,
): Promise<{ blob: Blob; file: File }> {
  const canvas = document.createElement("canvas");
  canvas.width = STORY_WIDTH;
  canvas.height = STORY_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas rendering is not supported in this browser.");
  }

  drawStoryCardToCanvas(ctx, config, backgroundPhoto);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error("Could not generate story card PNG."))),
      "image/png",
      1,
    );
  });

  canvas.width = 0;
  canvas.height = 0;

  const filename = buildStoryFilename(config.mode, config.sport);
  const file = new File([blob], filename, { type: "image/png" });
  return { blob, file };
}
