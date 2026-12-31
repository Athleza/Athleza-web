import {
  MAX_AVATAR_INPUT_BYTES,
  MAX_SOURCE_DIMENSION,
  validateAvatarImageFile,
} from "@/lib/profile/photo-editor-engine";

export const UNIVERSAL_IMAGE_ACCEPT =
  "image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,image/avif,.heic,.heif,.jpg,.jpeg,.png,.webp,.gif,.avif";

export type NormalizeImageOptions = {
  maxInputBytes?: number;
  maxOutputBytes?: number;
  maxDimension?: number;
  allowGif?: boolean;
  quality?: number;
};

export type NormalizeImageResult =
  | { ok: true; file: File; converted: boolean; detectedType: string }
  | { ok: false; error: string };

export function isHeicLikeFile(file: File, detectedType?: string | null): boolean {
  if (detectedType === "image/heic" || detectedType === "image/heif") return true;
  const mime = (file.type || "").toLowerCase();
  if (mime === "image/heic" || mime === "image/heif" || mime === "image/heic-sequence" || mime === "image/heif-sequence") {
    return true;
  }
  return /\.(heic|heif)$/i.test(file.name || "");
}

export function buildJpegFileName(originalName: string): string {
  const base = (originalName || "photo")
    .replace(/\.(heic|heif|avif|webp|png|jpe?g|gif)$/i, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  return `${base || "photo"}.jpg`;
}

function decodeBlobViaImageElement(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(blob);
    const img = new window.Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      if (
        img.naturalWidth <= 0 ||
        img.naturalHeight <= 0 ||
        img.naturalWidth > MAX_SOURCE_DIMENSION ||
        img.naturalHeight > MAX_SOURCE_DIMENSION
      ) {
        reject(new Error("Image dimensions are invalid or too large."));
        return;
      }
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Browser could not natively decode this image."));
    };
    img.src = objectUrl;
  });
}

async function encodeImageElementToJpegBlob(
  img: HTMLImageElement,
  maxDimension: number,
  quality: number,
): Promise<Blob> {
  const scale = Math.min(1, maxDimension / Math.max(1, img.naturalWidth, img.naturalHeight));
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    canvas.width = 0;
    canvas.height = 0;
    throw new Error("Canvas context unavailable.");
  }

  ctx.drawImage(img, 0, 0, width, height);

  try {
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => (result ? resolve(result) : reject(new Error("JPEG encoding failed."))),
        "image/jpeg",
        quality,
      );
    });
    return blob;
  } finally {
    // Release backing store immediately for iOS Safari memory safety.
    canvas.width = 0;
    canvas.height = 0;
  }
}

async function downscaleBlobToFitBytes(
  sourceBlob: Blob,
  maxDimension: number,
  maxOutputBytes: number,
  initialQuality: number,
): Promise<Blob> {
  if (sourceBlob.type === "image/jpeg" && sourceBlob.size <= maxOutputBytes) {
    return sourceBlob;
  }

  const img = await decodeBlobViaImageElement(sourceBlob);
  const attempts: Array<{ dim: number; q: number }> = [
    { dim: maxDimension, q: initialQuality },
    { dim: Math.min(maxDimension, 1600), q: 0.84 },
    { dim: Math.min(maxDimension, 1200), q: 0.76 },
  ];

  let lastBlob = sourceBlob;
  for (const attempt of attempts) {
    lastBlob = await encodeImageElementToJpegBlob(img, attempt.dim, attempt.q);
    if (lastBlob.size <= maxOutputBytes) {
      return lastBlob;
    }
  }
  return lastBlob;
}

/**
 * Validates and normalizes any user-selected image (including Apple iPhone HEIC/HEIF
 * and AVIF) into a clean, browser-renderable & Supabase-compatible image File.
 *
 * Strategy:
 * 1. Inspect real magic bytes first (blocks disguised SVG/HTML/XSS payloads).
 * 2. Fast-path standard JPEG/PNG/WebP/GIF files when within size limits.
 * 3. For HEIC/HEIF/AVIF:
 *    - Try native hardware browser decoding first (fast on Safari iOS/macOS).
 *    - Fall back to lazy-loaded CSP-safe `heic-to/csp` worker decoder (works on Chrome,
 *      Firefox, Edge, Android, Windows, and modern iOS 18+ HEIC variants).
 * 4. Re-encode cleanly to JPEG (stripping EXIF/GPS metadata and enforcing maxOutputBytes).
 */
export async function normalizeUploadedImage(
  file: File,
  options: NormalizeImageOptions = {},
): Promise<NormalizeImageResult> {
  const maxInputBytes = options.maxInputBytes ?? MAX_AVATAR_INPUT_BYTES;
  const maxOutputBytes = options.maxOutputBytes ?? 15 * 1024 * 1024;
  const maxDimension = options.maxDimension ?? 2048;
  const allowGif = options.allowGif ?? true;
  const quality = options.quality ?? 0.9;

  if (file.size > maxInputBytes) {
    const maxMb = Math.round(maxInputBytes / (1024 * 1024));
    return { ok: false, error: `Selected photo must be smaller than ${maxMb} MB.` };
  }

  const validation = await validateAvatarImageFile(file);
  if (!validation.ok) {
    return validation;
  }

  const { detectedType } = validation;
  const needsConversion =
    isHeicLikeFile(file, detectedType) ||
    detectedType === "image/avif" ||
    (!allowGif && detectedType === "image/gif");

  if (!needsConversion) {
    if (file.size <= maxOutputBytes) {
      return { ok: true, file, converted: false, detectedType };
    }
    // Standard image is valid but exceeds storage limit (e.g. >8 MB for group photo):
    // downscale cleanly to JPEG so the user does not get blocked on large phone photos.
    try {
      const fitted = await downscaleBlobToFitBytes(file, maxDimension, maxOutputBytes, quality);
      if (fitted.size > maxOutputBytes) {
        const maxMb = Math.round(maxOutputBytes / (1024 * 1024));
        return { ok: false, error: `Photo must be smaller than ${maxMb} MB.` };
      }
      const nextFile = new File([fitted], buildJpegFileName(file.name), {
        type: "image/jpeg",
      });
      return { ok: true, file: nextFile, converted: true, detectedType: "image/jpeg" };
    } catch {
      const maxMb = Math.round(maxOutputBytes / (1024 * 1024));
      return { ok: false, error: `Photo must be smaller than ${maxMb} MB.` };
    }
  }

  // Path A: Try native browser decoding first (Safari on macOS/iOS decodes HEIC natively).
  try {
    const nativeImg = await decodeBlobViaImageElement(file);
    const nativeJpeg = await encodeImageElementToJpegBlob(nativeImg, maxDimension, quality);
    const fitted =
      nativeJpeg.size > maxOutputBytes
        ? await downscaleBlobToFitBytes(nativeJpeg, maxDimension, maxOutputBytes, quality)
        : nativeJpeg;
    if (fitted.size <= maxOutputBytes) {
      return {
        ok: true,
        file: new File([fitted], buildJpegFileName(file.name), { type: "image/jpeg" }),
        converted: true,
        detectedType: "image/jpeg",
      };
    }
  } catch {
    // Expected on Chrome, Firefox, Edge, Android, Windows — proceed to pure-JS CSP worker.
  }

  // Path B: Lazy-load CSP-safe HEIC decoder (`heic-to/csp` — 0 eval, 0 WASM, blob worker).
  if (isHeicLikeFile(file, detectedType)) {
    try {
      const { heicTo } = await import("heic-to/csp");
      const convertedBlob = await heicTo({
        blob: file,
        type: "image/jpeg",
        quality,
      });

      const fitted = await downscaleBlobToFitBytes(
        convertedBlob,
        maxDimension,
        maxOutputBytes,
        quality,
      );
      if (fitted.size > maxOutputBytes) {
        const maxMb = Math.round(maxOutputBytes / (1024 * 1024));
        return { ok: false, error: `Converted photo is still larger than ${maxMb} MB.` };
      }

      return {
        ok: true,
        file: new File([fitted], buildJpegFileName(file.name), { type: "image/jpeg" }),
        converted: true,
        detectedType: "image/jpeg",
      };
    } catch {
      return {
        ok: false,
        error:
          "This HEIC photo could not be converted in your browser. Please try another photo or save it as JPG.",
      };
    }
  }

  return {
    ok: false,
    error: "This image format could not be processed in your browser. Please try a JPG or PNG photo.",
  };
}
