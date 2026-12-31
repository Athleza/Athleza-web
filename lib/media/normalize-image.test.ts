import { describe, expect, it } from "vitest";

import { detectSafeImageSignature } from "@/lib/profile/photo-editor-engine";
import {
  buildJpegFileName,
  isHeicLikeFile,
  normalizeUploadedImage,
  UNIVERSAL_IMAGE_ACCEPT,
} from "./normalize-image";

describe("HEIC & universal image normalization", () => {
  it("accepts .heic and .heif in the universal file picker accept string", () => {
    expect(UNIVERSAL_IMAGE_ACCEPT).toContain("image/heic");
    expect(UNIVERSAL_IMAGE_ACCEPT).toContain(".heic");
    expect(UNIVERSAL_IMAGE_ACCEPT).toContain(".heif");
  });

  it("detects standard and iOS compatible-brand HEIC headers safely", () => {
    // Major brand: heic
    const heic = new Uint8Array([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63]);
    expect(detectSafeImageSignature(heic)).toBe("image/heic");

    // Major brand: mp41, compatible brand at offset 16: heic (iOS Live Photo / burst variant)
    const iosCompatHeic = new Uint8Array([
      0, 0, 0, 24,
      0x66, 0x74, 0x79, 0x70, // ftyp
      0x6d, 0x70, 0x34, 0x31, // mp41
      0, 0, 0, 0,             // minor version
      0x68, 0x65, 0x69, 0x63, // heic
      0x6d, 0x69, 0x66, 0x31, // mif1
    ]);
    expect(detectSafeImageSignature(iosCompatHeic)).toBe("image/heic");
  });

  it("identifies HEIC files even when browser reports empty MIME type", () => {
    const emptyMimeHeic = new File([new Uint8Array(16)], "IMG_4021.HEIC", { type: "" });
    expect(isHeicLikeFile(emptyMimeHeic)).toBe(true);
    expect(buildJpegFileName("IMG_4021.HEIC")).toBe("IMG_4021.jpg");
    expect(buildJpegFileName("my workout (1).heif")).toBe("my-workout-1.jpg");
  });

  it("still blocks disguised SVG XSS payloads even with .heic filename", async () => {
    const fakeHeic = new File(
      ['<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'],
      "evil.heic",
      { type: "image/heic" },
    );
    const result = await normalizeUploadedImage(fakeHeic);
    expect(result.ok).toBe(false);
  });

  it("passes genuine JPEG files through without conversion overhead", async () => {
    const jpegBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]);
    const file = new File([jpegBytes], "selfie.jpg", { type: "image/jpeg" });
    const result = await normalizeUploadedImage(file);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.converted).toBe(false);
      expect(result.file).toBe(file);
    }
  });
});
