import { describe, expect, it } from "vitest";

import {
  applyPixelPipeline,
  blendAdjustments,
  buildPreviewCssFilter,
  DEFAULT_ADJUSTMENTS,
  detectSafeImageSignature,
  PHOTO_FILTER_PRESETS,
  validateAvatarImageFile,
} from "./photo-editor-engine";

describe("Pro profile photo editor engine & security", () => {
  it("defines 12 studio filter presets and blends intensity cleanly from 0% to 100%", () => {
    expect(PHOTO_FILTER_PRESETS.length).toBe(12);

    const golden = PHOTO_FILTER_PRESETS.find((p) => p.id === "golden")!;
    expect(blendAdjustments(golden.adjustments, 0)).toEqual(DEFAULT_ADJUSTMENTS);
    expect(blendAdjustments(golden.adjustments, 100)).toEqual(golden.adjustments);

    const half = blendAdjustments(golden.adjustments, 50);
    expect(half.warmth).toBe(Math.round(golden.adjustments.warmth * 0.5));

    const css = buildPreviewCssFilter(golden.adjustments);
    expect(css).toContain("brightness(");
    expect(css).toContain("contrast(");
    expect(css).toContain("saturate(");
  });

  it("applies full tone, color, vignette, grain, and sharpness pixel pipeline without NaN or overflow", () => {
    const width = 8;
    const height = 8;
    const pixels = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < pixels.length; i += 4) {
      pixels[i] = 110;
      pixels[i + 1] = 140;
      pixels[i + 2] = 95;
      pixels[i + 3] = 255;
    }

    applyPixelPipeline(pixels, width, height, {
      exposure: 18,
      brightness: 12,
      contrast: 25,
      highlights: -20,
      shadows: 25,
      saturation: 15,
      vibrance: 30,
      warmth: 20,
      tint: -10,
      fade: 15,
      sharpness: 50,
      vignette: 35,
      grain: 20,
    });

    for (let i = 0; i < pixels.length; i += 1) {
      expect(Number.isFinite(pixels[i])).toBe(true);
      expect(pixels[i]).toBeGreaterThanOrEqual(0);
      expect(pixels[i]).toBeLessThanOrEqual(255);
    }
  });

  it("blocks SVG/XSS scripts and fake renamed text files via magic-byte verification", async () => {
    const svgPayload = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    expect(detectSafeImageSignature(svgPayload)).toBeNull();

    const disguisedSvg = new File([svgPayload], "avatar.jpg", { type: "image/jpeg" });
    const svgCheck = await validateAvatarImageFile(disguisedSvg);
    expect(svgCheck.ok).toBe(false);

    const htmlPayload = new TextEncoder().encode("<!DOCTYPE html><html><script>evil()</script></html>");
    const disguisedHtml = new File([htmlPayload], "photo.png", { type: "image/png" });
    const htmlCheck = await validateAvatarImageFile(disguisedHtml);
    expect(htmlCheck.ok).toBe(false);

    const realSvg = new File([svgPayload], "icon.svg", { type: "image/svg+xml" });
    const realSvgCheck = await validateAvatarImageFile(realSvg);
    expect(realSvgCheck.ok).toBe(false);
  });

  it("accepts genuine JPEG, PNG, WebP, and HEIC headers", async () => {
    const jpegBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
    const webpBytes = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]);
    const heicBytes = new Uint8Array([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63]);

    expect(detectSafeImageSignature(jpegBytes)).toBe("image/jpeg");
    expect(detectSafeImageSignature(pngBytes)).toBe("image/png");
    expect(detectSafeImageSignature(webpBytes)).toBe("image/webp");
    expect(detectSafeImageSignature(heicBytes)).toBe("image/heic");

    const validJpeg = new File([jpegBytes], "selfie.jpg", { type: "image/jpeg" });
    const res = await validateAvatarImageFile(validJpeg);
    expect(res.ok).toBe(true);
  });
});
