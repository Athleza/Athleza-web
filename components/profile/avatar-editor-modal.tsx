"use client";

import { useEffect, useMemo, useState } from "react";
import Cropper from "react-easy-crop";
import type { Area, Point } from "react-easy-crop";
import {
  FlipHorizontal2,
  FlipVertical2,
  Grid3X3,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

import { useI18n } from "@/components/providers/i18n-provider";

type FilterPreset = {
  id: string;
  label: string;
  brightness: number;
  contrast: number;
  saturation: number;
  warmth: number;
};

const FILTER_PRESETS: FilterPreset[] = [
  { id: "original", label: "Original", brightness: 100, contrast: 100, saturation: 100, warmth: 0 },
  { id: "crisp", label: "Crisp", brightness: 104, contrast: 114, saturation: 110, warmth: 0 },
  { id: "warm", label: "Warm", brightness: 104, contrast: 106, saturation: 112, warmth: 16 },
  { id: "cool", label: "Cool", brightness: 102, contrast: 108, saturation: 92, warmth: -14 },
  { id: "bw", label: "B&W", brightness: 104, contrast: 118, saturation: 0, warmth: 0 },
];

type AvatarEditorModalProps = {
  imageSource: string;
  isUploading: boolean;
  statusMessage: string;
  onCancel: () => void;
  onSave: (file: File) => Promise<void>;
};

function clampByte(value: number) {
  return value < 0 ? 0 : value > 255 ? 255 : Math.round(value);
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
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
  if (!ctx) {
    throw new Error("Image editing is not supported.");
  }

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

function applyPixelAdjustments(
  imageData: ImageData,
  options: { brightness: number; contrast: number; saturation: number; warmth: number },
) {
  const data = imageData.data;
  const brightnessFactor = options.brightness / 100;
  const contrastFactor = options.contrast / 100;
  const satFactor = options.saturation / 100;
  const warmthShift = options.warmth * 0.9;

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i] * brightnessFactor;
    let g = data[i + 1] * brightnessFactor;
    let b = data[i + 2] * brightnessFactor;

    r = (r - 128) * contrastFactor + 128;
    g = (g - 128) * contrastFactor + 128;
    b = (b - 128) * contrastFactor + 128;

    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    r = luma + (r - luma) * satFactor;
    g = luma + (g - luma) * satFactor;
    b = luma + (b - luma) * satFactor;

    if (warmthShift !== 0) {
      r += warmthShift;
      g += warmthShift * 0.2;
      b -= warmthShift;
    }

    data[i] = clampByte(r);
    data[i + 1] = clampByte(g);
    data[i + 2] = clampByte(b);
  }
}

async function renderEditedAvatarFile(params: {
  workingSource: string;
  cropPixels: Area;
  rotation: number;
  brightness: number;
  contrast: number;
  saturation: number;
  warmth: number;
}): Promise<File> {
  const image = await loadImage(params.workingSource);
  const rotRad = (params.rotation * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rotRad));
  const sin = Math.abs(Math.sin(rotRad));
  const bBoxWidth = cos * image.naturalWidth + sin * image.naturalHeight;
  const bBoxHeight = sin * image.naturalWidth + cos * image.naturalHeight;

  // Keep intermediate rotated canvas within safe mobile/Safari memory limits.
  const safeScale = Math.min(1, 2400 / Math.max(bBoxWidth, bBoxHeight));
  const rotCanvas = document.createElement("canvas");
  rotCanvas.width = Math.max(1, Math.round(bBoxWidth * safeScale));
  rotCanvas.height = Math.max(1, Math.round(bBoxHeight * safeScale));

  const rotCtx = rotCanvas.getContext("2d");
  if (!rotCtx) {
    throw new Error("Image editing is not supported.");
  }

  rotCtx.translate(rotCanvas.width / 2, rotCanvas.height / 2);
  rotCtx.rotate(rotRad);
  rotCtx.scale(safeScale, safeScale);
  rotCtx.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);

  const outputSize = 800;
  const outCanvas = document.createElement("canvas");
  outCanvas.width = outputSize;
  outCanvas.height = outputSize;
  const outCtx = outCanvas.getContext("2d");
  if (!outCtx) {
    throw new Error("Image editing is not supported.");
  }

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

  if (
    params.brightness !== 100
    || params.contrast !== 100
    || params.saturation !== 100
    || params.warmth !== 0
  ) {
    const frame = outCtx.getImageData(0, 0, outputSize, outputSize);
    applyPixelAdjustments(frame, {
      brightness: params.brightness,
      contrast: params.contrast,
      saturation: params.saturation,
      warmth: params.warmth,
    });
    outCtx.putImageData(frame, 0, 0);
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    outCanvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error("The edited image could not be created."))),
      "image/jpeg",
      0.92,
    );
  });

  return new File([blob], "avatar.jpg", { type: "image/jpeg" });
}

export function AvatarEditorModal({
  imageSource,
  isUploading,
  statusMessage,
  onCancel,
  onSave,
}: AvatarEditorModalProps) {
  const { messages } = useI18n();
  const t = messages.profile;
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [baseRotation, setBaseRotation] = useState(0);
  const [tilt, setTilt] = useState(0);
  const [flipX, setFlipX] = useState(false);
  const [flipY, setFlipY] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [activeTab, setActiveTab] = useState<"frame" | "adjust">("frame");
  const [activePreset, setActivePreset] = useState("original");
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [warmth, setWarmth] = useState(0);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [flipped, setFlipped] = useState<{ key: string; url: string } | null>(null);
  const [localError, setLocalError] = useState("");

  const totalRotation = baseRotation + tilt;
  const flipKey = `${flipX}-${flipY}-${imageSource}`;
  const workingSource =
    flipX || flipY
      ? (flipped?.key === flipKey ? flipped.url : imageSource)
      : imageSource;

  useEffect(() => {
    if (!flipX && !flipY) {
      return;
    }

    let cancelled = false;
    let createdUrl: string | null = null;

    void createFlippedBlobUrl(imageSource, flipX, flipY)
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
  }, [flipKey, flipX, flipY, imageSource]);

  const previewFilter = useMemo(() => {
    const parts = [
      `brightness(${brightness}%)`,
      `contrast(${contrast}%)`,
      `saturate(${saturation}%)`,
    ];
    if (warmth > 0) parts.push(`sepia(${warmth}%)`);
    if (warmth < 0) parts.push(`hue-rotate(${Math.round(warmth * 0.6)}deg)`);
    return parts.join(" ");
  }, [brightness, contrast, saturation, warmth]);

  function applyPreset(preset: FilterPreset) {
    setActivePreset(preset.id);
    setBrightness(preset.brightness);
    setContrast(preset.contrast);
    setSaturation(preset.saturation);
    setWarmth(preset.warmth);
  }

  function resetAll() {
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setBaseRotation(0);
    setTilt(0);
    setFlipX(false);
    setFlipY(false);
    setLocalError("");
    applyPreset(FILTER_PRESETS[0]);
  }

  async function handleSaveClick() {
    if (!croppedAreaPixels) {
      setLocalError("Please wait for the photo to load or adjust the framing.");
      return;
    }

    setLocalError("");
    try {
      const editedFile = await renderEditedAvatarFile({
        workingSource,
        cropPixels: croppedAreaPixels,
        rotation: totalRotation,
        brightness,
        contrast,
        saturation,
        warmth,
      });
      await onSave(editedFile);
    } catch (error) {
      console.error(error);
      setLocalError("The edited image could not be saved.");
    }
  }

  const displayError = localError || statusMessage;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Edit profile photo"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-sm sm:p-5"
    >
      <div className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-white/10 bg-slate-950 p-5 text-white shadow-2xl sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">{t.editorTitle}</h2>
            <p className="mt-1 text-xs text-slate-400">
              {t.editorHint}
            </p>
          </div>

          <button
            type="button"
            onClick={resetAll}
            disabled={isUploading}
            className="rounded-xl border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/5 disabled:opacity-50"
          >
            {t.resetAll}
          </button>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[1.25fr_0.95fr]">
          <div>
            <div className="relative h-[320px] overflow-hidden rounded-2xl border border-white/10 bg-black sm:h-[370px]">
              <Cropper
                image={workingSource}
                crop={crop}
                zoom={zoom}
                rotation={totalRotation}
                minZoom={1}
                maxZoom={5}
                zoomSpeed={0.35}
                aspect={1}
                cropShape="round"
                showGrid={showGrid}
                style={{ mediaStyle: { filter: previewFilter } }}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={(_, croppedPixels) => setCroppedAreaPixels(croppedPixels)}
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/5 p-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  title="Rotate left 90°"
                  aria-label="Rotate left 90 degrees"
                  onClick={() => setBaseRotation((r) => r - 90)}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10"
                >
                  <RotateCcw className="h-4 w-4" />
                  -90°
                </button>
                <button
                  type="button"
                  title="Rotate right 90°"
                  aria-label="Rotate right 90 degrees"
                  onClick={() => setBaseRotation((r) => r + 90)}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10"
                >
                  <RotateCw className="h-4 w-4" />
                  +90°
                </button>
                <button
                  type="button"
                  title={t.flipH}
                  aria-label={t.flipH}
                  onClick={() => setFlipX((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition ${
                    flipX ? "bg-lime-400/20 text-lime-300" : "text-slate-200 hover:bg-white/10"
                  }`}
                >
                  <FlipHorizontal2 className="h-4 w-4" />
                  {t.flipH}
                </button>
                <button
                  type="button"
                  title={t.flipV}
                  aria-label={t.flipV}
                  onClick={() => setFlipY((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition ${
                    flipY ? "bg-lime-400/20 text-lime-300" : "text-slate-200 hover:bg-white/10"
                  }`}
                >
                  <FlipVertical2 className="h-4 w-4" />
                  {t.flipV}
                </button>
              </div>

              <button
                type="button"
                aria-label={t.grid}
                onClick={() => setShowGrid((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition ${
                  showGrid ? "bg-lime-400/20 text-lime-300" : "text-slate-300 hover:bg-white/10"
                }`}
              >
                <Grid3X3 className="h-4 w-4" />
                {t.grid}
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-900 p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab("frame")}
                  className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                    activeTab === "frame"
                      ? "bg-lime-400 text-slate-950"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  {t.tabFrame}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("adjust")}
                  className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                    activeTab === "adjust"
                      ? "bg-lime-400 text-slate-950"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {t.tabAdjust}
                </button>
              </div>

              {activeTab === "frame" ? (
                <div className="space-y-5">
                  <div>
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className="text-slate-300">{t.zoom}</span>
                      <span className="font-mono text-xs text-lime-300">{zoom.toFixed(1)}x</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={t.zoom}
                        onClick={() => setZoom((z) => Math.max(1, Number((z - 0.2).toFixed(2))))}
                        className="rounded-lg border border-white/10 p-1.5 text-slate-300 hover:bg-white/10"
                      >
                        <ZoomOut className="h-4 w-4" />
                      </button>
                      <input
                        type="range"
                        aria-label={t.zoom}
                        min={1}
                        max={5}
                        step={0.05}
                        value={zoom}
                        onChange={(event) => setZoom(Number(event.target.value))}
                        className="w-full accent-lime-400"
                      />
                      <button
                        type="button"
                        aria-label={t.zoom}
                        onClick={() => setZoom((z) => Math.min(5, Number((z + 0.2).toFixed(2))))}
                        className="rounded-lg border border-white/10 p-1.5 text-slate-300 hover:bg-white/10"
                      >
                        <ZoomIn className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className="text-slate-300">{t.straighten}</span>
                      <span className="font-mono text-xs text-lime-300">{tilt > 0 ? `+${tilt}°` : `${tilt}°`}</span>
                    </div>
                    <input
                      type="range"
                      aria-label={t.straighten}
                      min={-45}
                      max={45}
                      step={1}
                      value={tilt}
                      onChange={(event) => setTilt(Number(event.target.value))}
                      className="w-full accent-lime-400"
                    />
                    <div className="mt-1 flex justify-between text-[11px] text-slate-500">
                      <span>-45°</span>
                      <button
                        type="button"
                        onClick={() => setTilt(0)}
                        className="text-slate-400 hover:text-lime-300"
                      >
                        {t.center}
                      </button>
                      <span>+45°</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-400">
                      {t.presets}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {FILTER_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => applyPreset(preset)}
                          className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                            activePreset === preset.id
                              ? "border-lime-400 bg-lime-400 text-slate-950"
                              : "border-white/10 bg-slate-900 text-slate-300 hover:border-white/30"
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-slate-300">{t.brightness}</span>
                      <span className="font-mono text-lime-300">{brightness}%</span>
                    </div>
                    <input
                      type="range"
                      aria-label={t.brightness}
                      min={60}
                      max={140}
                      step={1}
                      value={brightness}
                      onChange={(event) => {
                        setActivePreset("custom");
                        setBrightness(Number(event.target.value));
                      }}
                      className="w-full accent-lime-400"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-slate-300">{t.contrast}</span>
                      <span className="font-mono text-lime-300">{contrast}%</span>
                    </div>
                    <input
                      type="range"
                      aria-label={t.contrast}
                      min={60}
                      max={140}
                      step={1}
                      value={contrast}
                      onChange={(event) => {
                        setActivePreset("custom");
                        setContrast(Number(event.target.value));
                      }}
                      className="w-full accent-lime-400"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-slate-300">{t.saturation}</span>
                      <span className="font-mono text-lime-300">{saturation}%</span>
                    </div>
                    <input
                      type="range"
                      aria-label={t.saturation}
                      min={0}
                      max={160}
                      step={1}
                      value={saturation}
                      onChange={(event) => {
                        setActivePreset("custom");
                        setSaturation(Number(event.target.value));
                      }}
                      className="w-full accent-lime-400"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-3 border-t border-white/10 pt-4">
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
                  disabled={isUploading}
                  onClick={onCancel}
                  className="rounded-xl border border-white/10 px-4 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/5 disabled:opacity-50"
                >
                  {messages.common.cancel}
                </button>
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => void handleSaveClick()}
                  className="rounded-xl bg-lime-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-lime-300 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isUploading ? t.uploadingPhoto : t.savePhoto}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
