"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Cropper from "react-easy-crop";
import type { Area, Point } from "react-easy-crop";
import {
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

type EditorTab = "frame" | "filters" | "light" | "effects";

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
  compareHold: string;
  originalBadge: string;
  undo: string;
  redo: string;
  shapeCircle: string;
  shapeSquare: string;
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
  privacyBadge: string;
  doubleTapResetHint: string;
};

function getStudioCopy(locale: string): StudioCopy {
  if (locale === "fr") {
    return {
      tabFrame: "Cadrage",
      tabFilters: "Filtres",
      tabLight: "Lumière & Couleur",
      tabEffects: "Effets",
      autoEnhance: "Auto",
      compareHold: "Maintenir : Avant",
      originalBadge: "ORIGINAL",
      undo: "Annuler",
      redo: "Rétablir",
      shapeCircle: "Cercle",
      shapeSquare: "Carré",
      intensity: "Intensité du filtre",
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
      ringLime: "Athleza Lime",
      ringNeon: "Néon",
      ringMidnight: "Minuit",
      ringGold: "Or",
      ringWhite: "Blanc",
      privacyBadge: "EXIF & GPS supprimés automatiquement",
      doubleTapResetHint: "Touchez une valeur pour la remettre à 0",
    };
  }

  if (locale === "fa") {
    return {
      tabFrame: "کادر",
      tabFilters: "فیلترها",
      tabLight: "نور و رنگ",
      tabEffects: "افکت‌ها",
      autoEnhance: "بهبود خودکار",
      compareHold: "نگه‌دار: قبل/بعد",
      originalBadge: "عکس اصلی",
      undo: "برگشت",
      redo: "جلو",
      shapeCircle: "دایره",
      shapeSquare: "مربع",
      intensity: "شدت فیلتر",
      exposure: "نوردهی (Exposure)",
      brightness: "روشنایی",
      contrast: "کنتراست",
      highlights: "نقاط روشن",
      shadows: "سایه‌ها",
      saturation: "اشباع رنگ",
      vibrance: "طراوت رنگ (Vibrance)",
      warmth: "گرمای رنگ",
      tint: "ته‌رنگ (Tint)",
      sharpness: "وضوح (Sharpness)",
      vignette: "تیرگی حاشیه (Vignette)",
      fade: "حالت مات (Fade)",
      grain: "بافت فیلم (Grain)",
      ringTitle: "قاب دور پروفایل",
      ringNone: "بدون قاب",
      ringLime: "سبز Athleza",
      ringNeon: "نئون",
      ringMidnight: "تیره",
      ringGold: "طلایی",
      ringWhite: "سفید",
      privacyBadge: "اطلاعات GPS و EXIF عکس خودکار پاک می‌شود",
      doubleTapResetHint: "برای صفر کردن هر اسلایدر روی عددش کلیک کن",
    };
  }

  return {
    tabFrame: "Frame",
    tabFilters: "Filters",
    tabLight: "Light & Color",
    tabEffects: "Effects",
    autoEnhance: "Auto",
    compareHold: "Hold: Before",
    originalBadge: "ORIGINAL",
    undo: "Undo",
    redo: "Redo",
    shapeCircle: "Circle",
    shapeSquare: "Square",
    intensity: "Filter intensity",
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
    ringLime: "Athleza Lime",
    ringNeon: "Neon",
    ringMidnight: "Midnight",
    ringGold: "Gold",
    ringWhite: "White",
    privacyBadge: "EXIF & GPS metadata stripped automatically",
    doubleTapResetHint: "Click any slider value to reset it to 0",
  };
}

function loadImage(src: string) {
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

async function createFlippedBlobUrl(
  imageSource: string,
  flipX: boolean,
  flipY: boolean,
): Promise<string> {
  const image = await loadImage(imageSource);
  const maxSide = 2400;
  const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Image editing is not supported.");

  ctx.translate(flipX ? width : 0, flipY ? height : 0);
  ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
  ctx.drawImage(image, 0, 0, width, height);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error("Could not process image."))),
      "image/jpeg",
      0.95,
    );
  });

  return URL.createObjectURL(blob);
}

async function renderProEditedAvatarFile(params: {
  workingSource: string;
  cropPixels: Area;
  rotation: number;
  adjustments: PhotoAdjustments;
  ringStyle: RingStyleId;
}): Promise<File> {
  const image = await loadImage(params.workingSource);
  const rotRad = (params.rotation * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rotRad));
  const sin = Math.abs(Math.sin(rotRad));
  const bBoxWidth = cos * image.naturalWidth + sin * image.naturalHeight;
  const bBoxHeight = sin * image.naturalWidth + cos * image.naturalHeight;

  const safeScale = Math.min(1, 2400 / Math.max(bBoxWidth, bBoxHeight));
  const rotCanvas = document.createElement("canvas");
  rotCanvas.width = Math.max(1, Math.round(bBoxWidth * safeScale));
  rotCanvas.height = Math.max(1, Math.round(bBoxHeight * safeScale));

  const rotCtx = rotCanvas.getContext("2d");
  if (!rotCtx) throw new Error("Image editing is not supported.");

  rotCtx.translate(rotCanvas.width / 2, rotCanvas.height / 2);
  rotCtx.rotate(rotRad);
  rotCtx.scale(safeScale, safeScale);
  rotCtx.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);

  const outputSize = 1024;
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
      0.92,
    );
  });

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
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="text-slate-300">{label}</span>
        <button
          type="button"
          onClick={onReset}
          title="Reset to 0"
          className={`font-mono transition ${
            value !== 0 ? "text-lime-300 hover:text-lime-200" : "text-slate-500 hover:text-slate-300"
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
        className="w-full accent-lime-400"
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

  // Undo / Redo atomic history stack
  const [historyState, setHistoryState] = useState<{
    items: EditorSnapshot[];
    index: number;
  }>({ items: [INITIAL_SNAPSHOT], index: 0 });
  const current = historyState.items[historyState.index] ?? INITIAL_SNAPSHOT;

  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [flipped, setFlipped] = useState<{ key: string; url: string } | null>(null);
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

  const totalRotation = current.baseRotation + current.tilt;
  const flipKey = `${current.flipX}-${current.flipY}-${imageSource}`;
  const workingSource =
    current.flipX || current.flipY
      ? flipped?.key === flipKey
        ? flipped.url
        : imageSource
      : imageSource;

  useEffect(() => {
    if (!current.flipX && !current.flipY) return;

    let cancelled = false;
    let createdUrl: string | null = null;

    void createFlippedBlobUrl(imageSource, current.flipX, current.flipY)
      .then((url) => {
        if (cancelled) {
          URL.revokeObjectURL(url);
          return;
        }
        createdUrl = url;
        setFlipped({ key: flipKey, url });
      })
      .catch(() => {
        if (!cancelled) setLocalError("Could not flip this image.");
      });

    return () => {
      cancelled = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [current.flipX, current.flipY, flipKey, imageSource]);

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
    if (current.ringStyle === "lime") return "ring-[5px] ring-inset ring-[#C1EE69]";
    if (current.ringStyle === "neon") return "ring-[5px] ring-inset ring-emerald-400";
    if (current.ringStyle === "gold") return "ring-[5px] ring-inset ring-amber-400";
    if (current.ringStyle === "midnight") return "ring-[5px] ring-inset ring-slate-900";
    return "ring-[5px] ring-inset ring-white/90";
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
    if (!croppedAreaPixels) {
      setLocalError("Please wait for the photo to load or adjust the framing.");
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
  const busy = isUploading || isProcessing;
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
      aria-label="Edit profile photo"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-2.5 backdrop-blur-md sm:p-5"
    >
      <div className="flex max-h-[95vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-white/12 bg-slate-950 text-white shadow-2xl">
        {/* Studio Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3.5 sm:px-6">
          <div>
            <h2 className="text-lg font-bold tracking-tight sm:text-xl">{t.editorTitle}</h2>
            <p className="mt-0.5 text-[11px] text-slate-400">{studio.privacyBadge}</p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!canUndo || busy}
              title={studio.undo}
              aria-label={studio.undo}
              className="inline-flex items-center justify-center rounded-xl border border-white/10 p-2 text-slate-200 transition hover:bg-white/10 disabled:opacity-35"
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={!canRedo || busy}
              title={studio.redo}
              aria-label={studio.redo}
              className="inline-flex items-center justify-center rounded-xl border border-white/10 p-2 text-slate-200 transition hover:bg-white/10 disabled:opacity-35"
            >
              <Redo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => applyPreset(PHOTO_FILTER_PRESETS[1], 100)}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-xl border border-lime-400/35 bg-lime-400/12 px-3 py-1.5 text-xs font-semibold text-lime-300 transition hover:bg-lime-400/20 disabled:opacity-50"
            >
              <Wand2 className="h-3.5 w-3.5" />
              {studio.autoEnhance}
            </button>
            <button
              type="button"
              onPointerDown={() => setComparingOriginal(true)}
              onPointerUp={() => setComparingOriginal(false)}
              onPointerLeave={() => setComparingOriginal(false)}
              onPointerCancel={() => setComparingOriginal(false)}
              className="inline-flex select-none items-center gap-1.5 rounded-xl border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/10 active:bg-lime-400 active:text-slate-950"
            >
              <Eye className="h-3.5 w-3.5" />
              {studio.compareHold}
            </button>
            <button
              type="button"
              onClick={resetAll}
              disabled={busy}
              className="rounded-xl border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/5 disabled:opacity-50"
            >
              {t.resetAll}
            </button>
          </div>
        </div>

        {/* Main Studio Workspace */}
        <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto p-4 lg:grid-cols-[1.2fr_1fr] lg:overflow-hidden sm:p-5">
          {/* Left Canvas Stage */}
          <div className="flex flex-col">
            <div className="relative h-[300px] overflow-hidden rounded-2xl border border-white/12 bg-black sm:h-[420px]">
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

              {/* Non-blocking visual vignette preview */}
              {vignettePreviewStyle && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={vignettePreviewStyle}
                />
              )}

              {/* Subtle ring indicator when ring frame is selected */}
              {ringPreviewBorder && (
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 m-auto aspect-square h-[min(78%,310px)] rounded-full ${ringPreviewBorder}`}
                />
              )}

              {comparingOriginal && (
                <span className="pointer-events-none absolute top-3 start-3 rounded-full bg-black/80 px-3 py-1 text-[11px] font-bold tracking-wider text-lime-300 backdrop-blur">
                  {studio.originalBadge}
                </span>
              )}
            </div>

            {/* Quick Transform Toolbar */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-1.5 rounded-2xl border border-white/10 bg-white/[0.04] p-2">
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  title="-90°"
                  aria-label="Rotate left 90 degrees"
                  onClick={() => commitState((p) => ({ ...p, baseRotation: p.baseRotation - 90 }))}
                  className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  -90°
                </button>
                <button
                  type="button"
                  title="+90°"
                  aria-label="Rotate right 90 degrees"
                  onClick={() => commitState((p) => ({ ...p, baseRotation: p.baseRotation + 90 }))}
                  className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  +90°
                </button>
                <button
                  type="button"
                  title={t.flipH}
                  aria-label={t.flipH}
                  onClick={() => commitState((p) => ({ ...p, flipX: !p.flipX }))}
                  className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-medium transition ${
                    current.flipX ? "bg-lime-400/20 text-lime-300" : "text-slate-200 hover:bg-white/10"
                  }`}
                >
                  <FlipHorizontal2 className="h-3.5 w-3.5" />
                  {t.flipH}
                </button>
                <button
                  type="button"
                  title={t.flipV}
                  aria-label={t.flipV}
                  onClick={() => commitState((p) => ({ ...p, flipY: !p.flipY }))}
                  className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-medium transition ${
                    current.flipY ? "bg-lime-400/20 text-lime-300" : "text-slate-200 hover:bg-white/10"
                  }`}
                >
                  <FlipVertical2 className="h-3.5 w-3.5" />
                  {t.flipV}
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCropShape((s) => (s === "round" ? "rect" : "round"))}
                  className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10"
                >
                  {cropShape === "round" ? <Circle className="h-3.5 w-3.5 text-lime-300" /> : <Square className="h-3.5 w-3.5 text-lime-300" />}
                  {cropShape === "round" ? studio.shapeCircle : studio.shapeSquare}
                </button>
                <button
                  type="button"
                  aria-label={t.grid}
                  onClick={() => setShowGrid((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-medium transition ${
                    showGrid ? "bg-lime-400/20 text-lime-300" : "text-slate-300 hover:bg-white/10"
                  }`}
                >
                  <Grid3X3 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Right Pro Controls Panel */}
          <div className="flex min-h-0 flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            {/* 4 Studio Tabs */}
            <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-900 p-1">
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
                  className={`inline-flex flex-col items-center justify-center gap-1 rounded-lg px-2 py-2 text-[11px] font-semibold transition sm:flex-row sm:text-xs ${
                    activeTab === id
                      ? "bg-lime-400 text-slate-950"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              ))}
            </div>

            {/* Tab Content (scrollable independently on desktop) */}
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pe-1">
              {activeTab === "filters" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {PHOTO_FILTER_PRESETS.map((preset) => {
                      const active = current.activePreset === preset.id;
                      const thumbFilter = buildPreviewCssFilter(preset.adjustments);
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => applyPreset(preset, 100)}
                          className={`group overflow-hidden rounded-xl border text-center transition ${
                            active
                              ? "border-lime-400 ring-2 ring-lime-400/40"
                              : "border-white/10 hover:border-white/30"
                          }`}
                        >
                          <div className="relative aspect-square w-full overflow-hidden bg-slate-900">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={workingSource}
                              alt={preset.label}
                              style={{ filter: thumbFilter }}
                              className="h-full w-full object-cover transition group-hover:scale-105"
                            />
                          </div>
                          <span
                            className={`block truncate px-1.5 py-1 text-[11px] font-semibold ${
                              active ? "bg-lime-400 text-slate-950" : "bg-slate-900 text-slate-200"
                            }`}
                          >
                            {preset.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {current.activePreset !== "original" && current.activePreset !== "custom" && (
                    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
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
                  <p className="text-[11px] text-slate-400">{studio.doubleTapResetHint}</p>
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
                  <div className="border-t border-white/10 pt-3 space-y-3.5">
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
                    <p className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
                      <Contrast className="h-3.5 w-3.5 text-lime-300" />
                      {studio.ringTitle}
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {ringOptions.map((opt) => {
                        const selected = current.ringStyle === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => commitState((p) => ({ ...p, ringStyle: opt.id }))}
                            className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-xs font-medium transition ${
                              selected
                                ? "border-lime-400 bg-lime-400/15 text-lime-200"
                                : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25"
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
                      <span className="text-slate-300">{t.zoom}</span>
                      <span className="font-mono text-lime-300">{zoom.toFixed(1)}x</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={t.zoom}
                        onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
                        className="rounded-lg border border-white/10 p-1.5 text-slate-300 hover:bg-white/10"
                      >
                        <ZoomOut className="h-4 w-4" />
                      </button>
                      <input
                        type="range"
                        aria-label={t.zoom}
                        min={1}
                        max={6}
                        step={0.05}
                        value={zoom}
                        onChange={(event) => setZoom(Number(event.target.value))}
                        className="w-full accent-lime-400"
                      />
                      <button
                        type="button"
                        aria-label={t.zoom}
                        onClick={() => setZoom((z) => Math.min(6, Number((z + 0.25).toFixed(2))))}
                        className="rounded-lg border border-white/10 p-1.5 text-slate-300 hover:bg-white/10"
                      >
                        <ZoomIn className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="text-slate-300">{t.straighten}</span>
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
                      className="w-full accent-lime-400"
                    />
                    <div className="mt-1 flex justify-between text-[11px] text-slate-500">
                      <span>-45°</span>
                      <button
                        type="button"
                        onClick={() => commitState((p) => ({ ...p, tilt: 0 }))}
                        className="text-slate-400 hover:text-lime-300"
                      >
                        {t.center}
                      </button>
                      <span>+45°</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Save / Cancel */}
            <div className="space-y-3 border-t border-white/10 pt-3">
              {displayError && (
                <p
                  role={displayError.includes("successfully") ? "status" : "alert"}
                  className={`rounded-xl px-3 py-2 text-xs ${
                    displayError.includes("successfully")
                      ? "bg-lime-400/10 text-lime-300"
                      : "bg-red-500/10 text-red-300"
                  }`}
                >
                  {displayError}
                </p>
              )}

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={onCancel}
                  className="rounded-xl border border-white/10 px-4 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/5 disabled:opacity-50"
                >
                  {messages.common.cancel}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleSaveClick()}
                  className="rounded-xl bg-lime-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-lime-300 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {busy ? t.uploadingPhoto : t.savePhoto}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
