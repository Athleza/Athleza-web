import { APP_NAME } from "@/lib/site-config";

export type StoryCardMode = "session_complete" | "match_recap" | "looking_for_more";
export type StoryCardTheme = "dark" | "photo" | "sticker";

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

export function buildStoryCtaDomain(city: string): string {
  const normalized = sanitizeCardText(city, 60).toLowerCase();
  if (normalized === "toulouse" || normalized.includes("toulouse")) {
    return "athleza.com/toulouse";
  }
  return "athleza.com";
}

export function buildStoryFilename(mode: StoryCardMode, sport: string): string {
  const safeSport = sanitizeCardText(sport, 30)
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
  drawRoundedRect(ctx, x, y, size, size, size * 0.28);
  ctx.fillStyle = "#C1EE69";
  ctx.fill();

  // Crisp pulse/bolt glyph inside brand badge
  ctx.strokeStyle = "#07120A";
  ctx.lineWidth = Math.max(4, size * 0.11);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x + size * 0.2, y + size * 0.56);
  ctx.lineTo(x + size * 0.36, y + size * 0.56);
  ctx.lineTo(x + size * 0.46, y + size * 0.28);
  ctx.lineTo(x + size * 0.58, y + size * 0.72);
  ctx.lineTo(x + size * 0.68, y + size * 0.48);
  ctx.lineTo(x + size * 0.8, y + size * 0.48);
  ctx.stroke();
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
 * Renders a crisp 1080x1920 (9:16) Instagram Story card onto the given 2D canvas.
 * Supports Athleza Dark, Photo Overlay (Strava-style), and Transparent PNG Sticker modes.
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
  const maxParticipants = Math.max(athletesCount, Math.min(200, Math.round(config.maxParticipants || athletesCount)));
  const spotsLeft = Math.max(0, maxParticipants - athletesCount);
  const teamA = sanitizeCardText(config.teamA, 28) || "TEAM A";
  const teamB = sanitizeCardText(config.teamB, 28) || "TEAM B";
  const score = sanitizeCardText(config.score, 26) || "6-4 · 7-5";
  const vibeNote = sanitizeCardText(config.vibeNote, 96);
  const athleteHandle = sanitizeCardText(config.athleteHandle, 36);
  const ctaDomain = buildStoryCtaDomain(city || location);

  const isSticker = config.theme === "sticker";
  const hasPhoto = config.theme === "photo" && backgroundPhoto !== null;

  // 1. Background layer
  if (hasPhoto && backgroundPhoto) {
    drawCoverPhoto(ctx, backgroundPhoto, W, H);
    // Rich cinematic top + bottom readability scrims
    const topScrim = ctx.createLinearGradient(0, 0, 0, 520);
    topScrim.addColorStop(0, "rgba(2, 6, 23, 0.78)");
    topScrim.addColorStop(1, "rgba(2, 6, 23, 0)");
    ctx.fillStyle = topScrim;
    ctx.fillRect(0, 0, W, 520);

    const bottomScrim = ctx.createLinearGradient(0, 760, 0, H);
    bottomScrim.addColorStop(0, "rgba(2, 6, 23, 0)");
    bottomScrim.addColorStop(0.42, "rgba(2, 6, 23, 0.72)");
    bottomScrim.addColorStop(1, "rgba(2, 6, 23, 0.96)");
    ctx.fillStyle = bottomScrim;
    ctx.fillRect(0, 760, W, H - 760);
  } else if (!isSticker) {
    // Signature Athleza Dark Studio background
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, "#02061E");
    bgGrad.addColorStop(0.55, "#06112C");
    bgGrad.addColorStop(1, "#020617");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle neon lime atmospheric glow
    const limeGlow = ctx.createRadialGradient(W * 0.82, H * 0.16, 40, W * 0.82, H * 0.16, 680);
    limeGlow.addColorStop(0, "rgba(193, 238, 105, 0.24)");
    limeGlow.addColorStop(0.5, "rgba(193, 238, 105, 0.06)");
    limeGlow.addColorStop(1, "rgba(193, 238, 105, 0)");
    ctx.fillStyle = limeGlow;
    ctx.fillRect(0, 0, W, H);

    const cyanGlow = ctx.createRadialGradient(W * 0.15, H * 0.82, 40, W * 0.15, H * 0.82, 620);
    cyanGlow.addColorStop(0, "rgba(56, 189, 248, 0.16)");
    cyanGlow.addColorStop(1, "rgba(56, 189, 248, 0)");
    ctx.fillStyle = cyanGlow;
    ctx.fillRect(0, 0, W, H);

    // Subtle athletic track grid lines
    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.045)";
    ctx.lineWidth = 2;
    for (let x = 90; x < W; x += 180) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 120; y < H; y += 180) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Top Brand Header
  const padX = 78;
  drawBrandMark(ctx, padX, 118, 66);

  ctx.save();
  ctx.font = "800 42px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
  ctx.fillStyle = "#FFFFFF";
  if (isSticker) {
    ctx.shadowColor = "rgba(0,0,0,0.65)";
    ctx.shadowBlur = 16;
  }
  ctx.fillText(APP_NAME.toUpperCase(), padX + 86, 166);

  // Top-right mode pill
  const topPillText =
    config.mode === "match_recap"
      ? config.verifiedOnSite
        ? `✓ VERIFIED MATCH · ${sport.toUpperCase()}`
        : `MATCH RECAP · ${sport.toUpperCase()}`
      : config.mode === "looking_for_more"
        ? spotsLeft > 0
          ? `${spotsLeft} ${spotsLeft === 1 ? "SPOT" : "SPOTS"} LEFT`
          : "SQUAD FULL"
        : config.verifiedOnSite
          ? `✓ GPS VERIFIED · ${sport.toUpperCase()}`
          : `TRAINED TOGETHER · ${sport.toUpperCase()}`;

  ctx.font = "800 24px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
  const pillW = Math.min(480, ctx.measureText(topPillText).width + 52);
  const pillX = W - padX - pillW;
  drawRoundedRect(ctx, pillX, 124, pillW, 54, 27);
  ctx.fillStyle = config.mode === "looking_for_more" ? "#C1EE69" : "rgba(193, 238, 105, 0.18)";
  ctx.fill();
  ctx.strokeStyle = "rgba(193, 238, 105, 0.65)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = config.mode === "looking_for_more" ? "#07120A" : "#C1EE69";
  ctx.textAlign = "center";
  ctx.fillText(topPillText, pillX + pillW / 2, 160, pillW - 28);
  ctx.restore();

  // 3. Center / Lower Hero Card Layout
  const cardTop = hasPhoto ? 960 : isSticker ? 540 : 490;
  const cardW = W - padX * 2;

  ctx.save();
  if (isSticker) {
    ctx.shadowColor = "rgba(0, 0, 0, 0.72)";
    ctx.shadowBlur = 22;
  }

  // Eyebrow location / date line
  const eyebrow = [city.toUpperCase(), dateLabel.toUpperCase()].filter(Boolean).join("  ·  ") || "ATHLEZA COMMUNITY";
  ctx.font = "700 28px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
  ctx.fillStyle = "#C1EE69";
  ctx.fillText(eyebrow, padX, cardTop, cardW);

  // Main Headline (wrapped cleanly up to 3 lines)
  ctx.font = "900 78px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
  ctx.fillStyle = "#FFFFFF";
  const titleLines = wrapCanvasLines((s) => ctx.measureText(s).width, title, cardW, 3);
  let cursorY = cardTop + 88;
  for (const line of titleLines) {
    ctx.fillText(line, padX, cursorY, cardW);
    cursorY += 92;
  }
  ctx.restore();

  // 4. Mode-Specific Highlight Block
  const blockY = cursorY + 28;

  if (config.mode === "match_recap") {
    // Pro Championship Scoreboard Box
    const boxH = 290;
    ctx.save();
    drawRoundedRect(ctx, padX, blockY, cardW, boxH, 36);
    ctx.fillStyle = isSticker ? "rgba(4, 8, 26, 0.76)" : "rgba(255, 255, 255, 0.08)";
    ctx.fill();
    ctx.strokeStyle = "rgba(193, 238, 105, 0.45)";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Teams row
    ctx.font = "700 30px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
    ctx.fillStyle = "#CBD5E1";
    ctx.textAlign = "center";
    ctx.fillText(`${teamA.toUpperCase()}   VS   ${teamB.toUpperCase()}`, W / 2, blockY + 78, cardW - 64);

    // Big Electric Lime Score
    ctx.font = "900 112px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
    ctx.fillStyle = "#C1EE69";
    ctx.fillText(score, W / 2, blockY + 204, cardW - 64);

    // Sub meta
    ctx.font = "600 26px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
    ctx.fillStyle = "#94A3B8";
    ctx.fillText(`${duration} MIN  ·  ${athletesCount} ATHLETES`, W / 2, blockY + 258, cardW - 64);
    ctx.restore();
  } else if (config.mode === "looking_for_more") {
    // High-converting Recruitment Card Block
    const boxH = 270;
    ctx.save();
    drawRoundedRect(ctx, padX, blockY, cardW, boxH, 36);
    ctx.fillStyle = isSticker ? "rgba(4, 8, 26, 0.8)" : "rgba(193, 238, 105, 0.12)";
    ctx.fill();
    ctx.strokeStyle = "#C1EE69";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.font = "900 72px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
    ctx.fillStyle = "#C1EE69";
    ctx.fillText(
      spotsLeft > 0
        ? `${athletesCount} / ${maxParticipants} IN · ${spotsLeft} OPEN`
        : `${athletesCount} / ${maxParticipants} CONFIRMED`,
      padX + 44,
      blockY + 114,
      cardW - 88,
    );

    ctx.font = "700 32px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(
      location || city || "Local Sports Meetup",
      padX + 44,
      blockY + 180,
      cardW - 88,
    );

    ctx.font = "600 28px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
    ctx.fillStyle = "#CBD5E1";
    ctx.fillText(
      `${sport} · ${duration} min · Free on ${APP_NAME}`,
      padX + 44,
      blockY + 232,
      cardW - 88,
    );
    ctx.restore();
  } else {
    // Post-Session Strava-style 3-Metric Glass Grid
    const gap = 22;
    const cellW = (cardW - gap * 2) / 3;
    const cellH = 200;
    const stats = [
      { label: "SPORT", value: sport.toUpperCase() },
      { label: "DURATION", value: `${duration} MIN` },
      { label: "SQUAD", value: `${athletesCount} ${athletesCount === 1 ? "PRO" : "ATHLETES"}` },
    ];

    stats.forEach((stat, index) => {
      const x = padX + index * (cellW + gap);
      ctx.save();
      drawRoundedRect(ctx, x, blockY, cellW, cellH, 30);
      ctx.fillStyle = isSticker ? "rgba(4, 8, 26, 0.76)" : "rgba(255, 255, 255, 0.09)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font = "700 24px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
      ctx.fillStyle = "#94A3B8";
      ctx.fillText(stat.label, x + 28, blockY + 64, cellW - 56);

      ctx.font = "900 44px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
      ctx.fillStyle = index === 1 ? "#C1EE69" : "#FFFFFF";
      ctx.fillText(stat.value, x + 28, blockY + 144, cellW - 56);
      ctx.restore();
    });
  }

  // 5. Optional Location & Personal Vibe Quote
  const afterBlockY = blockY + (config.mode === "session_complete" ? 248 : 326);
  ctx.save();
  if (isSticker) {
    ctx.shadowColor = "rgba(0, 0, 0, 0.75)";
    ctx.shadowBlur = 16;
  }
  if (location && config.mode !== "looking_for_more") {
    ctx.font = "700 32px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
    ctx.fillStyle = "#E2E8F0";
    ctx.fillText(`📍 ${location}`, padX, afterBlockY, cardW);
  }
  if (vibeNote) {
    ctx.font = "600 34px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
    ctx.fillStyle = "#F8FAFC";
    const quoteLines = wrapCanvasLines(
      (s) => ctx.measureText(s).width,
      `“${vibeNote}”`,
      cardW,
      2,
    );
    let qy = afterBlockY + (location && config.mode !== "looking_for_more" ? 58 : 0);
    for (const qLine of quoteLines) {
      ctx.fillText(qLine, padX, qy, cardW);
      qy += 46;
    }
  }
  ctx.restore();

  // 6. Viral Footer CTA Strip (drives Instagram Story viewers straight to athleza.com!)
  const footerY = H - 220;
  ctx.save();
  drawRoundedRect(ctx, padX, footerY, cardW, 124, 34);
  ctx.fillStyle = isSticker ? "rgba(4, 8, 26, 0.85)" : "rgba(193, 238, 105, 0.14)";
  ctx.fill();
  ctx.strokeStyle = "rgba(193, 238, 105, 0.5)";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.font = "900 38px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
  ctx.fillStyle = "#C1EE69";
  ctx.fillText(ctaDomain, padX + 40, footerY + 58, cardW - 260);

  ctx.font = "600 26px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
  ctx.fillStyle = "#E2E8F0";
  const footerSub = athleteHandle
    ? `${athleteHandle}  ·  @athleza.team`
    : "Find local sports partners · @athleza.team";
  ctx.fillText(footerSub, padX + 40, footerY + 98, cardW - 260);

  // Right neon pill CTA
  const badgeW = 200;
  drawRoundedRect(ctx, padX + cardW - badgeW - 24, footerY + 28, badgeW, 68, 34);
  ctx.fillStyle = "#C1EE69";
  ctx.fill();
  ctx.font = "900 28px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
  ctx.fillStyle = "#07120A";
  ctx.textAlign = "center";
  ctx.fillText(
    config.mode === "looking_for_more" ? "JOIN →" : "FREE",
    padX + cardW - badgeW / 2 - 24,
    footerY + 72,
  );
  ctx.restore();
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

  const filename = buildStoryFilename(config.mode, config.sport);
  const file = new File([blob], filename, { type: "image/png" });
  return { blob, file };
}
