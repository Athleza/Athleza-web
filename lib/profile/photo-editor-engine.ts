export type PhotoAdjustments = {
  exposure: number; // -100..100
  brightness: number; // -100..100
  contrast: number; // -100..100
  highlights: number; // -100..100
  shadows: number; // -100..100
  saturation: number; // -100..100
  vibrance: number; // -100..100
  warmth: number; // -100..100
  tint: number; // -100..100
  fade: number; // 0..100
  sharpness: number; // 0..100
  vignette: number; // -100..100
  grain: number; // 0..100
};

export type RingStyleId = "none" | "lime" | "neon" | "midnight" | "gold" | "white";

export type PhotoFilterPreset = {
  id: string;
  label: string;
  adjustments: PhotoAdjustments;
};

export const DEFAULT_ADJUSTMENTS: PhotoAdjustments = {
  exposure: 0,
  brightness: 0,
  contrast: 0,
  highlights: 0,
  shadows: 0,
  saturation: 0,
  vibrance: 0,
  warmth: 0,
  tint: 0,
  fade: 0,
  sharpness: 0,
  vignette: 0,
  grain: 0,
};

function preset(
  id: string,
  label: string,
  overrides: Partial<PhotoAdjustments>,
): PhotoFilterPreset {
  return {
    id,
    label,
    adjustments: { ...DEFAULT_ADJUSTMENTS, ...overrides },
  };
}

export const PHOTO_FILTER_PRESETS: PhotoFilterPreset[] = [
  preset("original", "Original", {}),
  preset("auto", "Auto", {
    exposure: 8,
    contrast: 16,
    shadows: 14,
    highlights: -10,
    vibrance: 20,
    sharpness: 22,
  }),
  preset("athleza", "Athleza", {
    exposure: 6,
    contrast: 22,
    highlights: -8,
    shadows: 18,
    saturation: 10,
    vibrance: 26,
    warmth: -4,
    sharpness: 30,
    vignette: 14,
  }),
  preset("golden", "Golden", {
    exposure: 10,
    contrast: 12,
    highlights: -6,
    shadows: 12,
    saturation: 14,
    vibrance: 18,
    warmth: 34,
    tint: 6,
    vignette: 12,
  }),
  preset("alpine", "Alpine", {
    exposure: 8,
    contrast: 18,
    highlights: 8,
    shadows: 10,
    saturation: -8,
    vibrance: 14,
    warmth: -28,
    tint: -6,
    sharpness: 26,
  }),
  preset("vivid", "Vivid", {
    exposure: 4,
    contrast: 20,
    saturation: 32,
    vibrance: 30,
    sharpness: 18,
  }),
  preset("studio", "Studio", {
    exposure: 6,
    brightness: 4,
    contrast: 14,
    highlights: -14,
    shadows: 20,
    vibrance: 10,
    warmth: 8,
    sharpness: 15,
    vignette: 22,
  }),
  preset("matte", "Matte", {
    contrast: 8,
    shadows: 16,
    saturation: -14,
    warmth: 10,
    fade: 28,
    grain: 14,
  }),
  preset("moody", "Moody", {
    exposure: -10,
    contrast: 28,
    highlights: -18,
    shadows: -12,
    saturation: -22,
    warmth: -12,
    vignette: 36,
    sharpness: 18,
  }),
  preset("vintage", "Vintage", {
    exposure: 4,
    contrast: -8,
    saturation: -24,
    warmth: 28,
    tint: 10,
    fade: 32,
    vignette: 24,
    grain: 28,
  }),
  preset("noir", "Noir", {
    contrast: 36,
    highlights: 10,
    shadows: -18,
    saturation: -100,
    sharpness: 26,
    vignette: 32,
    grain: 16,
  }),
  preset("silver", "Silver", {
    exposure: 8,
    contrast: 12,
    shadows: 16,
    saturation: -100,
    fade: 14,
    sharpness: 12,
  }),
];

export const MAX_AVATAR_INPUT_BYTES = 50 * 1024 * 1024;
export const MAX_SOURCE_DIMENSION = 16_000;
export const WORKING_MAX_DIMENSION = 1600;
export const THUMB_MAX_DIMENSION = 180;

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return value < min ? min : value > max ? max : value;
}

export function clampByte(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return value <= 0 ? 0 : value >= 255 ? 255 : Math.round(value);
}

export function blendAdjustments(
  target: PhotoAdjustments,
  intensityPercent: number,
): PhotoAdjustments {
  const ratio = clamp(intensityPercent, 0, 100) / 100;
  const scale = (value: number) => Math.round(value * ratio) || 0;
  return {
    exposure: scale(target.exposure),
    brightness: scale(target.brightness),
    contrast: scale(target.contrast),
    highlights: scale(target.highlights),
    shadows: scale(target.shadows),
    saturation: scale(target.saturation),
    vibrance: scale(target.vibrance),
    warmth: scale(target.warmth),
    tint: scale(target.tint),
    fade: scale(target.fade),
    sharpness: scale(target.sharpness),
    vignette: scale(target.vignette),
    grain: scale(target.grain),
  };
}

export function hasAnyAdjustment(adj: PhotoAdjustments): boolean {
  return (
    adj.exposure !== 0 ||
    adj.brightness !== 0 ||
    adj.contrast !== 0 ||
    adj.highlights !== 0 ||
    adj.shadows !== 0 ||
    adj.saturation !== 0 ||
    adj.vibrance !== 0 ||
    adj.warmth !== 0 ||
    adj.tint !== 0 ||
    adj.fade !== 0 ||
    adj.sharpness !== 0 ||
    adj.vignette !== 0 ||
    adj.grain !== 0
  );
}

/**
 * Fast 60fps CSS filter approximation for interactive panning/zooming.
 * Exact highlights/shadows/vibrance/sharpness/grain/vignette are baked
 * pixel-by-pixel into the exported canvas image on save.
 */
export function buildPreviewCssFilter(adj: PhotoAdjustments): string {
  const expGain = Math.pow(2, adj.exposure / 135);
  const brightPct = clamp(
    Math.round((100 + adj.brightness * 0.65 + adj.shadows * 0.12 - adj.highlights * 0.06) * expGain),
    25,
    240,
  );
  const contrastPct = clamp(
    Math.round(100 + adj.contrast * 0.7 - adj.fade * 0.25 + adj.sharpness * 0.12),
    35,
    220,
  );
  const satPct = clamp(
    Math.round(100 + adj.saturation + adj.vibrance * 0.55),
    0,
    240,
  );

  const parts = [
    `brightness(${brightPct}%)`,
    `contrast(${contrastPct}%)`,
    `saturate(${satPct}%)`,
  ];

  if (adj.warmth > 0) {
    parts.push(`sepia(${Math.round(adj.warmth * 0.42)}%)`);
  }
  const hueDeg = Math.round(adj.tint * 0.35 - (adj.warmth < 0 ? Math.abs(adj.warmth) * 0.28 : 0));
  if (hueDeg !== 0) {
    parts.push(`hue-rotate(${hueDeg}deg)`);
  }

  return parts.join(" ");
}

/**
 * Inspects real magic bytes of an image header to block SVG/HTML/script
 * payloads or renamed non-image files before loading into the editor.
 */
export function detectSafeImageSignature(bytes: Uint8Array): string | null {
  if (bytes.length < 12) return null;

  // Reject XML / SVG / HTML markers anywhere in the leading bytes.
  const headAscii = String.fromCharCode(...bytes.slice(0, Math.min(bytes.length, 64))).trimStart().toLowerCase();
  if (
    headAscii.startsWith("<svg") ||
    headAscii.startsWith("<?xml") ||
    headAscii.startsWith("<!doctype") ||
    headAscii.startsWith("<html") ||
    headAscii.startsWith("<script")
  ) {
    return null;
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  // WebP: RIFF .... WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  // GIF87a / GIF89a
  if (
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  ) {
    return "image/gif";
  }

  // HEIC / HEIF / AVIF: ISO Base Media box "ftyp" at offset 4..7
  if (
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70
  ) {
    const heicBrands = new Set([
      "heic",
      "heix",
      "hevc",
      "hevx",
      "heim",
      "heis",
      "hevm",
      "hevs",
      "heif",
      "mif1",
      "msf1",
    ]);
    const avifBrands = new Set(["avif", "avis"]);

    const majorBrand = String.fromCharCode(
      bytes[8],
      bytes[9],
      bytes[10],
      bytes[11],
    ).toLowerCase();
    if (avifBrands.has(majorBrand)) return "image/avif";
    if (heicBrands.has(majorBrand)) return "image/heic";

    // Inspect compatible brands starting at offset 16 (4-byte tags within ftyp box)
    const boxSize = Math.min(
      bytes.length,
      ((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0 || bytes.length,
    );
    for (let offset = 16; offset + 4 <= boxSize; offset += 4) {
      const compat = String.fromCharCode(
        bytes[offset],
        bytes[offset + 1],
        bytes[offset + 2],
        bytes[offset + 3],
      ).toLowerCase();
      if (avifBrands.has(compat)) return "image/avif";
      if (heicBrands.has(compat)) return "image/heic";
    }
  }

  return null;
}

export async function validateAvatarImageFile(
  file: File,
): Promise<{ ok: true; detectedType: string } | { ok: false; error: string }> {
  if (file.size <= 0) {
    return { ok: false, error: "Selected image file is empty." };
  }
  if (file.size > MAX_AVATAR_INPUT_BYTES) {
    return { ok: false, error: "Selected photo must be smaller than 50 MB." };
  }
  if (file.type === "image/svg+xml" || /\.svgz?$/i.test(file.name)) {
    return { ok: false, error: "SVG images are not supported for profile photos." };
  }

  const headerSlice = file.slice(0, 64);
  const buffer = await headerSlice.arrayBuffer();
  const detectedType = detectSafeImageSignature(new Uint8Array(buffer));
  if (!detectedType) {
    return {
      ok: false,
      error: "Please choose a valid JPEG, PNG, WebP, GIF, or HEIC photo.",
    };
  }

  return { ok: true, detectedType };
}

/**
 * Pixel-accurate Lightroom-style tone & color pipeline operating on RGBA buffer.
 */
export function applyPixelPipeline(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  adj: PhotoAdjustments,
): void {
  const exposureGain = Math.pow(2, adj.exposure / 110);
  const brightnessOffset = adj.brightness * 1.15;
  const contrastFactor = Math.max(0.15, 1 + adj.contrast / 100);
  const satFactor = Math.max(0, 1 + adj.saturation / 100);
  const vibranceStrength = adj.vibrance / 100;
  const highlightsAmount = adj.highlights / 100;
  const shadowsAmount = adj.shadows / 100;
  const warmthShift = adj.warmth * 0.55;
  const tintShift = adj.tint * 0.45;
  const fadeFloor = (clamp(adj.fade, 0, 100) / 100) * 46;
  const vignetteStrength = adj.vignette / 100;
  const grainAmount = (clamp(adj.grain, 0, 100) / 100) * 26;

  const halfW = width / 2;
  const halfH = height / 2;
  const invHalfW = halfW > 0 ? 1 / halfW : 0;
  const invHalfH = halfH > 0 ? 1 / halfH : 0;

  let seed = 1337;

  for (let y = 0; y < height; y += 1) {
    const dy = (y - halfH) * invHalfH;
    const dy2 = dy * dy;

    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      let r = data[idx] * exposureGain + brightnessOffset;
      let g = data[idx + 1] * exposureGain + brightnessOffset;
      let b = data[idx + 2] * exposureGain + brightnessOffset;

      // Highlights & Shadows tonal recovery
      if (highlightsAmount !== 0 || shadowsAmount !== 0) {
        const lumaNorm = clamp((0.2126 * r + 0.7152 * g + 0.0722 * b) / 255, 0, 1);
        let tonalDelta = 0;
        if (highlightsAmount !== 0 && lumaNorm > 0.45) {
          const w = (lumaNorm - 0.45) / 0.55;
          tonalDelta += highlightsAmount * 58 * w * w;
        }
        if (shadowsAmount !== 0 && lumaNorm < 0.55) {
          const w = (0.55 - lumaNorm) / 0.55;
          tonalDelta += shadowsAmount * 62 * w * w;
        }
        r += tonalDelta;
        g += tonalDelta;
        b += tonalDelta;
      }

      // Contrast around mid-gray
      if (contrastFactor !== 1) {
        r = (r - 128) * contrastFactor + 128;
        g = (g - 128) * contrastFactor + 128;
        b = (b - 128) * contrastFactor + 128;
      }

      // Saturation & smart Vibrance (boosts muted colors more than already-saturated skin/reds)
      if (satFactor !== 1 || vibranceStrength !== 0) {
        const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        let effectiveSat = satFactor;
        if (vibranceStrength !== 0) {
          const maxCh = Math.max(r, g, b);
          const minCh = Math.min(r, g, b);
          const currentSat = maxCh > 0 ? clamp((maxCh - minCh) / Math.max(maxCh, 1), 0, 1) : 0;
          effectiveSat += vibranceStrength * (1 - currentSat) * 0.85;
        }
        effectiveSat = Math.max(0, effectiveSat);
        r = luma + (r - luma) * effectiveSat;
        g = luma + (g - luma) * effectiveSat;
        b = luma + (b - luma) * effectiveSat;
      }

      // Warmth (temperature) & Tint (green-magenta)
      if (warmthShift !== 0) {
        r += warmthShift;
        g += warmthShift * 0.16;
        b -= warmthShift;
      }
      if (tintShift !== 0) {
        r += tintShift * 0.35;
        g -= tintShift * 0.65;
        b += tintShift * 0.35;
      }

      // Matte fade (lifts blacks gently)
      if (fadeFloor > 0) {
        const scale = (255 - fadeFloor) / 255;
        r = r * scale + fadeFloor;
        g = g * scale + fadeFloor;
        b = b * scale + fadeFloor;
      }

      // Radial vignette (positive darkens corners, negative adds soft bright glow)
      if (vignetteStrength !== 0) {
        const dx = (x - halfW) * invHalfW;
        const dist = Math.sqrt(dx * dx + dy2);
        if (dist > 0.45) {
          const falloff = clamp((dist - 0.45) / 0.95, 0, 1);
          const curve = falloff * falloff;
          if (vignetteStrength > 0) {
            const dim = 1 - vignetteStrength * 0.72 * curve;
            r *= dim;
            g *= dim;
            b *= dim;
          } else {
            const lift = Math.abs(vignetteStrength) * 85 * curve;
            r += lift;
            g += lift;
            b += lift;
          }
        }
      }

      // Deterministic lightweight monochrome film grain
      if (grainAmount > 0) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const noise = ((seed & 0xffff) / 32768 - 1) * grainAmount;
        r += noise;
        g += noise;
        b += noise;
      }

      data[idx] = clampByte(r);
      data[idx + 1] = clampByte(g);
      data[idx + 2] = clampByte(b);
    }
  }

  // Real 3x3 unsharp mask convolution for crisp portrait sharpening
  if (adj.sharpness > 0 && width >= 3 && height >= 3) {
    const amount = (clamp(adj.sharpness, 0, 100) / 100) * 0.75;
    const copy = new Uint8ClampedArray(data);
    for (let y = 1; y < height - 1; y += 1) {
      for (let x = 1; x < width - 1; x += 1) {
        const idx = (y * width + x) * 4;
        const up = idx - width * 4;
        const down = idx + width * 4;
        const left = idx - 4;
        const right = idx + 4;

        for (let c = 0; c < 3; c += 1) {
          const center = copy[idx + c];
          const avg =
            (copy[up + c] + copy[down + c] + copy[left + c] + copy[right + c]) * 0.25;
          data[idx + c] = clampByte(center + (center - avg) * amount);
        }
      }
    }
  }
}

export function drawAvatarRingOverlay(
  ctx: CanvasRenderingContext2D,
  size: number,
  ringStyle: RingStyleId,
): void {
  if (ringStyle === "none") return;
  const lineWidth = Math.round(size * 0.032);
  const radius = size / 2 - lineWidth / 2;

  ctx.save();
  ctx.lineWidth = lineWidth;

  if (ringStyle === "lime") {
    ctx.strokeStyle = "#C1EE69";
  } else if (ringStyle === "neon") {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, "#C1EE69");
    grad.addColorStop(0.5, "#34D399");
    grad.addColorStop(1, "#38BDF8");
    ctx.strokeStyle = grad;
  } else if (ringStyle === "gold") {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, "#FDE68A");
    grad.addColorStop(0.5, "#F59E0B");
    grad.addColorStop(1, "#FEF08A");
    ctx.strokeStyle = grad;
  } else if (ringStyle === "midnight") {
    ctx.strokeStyle = "#0F172A";
  } else {
    ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
  }

  ctx.beginPath();
  ctx.arc(size / 2, size / 2, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
