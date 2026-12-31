"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Cropper from "react-easy-crop";
import type { Area, Point } from "react-easy-crop";
import {
  Check,
  Circle,
  Contrast,
  Crop,
  Eye,
  FlipHorizontal2,
  FlipVertical2,
  Grid3X3,
  Palette,
  Redo2,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  Square,
  Undo2,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

import { useI18n } from "@/components/providers/i18n-provider";
import {
  applyPixelPipeline,
  blendAdjustments,
  buildPreviewCssFilter,
  DEFAULT_ADJUSTMENTS,
  drawAvatarRingOverlay,
  hasAnyAdjustment,
  MAX_SOURCE_DIMENSION,
  PHOTO_FILTER_PRESETS,
  THUMB_MAX_DIMENSION,
  WORKING_MAX_DIMENSION,
  type PhotoAdjustments,
  type PhotoFilterPreset,
  type RingStyleId,
} from "@/lib/profile/photo-editor-engine";

type AvatarEditorModalProps = {
  imageSource: string;
  isUploading: boolean;
  statusMessage: string;
  onCancel: () => void;
  onSave: (file: File) => Promise<void>;
};

type EditorTab = "filters" | "light" | "effects" | "frame";

type EditorSnapshot = {
  baseRotation: number;
  tilt: number;
  flipX: boolean;
  flipY: boolean;
  activePreset: string;
  filterIntensity: number;
  adjustments: PhotoAdjustments;
  ringStyle: RingStyleId;
};

type StudioCopy = {
  tabFrame: string;
  tabFilters: string;
  tabLight: string;
  tabEffects: string;
  autoEnhance: string;
  compareTitle: string;
  originalBadge: string;
  undo: string;
  redo: string;
  resetShort: string;
  preparingPhoto: string;
  intensity: string;
  exposure: string;
  brightness: string;
  contrast: string;
  highlights: string;
  shadows: string;
  saturation: string;
  vibrance: string;
  warmth: string;
  tint: string;
  sharpness: string;
  vignette: string;
  fade: string;
  grain: string;
  ringTitle: string;
  ringNone: string;
  ringLime: string;
  ringNeon: string;
  ringMidnight: string;
  ringGold: string;
  ringWhite: string;
  resetValueHint: string;
};

function getStudioCopy(locale: string): StudioCopy {
  if (locale === "fr") {
    return {
      tabFrame: "Cadre",
      tabFilters: "Filtres",
      tabLight: "Lumière",
      tabEffects: "Effets",
      autoEnhance: "Auto",
      compareTitle: "Maintenir : Original",
      originalBadge: "ORIGINAL",
      undo: "Annuler",
      redo: "Rétablir",
      resetShort: "Reset",
      preparingPhoto: "Préparation de la photo…",
      intensity: "Intensité",
      exposure: "Exposition",
      brightness: "Luminosité",
      contrast: "Contraste",
      highlights: "Hautes lumières",
      shadows: "Ombres",
      saturation: "Saturation",
      vibrance: "Vibrance",
      warmth: "Température",
      tint: "Teinte",
      sharpness: "Netteté",
      vignette: "Vignettage",
      fade: "Fondu mat",
      grain: "Grain film",
      ringTitle: "Anneau de profil",
      ringNone: "Aucun",
      ringLime: "Lime",
      ringNeon: "Néon",
      ringMidnight: "Sombre",
      ringGold: "Or",
      ringWhite: "Blanc",
      resetValueHint: "Touchez une valeur pour la remettre à 0",
    };
  }

  if (locale === "fa") {
    return {
      tabFrame: "کادر",
      tabFilters: "فیلتر",
      tabLight: "نور و رنگ",
      tabEffects: "افکت",
      autoEnhance: "خودکار",
      compareTitle: "مقایسه با عکس اصلی",
      originalBadge: "عکس اصلی",
      undo: "برگشت",
      redo: "جلو",
      resetShort: "ریست",
      preparingPhoto: "در حال آماده‌سازی عکس باکیفیت…",
      intensity: "شدت فیلتر",
      exposure: "نوردهی",
      brightness: "روشنایی",
      contrast: "کنتراست",
      highlights: "نقاط روشن",
      shadows: "سایه‌ها",
      saturation: "اشباع رنگ",
      vibrance: "طراوت رنگ",
      warmth: "گرمای رنگ",
      tint: "ته‌رنگ",
      sharpness: "وضوح",
      vignette: "حاشیه تیره",
      fade: "مات",
      grain: "بافت فیلم",
      ringTitle: "قاب دور عکس",
      ringNone: "هیچ",
      ringLime: "سبز",
      ringNeon: "نئون",
      ringMidnight: "تیره",
      ringGold: "طلایی",
      ringWhite: "سفید",
      resetValueHint: "برای صفر کردن هر تنظیم روی عددش بزن",
    };
  }

  return {
    tabFrame: "Crop",
    tabFilters: "Filters",
    tabLight: "Adjust",
    tabEffects: "Effects",
    autoEnhance: "Auto",
    compareTitle: "Hold to compare original",
    originalBadge: "ORIGINAL",
    undo: "Undo",
    redo: "Redo",
    resetShort: "Reset",
    preparingPhoto: "Optimizing photo for smooth editing…",
    intensity: "Intensity",
    exposure: "Exposure",
    brightness: "Brightness",
    contrast: "Contrast",
    highlights: "Highlights",
    shadows: "Shadows",
    saturation: "Saturation",
    vibrance: "Vibrance",
    warmth: "Warmth",
    tint: "Tint",
    sharpness: "Sharpness",
    vignette: "Vignette",
    fade: "Matte fade",
    grain: "Film grain",
    ringTitle: "Profile ring",
    ringNone: "None",
    ringLime: "Lime",
    ringNeon: "Neon",
    ringMidnight: "Dark",
    ringGold: "Gold",
    ringWhite: "White",
    resetValueHint: "Tap any number to reset it to 0",
  };
}

function loadImageElement(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (
        img.naturalWidth > MAX_SOURCE_DIMENSION ||
        img.naturalHeight > MAX_SOURCE_DIMENSION
      ) {
        reject(new Error("Image dimensions are too large to process safely."));
        return;
      }
      resolve(img);
    };
    img.onerror = () => reject(new Error("The selected image could not be loaded."));
    img.src = src;
  });
}

async function canvasToJpegUrl(
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  maxSide: number,
  quality: number,
  flipX = false,
  flipY = false,
): Promise<string> {
  const scale = Math.min(1, maxSide / Math.max(1, srcW, srcH));
  const width = Math.max(1, Math.round(srcW * scale));
  const height = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Image editing is not supported.");

  if (flipX || flipY) {
    ctx.translate(flipX ? width : 0, flipY ? height : 0);
    ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
  }
  ctx.drawImage(source, 0, 0, width, height);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error("Could not process image."))),
      "image/jpeg",
      quality,
    );
  });

  // Explicitly release canvas backing memory on iOS Safari.
  canvas.width = 0;
  canvas.height = 0;

  return URL.createObjectURL(blob);
}

/**
 * Downscales any huge (e.g. 48MP / 30MB iPhone) source image once into a crisp
 * 1600px working copy + tiny 180px filter thumbnail so mobile Safari never runs
 * out of memory or freezes while editing.
 */
async function prepareMobileSafeAssets(
  imageSource: string,
  flipX: boolean,
  flipY: boolean,
): Promise<{ workingUrl: string; thumbUrl: string }> {
  const img = await loadImageElement(imageSource);
  const workingUrl = await canvasToJpegUrl(
    img,
    img.naturalWidth,
    img.naturalHeight,
    WORKING_MAX_DIMENSION,
    0.92,
    flipX,
    flipY,
  );
  const thumbUrl = await canvasToJpegUrl(
    img,
    img.naturalWidth,
    img.naturalHeight,
    THUMB_MAX_DIMENSION,
    0.78,
    flipX,
    flipY,
  );
  return { workingUrl, thumbUrl };
}

async function renderProEditedAvatarFile(params: {
  workingSource: string;
  cropPixels: Area;
  rotation: number;
  adjustments: PhotoAdjustments;
  ringStyle: RingStyleId;
}): Promise<File> {
  const image = await loadImageElement(params.workingSource);
  const rotRad = (params.rotation * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rotRad));
  const sin = Math.abs(Math.sin(rotRad));
  const bBoxWidth = cos * image.naturalWidth + sin * image.naturalHeight;
  const bBoxHeight = sin * image.naturalWidth + cos * image.naturalHeight;

  // Keep intermediate rotated canvas well under iOS Safari's 16.7MP canvas cap.
  const safeScale = Math.min(1, 1800 / Math.max(1, bBoxWidth, bBoxHeight));
  const rotCanvas = document.createElement("canvas");
  rotCanvas.width = Math.max(1, Math.round(bBoxWidth * safeScale));
  rotCanvas.height = Math.max(1, Math.round(bBoxHeight * safeScale));

  const rotCtx = rotCanvas.getContext("2d");
  if (!rotCtx) throw new Error("Image editing is not supported.");

  rotCtx.translate(rotCanvas.width / 2, rotCanvas.height / 2);
  rotCtx.rotate(rotRad);
  rotCtx.scale(safeScale, safeScale);
  rotCtx.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);

  const outputSize = 800;
  const outCanvas = document.createElement("canvas");
  outCanvas.width = outputSize;
  outCanvas.height = outputSize;
  const outCtx = outCanvas.getContext("2d");
  if (!outCtx) throw new Error("Image editing is not supported.");

  outCtx.fillStyle = "#020617";
  outCtx.fillRect(0, 0, outputSize, outputSize);
  outCtx.drawImage(
    rotCanvas,
    params.cropPixels.x * safeScale,
    params.cropPixels.y * safeScale,
    params.cropPixels.width * safeScale,
    params.cropPixels.height * safeScale,
    0,
    0,
    outputSize,
    outputSize,
  );

  // Free rotated canvas immediately before pixel processing.
  rotCanvas.width = 0;
  rotCanvas.height = 0;

  if (hasAnyAdjustment(params.adjustments)) {
    const frame = outCtx.getImageData(0, 0, outputSize, outputSize);
    applyPixelPipeline(frame.data, outputSize, outputSize, params.adjustments);
    outCtx.putImageData(frame, 0, 0);
  }

  drawAvatarRingOverlay(outCtx, outputSize, params.ringStyle);

  const blob = await new Promise<Blob>((resolve, reject) => {
    outCanvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error("The edited image could not be created."))),
      "image/jpeg",
      0.9,
    );
  });

  outCanvas.width = 0;
  outCanvas.height = 0;

  return new File([blob], "avatar.jpg", { type: "image/jpeg" });
}

function SliderControl({
  label,
  value,
  min,
  max,
  step = 1,
  suffix = "",
  onChange,
  onReset,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  onChange: (value: number) => void;
  onReset: () => void;
}) {
  const display = value > 0 && min < 0 ? `+${value}${suffix}` : `${value}${suffix}`;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="truncate font-medium text-slate-200">{label}</span>
        <button
          type="button"
          onClick={onReset}
          className={`shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[11px] transition ${
            value !== 0
              ? "bg-lime-400/15 text-lime-300"
              : "text-slate-500 hover:text-slate-300"
          }`}
        >
          {display}
        </button>
      </div>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-6 w-full cursor-pointer accent-lime-400"
      />
    </div>
  );
}

const INITIAL_SNAPSHOT: EditorSnapshot = {
  baseRotation: 0,
  tilt: 0,
  flipX: false,
  flipY: false,
  activePreset: "original",
  filterIntensity: 100,
  adjustments: DEFAULT_ADJUSTMENTS,
  ringStyle: "none",
};

export function AvatarEditorModal({
  imageSource,
  isUploading,
  statusMessage,
  onCancel,
  onSave,
}: AvatarEditorModalProps) {
  const { locale, messages } = useI18n();
  const t = messages.profile;
  const studio = getStudioCopy(locale);

  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [cropShape, setCropShape] = useState<"round" | "rect">("round");
  const [showGrid, setShowGrid] = useState(true);
  const [activeTab, setActiveTab] = useState<EditorTab>("filters");
  const [comparingOriginal, setComparingOriginal] = useState(false);

  const [historyState, setHistoryState] = useState<{
    items: EditorSnapshot[];
    index: number;
  }>({ items: [INITIAL_SNAPSHOT], index: 0 });
  const current = historyState.items[historyState.index] ?? INITIAL_SNAPSHOT;

  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [prepared, setPrepared] = useState<{
    key: string;
    workingUrl: string;
    thumbUrl: string;
  } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [localError, setLocalError] = useState("");
  const sliderCommitTimer = useRef<number | null>(null);

  const commitState = useCallback(
    (updater: (prev: EditorSnapshot) => EditorSnapshot, replaceTop = false) => {
      setHistoryState((prev) => {
        const baseIndex = Math.min(prev.index, prev.items.length - 1);
        const base = prev.items[baseIndex] ?? INITIAL_SNAPSHOT;
        const next = updater(base);
        if (replaceTop && baseIndex > 0) {
          const copy = prev.items.slice(0, baseIndex + 1);
          copy[baseIndex] = next;
          return { items: copy, index: baseIndex };
        }
        const trimmed = prev.items.slice(0, baseIndex + 1);
        const appended = [...trimmed, next].slice(-30);
        return { items: appended, index: appended.length - 1 };
      });
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (sliderCommitTimer.current) window.clearTimeout(sliderCommitTimer.current);
    };
  }, []);

  // Lock background page scroll while modal is open on mobile.
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const totalRotation = current.baseRotation + current.tilt;
  const assetKey = `${current.flipX}-${current.flipY}-${imageSource}`;

  useEffect(() => {
    let cancelled = false;
    let createdWorking: string | null = null;
    let createdThumb: string | null = null;

    void prepareMobileSafeAssets(imageSource, current.flipX, current.flipY)
      .then(({ workingUrl, thumbUrl }) => {
        if (cancelled) {
          URL.revokeObjectURL(workingUrl);
          URL.revokeObjectURL(thumbUrl);
          return;
        }
        createdWorking = workingUrl;
        createdThumb = thumbUrl;
        setPrepared({ key: assetKey, workingUrl, thumbUrl });
        setLocalError("");
      })
      .catch((err) => {
        if (!cancelled) {
          setLocalError(
            err instanceof Error
              ? err.message
              : "Could not open this photo. Try a JPEG or PNG photo.",
          );
        }
      });

    return () => {
      cancelled = true;
      if (createdWorking) URL.revokeObjectURL(createdWorking);
      if (createdThumb) URL.revokeObjectURL(createdThumb);
    };
  }, [assetKey, current.flipX, current.flipY, imageSource]);

  const isPreparingAssets = prepared?.key !== assetKey && !localError;
  const workingSource = prepared?.key === assetKey ? prepared.workingUrl : null;
  const thumbSource = prepared?.key === assetKey ? prepared.thumbUrl : null;

  const previewFilter = useMemo(() => {
    if (comparingOriginal) return "none";
    return buildPreviewCssFilter(current.adjustments);
  }, [comparingOriginal, current.adjustments]);

  const vignettePreviewStyle = useMemo(() => {
    if (comparingOriginal || current.adjustments.vignette === 0) return undefined;
    const strength = Math.abs(current.adjustments.vignette) / 100;
    const color = current.adjustments.vignette > 0 ? "rgba(0,0,0," : "rgba(255,255,255,";
    return {
      background: `radial-gradient(circle, transparent 48%, ${color}${(strength * 0.72).toFixed(2)}) 100%)`,
    };
  }, [comparingOriginal, current.adjustments.vignette]);

  const ringPreviewBorder = useMemo(() => {
    if (comparingOriginal || current.ringStyle === "none") return "";
    if (current.ringStyle === "lime") return "ring-[4px] ring-inset ring-[#C1EE69]";
    if (current.ringStyle === "neon") return "ring-[4px] ring-inset ring-emerald-400";
    if (current.ringStyle === "gold") return "ring-[4px] ring-inset ring-amber-400";
    if (current.ringStyle === "midnight") return "ring-[4px] ring-inset ring-slate-900";
    return "ring-[4px] ring-inset ring-white/90";
  }, [comparingOriginal, current.ringStyle]);

  function applyPreset(preset: PhotoFilterPreset, intensity = 100) {
    commitState((prev) => ({
      ...prev,
      activePreset: preset.id,
      filterIntensity: intensity,
      adjustments: blendAdjustments(preset.adjustments, intensity),
    }));
  }

  function updateFilterIntensity(nextIntensity: number) {
    const found = PHOTO_FILTER_PRESETS.find((p) => p.id === current.activePreset);
    if (!found) return;
    commitState(
      (prev) => ({
        ...prev,
        filterIntensity: nextIntensity,
        adjustments: blendAdjustments(found.adjustments, nextIntensity),
      }),
      true,
    );
  }

  function updateAdjustment<K extends keyof PhotoAdjustments>(key: K, value: number) {
    const shouldReplace = sliderCommitTimer.current !== null;
    if (sliderCommitTimer.current) window.clearTimeout(sliderCommitTimer.current);
    sliderCommitTimer.current = window.setTimeout(() => {
      sliderCommitTimer.current = null;
    }, 350);

    commitState(
      (prev) => ({
        ...prev,
        activePreset: "custom",
        adjustments: { ...prev.adjustments, [key]: value },
      }),
      shouldReplace,
    );
  }

  function resetAll() {
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setLocalError("");
    commitState(() => INITIAL_SNAPSHOT);
  }

  function handleUndo() {
    setHistoryState((prev) => ({ ...prev, index: Math.max(0, prev.index - 1) }));
  }

  function handleRedo() {
    setHistoryState((prev) => ({
      ...prev,
      index: Math.min(prev.items.length - 1, prev.index + 1),
    }));
  }

  async function handleSaveClick() {
    if (!workingSource || !croppedAreaPixels) {
      setLocalError("Please wait a moment for the photo to finish preparing.");
      return;
    }

    setLocalError("");
    setIsProcessing(true);
    try {
      const editedFile = await renderProEditedAvatarFile({
        workingSource,
        cropPixels: croppedAreaPixels,
        rotation: totalRotation,
        adjustments: current.adjustments,
        ringStyle: current.ringStyle,
      });
      await onSave(editedFile);
    } catch (error) {
      console.error(error);
      setLocalError(
        error instanceof Error ? error.message : "The edited image could not be saved.",
      );
    } finally {
      setIsProcessing(false);
    }
  }

  const displayError = localError || statusMessage;
  const busy = isUploading || isProcessing || isPreparingAssets;
  const canUndo = historyState.index > 0;
  const canRedo = historyState.index < historyState.items.length - 1;

  const ringOptions: Array<{ id: RingStyleId; label: string; swatch: string }> = [
    { id: "none", label: studio.ringNone, swatch: "border border-dashed border-slate-500 bg-transparent" },
    { id: "lime", label: studio.ringLime, swatch: "bg-[#C1EE69]" },
    { id: "neon", label: studio.ringNeon, swatch: "bg-gradient-to-tr from-[#C1EE69] via-emerald-400 to-sky-400" },
    { id: "gold", label: studio.ringGold, swatch: "bg-gradient-to-tr from-amber-200 via-amber-500 to-yellow-200" },
    { id: "midnight", label: studio.ringMidnight, swatch: "bg-slate-900 border border-white/25" },
    { id: "white", label: studio.ringWhite, swatch: "bg-white" },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.editorTitle}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 lg:p-6"
    >
      {/* Full-screen native app layout on mobile, centered studio card on desktop */}
      <div className="flex h-dvh w-full flex-col overflow-hidden bg-slate-950 text-white lg:h-[88vh] lg:max-h-[820px] lg:max-w-5xl lg:rounded-3xl lg:border lg:border-white/12 lg:shadow-2xl">
        {/* Compact Single-Row Top Bar (Cancel | Quick Tools | Save) */}
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 px-3 py-2.5 sm:px-5">
          <button
            type="button"
            disabled={isUploading || isProcessing}
            onClick={onCancel}
            aria-label={messages.common.cancel}
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-white/10 px-2.5 text-xs font-medium text-slate-300 transition hover:bg-white/10 disabled:opacity-40"
          >
            <X className="size-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{messages.common.cancel}</span>
          </button>

          {/* Centered icon-only quick actions so text NEVER wraps or overlaps on phones */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!canUndo || busy}
              title={studio.undo}
              aria-label={studio.undo}
              className="grid size-9 place-items-center rounded-xl text-slate-200 transition hover:bg-white/10 disabled:opacity-30"
            >
              <Undo2 className="size-4" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={!canRedo || busy}
              title={studio.redo}
              aria-label={studio.redo}
              className="grid size-9 place-items-center rounded-xl text-slate-200 transition hover:bg-white/10 disabled:opacity-30"
            >
              <Redo2 className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => applyPreset(PHOTO_FILTER_PRESETS[1], 100)}
              disabled={busy}
              title={studio.autoEnhance}
              aria-label={studio.autoEnhance}
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-lime-400/30 bg-lime-400/12 px-2.5 text-xs font-semibold text-lime-300 transition hover:bg-lime-400/20 disabled:opacity-40"
            >
              <Wand2 className="size-3.5 shrink-0" />
              <span className="hidden xs:inline sm:inline">{studio.autoEnhance}</span>
            </button>
            <button
              type="button"
              title={studio.compareTitle}
              aria-label={studio.compareTitle}
              onPointerDown={() => setComparingOriginal(true)}
              onPointerUp={() => setComparingOriginal(false)}
              onPointerLeave={() => setComparingOriginal(false)}
              onPointerCancel={() => setComparingOriginal(false)}
              className="grid size-9 select-none place-items-center rounded-xl text-slate-200 transition hover:bg-white/10 active:bg-lime-400 active:text-slate-950"
            >
              <Eye className="size-4" />
            </button>
            <button
              type="button"
              onClick={resetAll}
              disabled={busy}
              className="h-9 rounded-xl px-2 text-xs font-medium text-slate-400 transition hover:bg-white/10 hover:text-white disabled:opacity-40"
            >
              {studio.resetShort}
            </button>
          </div>

          <button
            type="button"
            disabled={busy || !workingSource}
            onClick={() => void handleSaveClick()}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#C1EE69] px-3.5 text-xs font-extrabold text-[#07120A] transition hover:bg-[#d2f58a] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Check className="size-4 shrink-0" aria-hidden="true" />
            <span>{busy ? "…" : t.savePhoto}</span>
          </button>
        </header>

        {/* Body: Stacked clean mobile flex (Stage fixed + Panel scrollable) / 2-column desktop */}
        <div className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[1.15fr_1fr]">
          {/* Photo Stage */}
          <div className="flex shrink-0 flex-col border-b border-white/10 bg-black p-3 lg:border-e lg:border-b-0 lg:p-5">
            <div className="relative h-[230px] w-full overflow-hidden rounded-2xl bg-slate-950 sm:h-[290px] lg:h-full lg:min-h-[380px]">
              {workingSource ? (
                <>
                  <Cropper
                    image={workingSource}
                    crop={crop}
                    zoom={zoom}
                    rotation={totalRotation}
                    minZoom={1}
                    maxZoom={6}
                    zoomSpeed={0.35}
                    aspect={1}
                    cropShape={cropShape}
                    showGrid={showGrid}
                    style={{ mediaStyle: { filter: previewFilter } }}
                    onCropChange={setCrop}
                    onZoomChange={setZoom}
                    onCropComplete={(_, croppedPixels) => setCroppedAreaPixels(croppedPixels)}
                  />
                  {vignettePreviewStyle && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={vignettePreviewStyle}
                    />
                  )}
                  {ringPreviewBorder && (
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-0 m-auto aspect-square h-[min(78%,220px)] rounded-full sm:h-[min(78%,270px)] ${ringPreviewBorder}`}
                    />
                  )}
                  {comparingOriginal && (
                    <span className="pointer-events-none absolute top-2.5 start-2.5 rounded-full bg-black/80 px-2.5 py-1 text-[10px] font-bold tracking-wider text-[#C1EE69]">
                      {studio.originalBadge}
                    </span>
                  )}
                </>
              ) : (
                <div className="grid h-full place-items-center p-4 text-center">
                  <p className="animate-pulse text-xs text-slate-400">
                    {displayError || studio.preparingPhoto}
                  </p>
                </div>
              )}
            </div>

            {/* Single-Row Compact Icon Bar (never wraps into messy text lines) */}
            <div className="mt-2.5 flex items-center justify-between gap-1 rounded-xl bg-white/[0.06] px-2 py-1.5">
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  title="-90°"
                  aria-label="Rotate left 90 degrees"
                  onClick={() => commitState((p) => ({ ...p, baseRotation: p.baseRotation - 90 }))}
                  className="grid size-8 place-items-center rounded-lg text-slate-200 transition hover:bg-white/10"
                >
                  <RotateCcw className="size-4" />
                </button>
                <button
                  type="button"
                  title="+90°"
                  aria-label="Rotate right 90 degrees"
                  onClick={() => commitState((p) => ({ ...p, baseRotation: p.baseRotation + 90 }))}
                  className="grid size-8 place-items-center rounded-lg text-slate-200 transition hover:bg-white/10"
                >
                  <RotateCw className="size-4" />
                </button>
                <button
                  type="button"
                  title={t.flipH}
                  aria-label={t.flipH}
                  onClick={() => commitState((p) => ({ ...p, flipX: !p.flipX }))}
                  className={`grid size-8 place-items-center rounded-lg transition ${
                    current.flipX ? "bg-lime-400/20 text-lime-300" : "text-slate-200 hover:bg-white/10"
                  }`}
                >
                  <FlipHorizontal2 className="size-4" />
                </button>
                <button
                  type="button"
                  title={t.flipV}
                  aria-label={t.flipV}
                  onClick={() => commitState((p) => ({ ...p, flipY: !p.flipY }))}
                  className={`grid size-8 place-items-center rounded-lg transition ${
                    current.flipY ? "bg-lime-400/20 text-lime-300" : "text-slate-200 hover:bg-white/10"
                  }`}
                >
                  <FlipVertical2 className="size-4" />
                </button>
              </div>

              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  aria-label="Toggle crop shape"
                  onClick={() => setCropShape((s) => (s === "round" ? "rect" : "round"))}
                  className="grid size-8 place-items-center rounded-lg text-lime-300 transition hover:bg-white/10"
                >
                  {cropShape === "round" ? <Circle className="size-4" /> : <Square className="size-4" />}
                </button>
                <button
                  type="button"
                  aria-label={t.grid}
                  onClick={() => setShowGrid((v) => !v)}
                  className={`grid size-8 place-items-center rounded-lg transition ${
                    showGrid ? "bg-lime-400/20 text-lime-300" : "text-slate-400 hover:bg-white/10"
                  }`}
                >
                  <Grid3X3 className="size-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Controls Panel: Always visible & independently scrollable */}
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-slate-950">
            {/* 4 Clean Single-Line Tabs */}
            <div className="grid shrink-0 grid-cols-4 gap-1 border-b border-white/10 bg-slate-900/80 p-2">
              {(
                [
                  { id: "filters", label: studio.tabFilters, icon: Palette },
                  { id: "light", label: studio.tabLight, icon: SlidersHorizontal },
                  { id: "effects", label: studio.tabEffects, icon: Sparkles },
                  { id: "frame", label: studio.tabFrame, icon: Crop },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`flex flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-[11px] font-bold leading-none transition ${
                    activeTab === id
                      ? "bg-[#C1EE69] text-[#07120A]"
                      : "text-slate-300 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon className="size-4 shrink-0" />
                  <span className="max-w-full truncate">{label}</span>
                </button>
              ))}
            </div>

            {displayError && (
              <p
                role={displayError.includes("successfully") ? "status" : "alert"}
                className={`mx-4 mt-3 shrink-0 rounded-xl px-3 py-2 text-xs ${
                  displayError.includes("successfully")
                    ? "bg-lime-400/10 text-lime-300"
                    : "bg-red-500/15 text-red-200"
                }`}
              >
                {displayError}
              </p>
            )}

            {/* Scrollable Tool Content */}
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 pb-8">
              {activeTab === "filters" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                    {PHOTO_FILTER_PRESETS.map((preset) => {
                      const active = current.activePreset === preset.id;
                      const thumbFilter = buildPreviewCssFilter(preset.adjustments);
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => applyPreset(preset, 100)}
                          className={`overflow-hidden rounded-xl border text-center transition ${
                            active
                              ? "border-[#C1EE69] ring-2 ring-[#C1EE69]/40"
                              : "border-white/10 hover:border-white/30"
                          }`}
                        >
                          <div className="aspect-square w-full overflow-hidden bg-slate-900">
                            {thumbSource ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={thumbSource}
                                alt={preset.label}
                                style={{ filter: thumbFilter }}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="h-full w-full animate-pulse bg-white/5" />
                            )}
                          </div>
                          <span
                            className={`block truncate px-1 py-1.5 text-[11px] font-bold leading-none ${
                              active ? "bg-[#C1EE69] text-[#07120A]" : "bg-slate-900 text-slate-200"
                            }`}
                          >
                            {preset.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {current.activePreset !== "original" && current.activePreset !== "custom" && (
                    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                      <SliderControl
                        label={studio.intensity}
                        value={current.filterIntensity}
                        min={0}
                        max={100}
                        suffix="%"
                        onChange={updateFilterIntensity}
                        onReset={() => updateFilterIntensity(100)}
                      />
                    </div>
                  )}
                </div>
              )}

              {activeTab === "light" && (
                <div className="space-y-3.5">
                  <p className="text-[11px] text-slate-400">{studio.resetValueHint}</p>
                  <SliderControl
                    label={studio.exposure}
                    value={current.adjustments.exposure}
                    min={-100}
                    max={100}
                    onChange={(v) => updateAdjustment("exposure", v)}
                    onReset={() => updateAdjustment("exposure", 0)}
                  />
                  <SliderControl
                    label={studio.brightness}
                    value={current.adjustments.brightness}
                    min={-100}
                    max={100}
                    onChange={(v) => updateAdjustment("brightness", v)}
                    onReset={() => updateAdjustment("brightness", 0)}
                  />
                  <SliderControl
                    label={studio.contrast}
                    value={current.adjustments.contrast}
                    min={-100}
                    max={100}
                    onChange={(v) => updateAdjustment("contrast", v)}
                    onReset={() => updateAdjustment("contrast", 0)}
                  />
                  <SliderControl
                    label={studio.highlights}
                    value={current.adjustments.highlights}
                    min={-100}
                    max={100}
                    onChange={(v) => updateAdjustment("highlights", v)}
                    onReset={() => updateAdjustment("highlights", 0)}
                  />
                  <SliderControl
                    label={studio.shadows}
                    value={current.adjustments.shadows}
                    min={-100}
                    max={100}
                    onChange={(v) => updateAdjustment("shadows", v)}
                    onReset={() => updateAdjustment("shadows", 0)}
                  />
                  <div className="space-y-3.5 border-t border-white/10 pt-3.5">
                    <SliderControl
                      label={studio.saturation}
                      value={current.adjustments.saturation}
                      min={-100}
                      max={100}
                      onChange={(v) => updateAdjustment("saturation", v)}
                      onReset={() => updateAdjustment("saturation", 0)}
                    />
                    <SliderControl
                      label={studio.vibrance}
                      value={current.adjustments.vibrance}
                      min={-100}
                      max={100}
                      onChange={(v) => updateAdjustment("vibrance", v)}
                      onReset={() => updateAdjustment("vibrance", 0)}
                    />
                    <SliderControl
                      label={studio.warmth}
                      value={current.adjustments.warmth}
                      min={-100}
                      max={100}
                      onChange={(v) => updateAdjustment("warmth", v)}
                      onReset={() => updateAdjustment("warmth", 0)}
                    />
                    <SliderControl
                      label={studio.tint}
                      value={current.adjustments.tint}
                      min={-100}
                      max={100}
                      onChange={(v) => updateAdjustment("tint", v)}
                      onReset={() => updateAdjustment("tint", 0)}
                    />
                  </div>
                </div>
              )}

              {activeTab === "effects" && (
                <div className="space-y-4">
                  <div className="space-y-3.5">
                    <SliderControl
                      label={studio.sharpness}
                      value={current.adjustments.sharpness}
                      min={0}
                      max={100}
                      onChange={(v) => updateAdjustment("sharpness", v)}
                      onReset={() => updateAdjustment("sharpness", 0)}
                    />
                    <SliderControl
                      label={studio.vignette}
                      value={current.adjustments.vignette}
                      min={-100}
                      max={100}
                      onChange={(v) => updateAdjustment("vignette", v)}
                      onReset={() => updateAdjustment("vignette", 0)}
                    />
                    <SliderControl
                      label={studio.fade}
                      value={current.adjustments.fade}
                      min={0}
                      max={100}
                      onChange={(v) => updateAdjustment("fade", v)}
                      onReset={() => updateAdjustment("fade", 0)}
                    />
                    <SliderControl
                      label={studio.grain}
                      value={current.adjustments.grain}
                      min={0}
                      max={100}
                      onChange={(v) => updateAdjustment("grain", v)}
                      onReset={() => updateAdjustment("grain", 0)}
                    />
                  </div>

                  <div className="border-t border-white/10 pt-4">
                    <p className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-slate-200">
                      <Contrast className="size-3.5 text-[#C1EE69]" />
                      <span>{studio.ringTitle}</span>
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {ringOptions.map((opt) => {
                        const selected = current.ringStyle === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => commitState((p) => ({ ...p, ringStyle: opt.id }))}
                            className={`flex items-center gap-2 rounded-xl border px-2.5 py-2.5 text-xs font-semibold transition ${
                              selected
                                ? "border-[#C1EE69] bg-[#C1EE69]/15 text-[#C1EE69]"
                                : "border-white/10 bg-white/[0.03] text-slate-300"
                            }`}
                          >
                            <span className={`size-3.5 shrink-0 rounded-full ${opt.swatch}`} />
                            <span className="truncate">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "frame" && (
                <div className="space-y-5">
                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-200">{t.zoom}</span>
                      <span className="font-mono text-lime-300">{zoom.toFixed(1)}x</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={t.zoom}
                        onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
                        className="grid size-9 shrink-0 place-items-center rounded-xl border border-white/10 text-slate-200 hover:bg-white/10"
                      >
                        <ZoomOut className="size-4" />
                      </button>
                      <input
                        type="range"
                        aria-label={t.zoom}
                        min={1}
                        max={6}
                        step={0.05}
                        value={zoom}
                        onChange={(event) => setZoom(Number(event.target.value))}
                        className="h-6 w-full accent-lime-400"
                      />
                      <button
                        type="button"
                        aria-label={t.zoom}
                        onClick={() => setZoom((z) => Math.min(6, Number((z + 0.25).toFixed(2))))}
                        className="grid size-9 shrink-0 place-items-center rounded-xl border border-white/10 text-slate-200 hover:bg-white/10"
                      >
                        <ZoomIn className="size-4" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-200">{t.straighten}</span>
                      <span className="font-mono text-lime-300">
                        {current.tilt > 0 ? `+${current.tilt}°` : `${current.tilt}°`}
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label={t.straighten}
                      min={-45}
                      max={45}
                      step={1}
                      value={current.tilt}
                      onChange={(event) => {
                        const val = Number(event.target.value);
                        commitState((p) => ({ ...p, tilt: val }), true);
                      }}
                      className="h-6 w-full accent-lime-400"
                    />
                    <div className="mt-1 flex justify-between text-[11px] text-slate-500">
                      <span>-45°</span>
                      <button
                        type="button"
                        onClick={() => commitState((p) => ({ ...p, tilt: 0 }))}
                        className="text-slate-300 hover:text-lime-300"
                      >
                        {t.center}
                      </button>
                      <span>+45°</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
