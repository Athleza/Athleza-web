"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import {
  Camera,
  Check,
  Copy,
  Download,
  Flame,
  Image as ImageIcon,
  Layers,
  Share2,
  Smartphone,
  Sparkles,
  Trophy,
  UsersRound,
  X,
} from "lucide-react";

import { useI18n } from "@/components/providers/i18n-provider";
import { getSortedSports, translateSportName } from "@/lib/i18n";
import { MAX_SOURCE_DIMENSION } from "@/lib/profile/photo-editor-engine";
import {
  normalizeUploadedImage,
  UNIVERSAL_IMAGE_ACCEPT,
} from "@/lib/media/normalize-image";
import {
  ATHLETE_TRAIT_PRESETS,
  drawStoryCardToCanvas,
  exportStoryCardPng,
  pickDefaultAthleteTrait,
  pickSuggestedBackdrop,
  STORY_BACKDROP_SCENES,
  STORY_HEIGHT,
  STORY_WIDTH,
  type StoryCardConfig,
  type StoryCardMode,
  type StoryCardTheme,
} from "@/lib/share/story-card-engine";

type StoryCardStudioModalProps = {
  initialConfig?: Partial<StoryCardConfig>;
  allowedModes?: StoryCardMode[];
  onClose: () => void;
};

type StudioLabels = {
  title: string;
  subtitle: string;
  modeFlex: string;
  modeMatch: string;
  modeSpots: string;
  themePhoto: string;
  themeScene: string;
  themeSticker: string;
  themeDark: string;
  addPhoto: string;
  takeSelfie: string;
  rearCamera: string;
  galleryPhoto: string;
  snappedReadyMsg: string;
  shareInstantBtn: string;
  changePhoto: string;
  removePhoto: string;
  preparingPhoto: string;
  suggestedTitle: string;
  traitTitle: string;
  sport: string;
  headline: string;
  location: string;
  city: string;
  duration: string;
  athletes: string;
  maxSpots: string;
  teamA: string;
  teamB: string;
  score: string;
  vibeNote: string;
  vibePlaceholder: string;
  shareBtn: string;
  downloadBtn: string;
  copyBtn: string;
  copiedMsg: string;
  downloadedMsg: string;
  sharedMsg: string;
  stickerTip: string;
  privacyTip: string;
};

function getLabels(locale: string): StudioLabels {
  if (locale === "fr") {
    return {
      title: "Studio Story Athleza",
      subtitle: "Superposez un calque épuré façon Strava sur votre photo ou sur un décor réel de votre sport.",
      modeFlex: "Fin de séance",
      modeMatch: "Score du match",
      modeSpots: "Places dispo",
      themePhoto: "Ma photo",
      themeScene: "Décor suggéré",
      themeSticker: "Sticker PNG",
      themeDark: "Dark",
      addPhoto: "Utiliser ma photo",
      takeSelfie: "Selfie",
      rearCamera: "Caméra arrière",
      galleryPhoto: "Galerie",
      snappedReadyMsg: "Calque appliqué ! Partagez direct sur Instagram ou vos apps.",
      shareInstantBtn: "Partager (Instagram / Apps)",
      changePhoto: "Changer la photo",
      removePhoto: "Retirer",
      preparingPhoto: "Préparation…",
      suggestedTitle: "Décors réels suggérés (si vous n’avez pas pris de photo)",
      traitTitle: "Badge joueur",
      sport: "Sport",
      headline: "Titre de la séance",
      location: "Lieu / Club",
      city: "Ville",
      duration: "Durée (min)",
      athletes: "Participants",
      maxSpots: "Places max",
      teamA: "Équipe A",
      teamB: "Équipe B",
      score: "Score",
      vibeNote: "Note / Allure (optionnel)",
      vibePlaceholder: "Ex : 5:15/km · Super ambiance au bord de la Garonne !",
      shareBtn: "Partager en Story",
      downloadBtn: "Télécharger HD",
      copyBtn: "Copier le sticker",
      copiedMsg: "Image copiée ! Collez-la directement dans votre Story Instagram.",
      downloadedMsg: "Carte HD (1080×1920) téléchargée !",
      sharedMsg: "Partagé avec succès !",
      stickerTip: "Astuce : en mode Sticker PNG, copiez ou téléchargez le calque transparent pour le poser sur votre photo ou vidéo Instagram.",
      privacyTip: "100 % privé : votre photo reste sur votre appareil et n’est jamais envoyée sur nos serveurs.",
    };
  }

  if (locale === "fa") {
    return {
      title: "استودیو استوری Athleza",
      subtitle: "لایه‌ی تمیز سبک Strava روی عکس خودت یا روی پس‌زمینه‌ی واقعی محیط ورزش و شهرت.",
      modeFlex: "پایان تمرین 🔥",
      modeMatch: "نتیجه بازی 🏆",
      modeSpots: "نفر کم داریم 👥",
      themePhoto: "عکس خودم",
      themeScene: "محیط پیشنهادی",
      themeSticker: "استیکر شفاف",
      themeDark: "دارک",
      addPhoto: "آپلود عکس خودت",
      takeSelfie: "سلفی",
      rearCamera: "دوربین پشت",
      galleryPhoto: "گالری",
      snappedReadyMsg: "کاور روی عکست نشست! بزن روی اشتراک برای اینستاگرام یا هر اپ دیگه.",
      shareInstantBtn: "اشتراک سریع (اینستاگرام و اپ‌ها)",
      changePhoto: "تعویض عکس",
      removePhoto: "حذف عکس",
      preparingPhoto: "در حال آماده کردن…",
      suggestedTitle: "پس‌زمینه‌های واقعی پیشنهادی (اگر خودت عکس نگرفتی)",
      traitTitle: "لقب بازیکن روی کارت",
      sport: "رشته ورزشی",
      headline: "عنوان تمرین / بازی",
      location: "لوکیشن / باشگاه",
      city: "شهر",
      duration: "مدت (دقیقه)",
      athletes: "تعداد نفرات",
      maxSpots: "ظرفیت کل",
      teamA: "تیم الف",
      teamB: "تیم ب",
      score: "نتیجه",
      vibeNote: "توضیح کوتاه / رکورد (اختیاری)",
      vibePlaceholder: "مثلاً: ۵ کیلومتر کنار گارون · انرژی فوق‌العاده!",
      shareBtn: "اشتراک در استوری",
      downloadBtn: "دانلود HD",
      copyBtn: "کپی استیکر",
      copiedMsg: "کپی شد! الان مستقیم توی استوری اینستاگرام Paste کن.",
      downloadedMsg: "کارت فول‌اچ‌دی (1080×1920) دانلود شد!",
      sharedMsg: "با موفقیت به اشتراک گذاشته شد!",
      stickerTip: "نکته: در حالت «استیکر شفاف» پس‌زمینه کاملاً بی‌رنگه و مثل Strava مستقیم روی عکس یا ویدیوی استوریت می‌شینه.",
      privacyTip: "۱۰۰٪ خصوصی: عکس تو اصلاً روی سرور آپلود نمی‌شه و مستقیم روی گوشی ساخته می‌شه.",
    };
  }

  return {
    title: "Athleza Story Studio",
    subtitle: "Float a clean Strava-style layer over your own photo or an authentic real-world sport backdrop.",
    modeFlex: "Workout Flex",
    modeMatch: "Match Score",
    modeSpots: "Spots Open",
    themePhoto: "My Photo",
    themeScene: "Real Backdrop",
    themeSticker: "Transparent PNG",
    themeDark: "Dark",
    addPhoto: "Use my photo",
    takeSelfie: "Selfie",
    rearCamera: "Rear Camera",
    galleryPhoto: "Gallery",
    snappedReadyMsg: "Overlay applied! Tap Share to post on Instagram or any app.",
    shareInstantBtn: "Share to Instagram / Apps",
    changePhoto: "Change photo",
    removePhoto: "Remove",
    preparingPhoto: "Preparing…",
    suggestedTitle: "Suggested real environments (when you didn’t take a photo)",
    traitTitle: "Player badge",
    sport: "Sport",
    headline: "Workout / match title",
    location: "Club / park / venue",
    city: "City",
    duration: "Duration (min)",
    athletes: "Athletes",
    maxSpots: "Max spots",
    teamA: "Team A",
    teamB: "Team B",
    score: "Score",
    vibeNote: "Pace / vibe note (optional)",
    vibePlaceholder: "e.g. 5:15/km · Unreal morning energy!",
    shareBtn: "Share to Story",
    downloadBtn: "Download HD PNG",
    copyBtn: "Copy Sticker",
    copiedMsg: "Copied! Paste directly onto your Instagram Story.",
    downloadedMsg: "HD Story Card (1080×1920) downloaded!",
    sharedMsg: "Shared successfully!",
    stickerTip: "Tip: Transparent PNG exports a floating overlay you can drop onto any Instagram Story photo or video.",
    privacyTip: "100% private: your workout photo stays on your device and is never uploaded.",
  };
}

export function StoryCardStudioModal({
  initialConfig,
  allowedModes,
  onClose,
}: StoryCardStudioModalProps) {
  const { locale } = useI18n();
  const labels = getLabels(locale);

  const permittedModes: StoryCardMode[] =
    allowedModes && allowedModes.length > 0
      ? allowedModes
      : ["session_complete", "match_recap", "looking_for_more"];
  const initialMode =
    initialConfig?.mode && permittedModes.includes(initialConfig.mode)
      ? initialConfig.mode
      : permittedModes[0];
  const initialSport = initialConfig?.sport ?? "Padel";
  const initialCity = initialConfig?.city ?? "Toulouse";
  const initialSuggested = pickSuggestedBackdrop(initialSport, initialCity);

  const [config, setConfig] = useState<StoryCardConfig>({
    mode: initialMode,
    theme: initialConfig?.theme ?? "scene",
    sport: initialSport,
    title: initialConfig?.title ?? "Evening Padel Doubles",
    location: initialConfig?.location ?? "4PADEL Toulouse",
    city: initialCity,
    dateLabel:
      initialConfig?.dateLabel ??
      new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" }).format(new Date()),
    durationMinutes: initialConfig?.durationMinutes ?? 60,
    athletesCount: initialConfig?.athletesCount ?? 4,
    maxParticipants: initialConfig?.maxParticipants ?? 4,
    teamA: initialConfig?.teamA ?? "Alex & Sam",
    teamB: initialConfig?.teamB ?? "Lucas & Léa",
    score: initialConfig?.score ?? "6-4 · 7-5",
    vibeNote: initialConfig?.vibeNote ?? "",
    athleteHandle: initialConfig?.athleteHandle ?? "",
    athleteTrait:
      initialConfig?.athleteTrait ?? pickDefaultAthleteTrait(initialSport, initialMode),
    suggestedSceneId: initialConfig?.suggestedSceneId ?? initialSuggested.id,
    verifiedOnSite: Boolean(initialConfig?.verifiedOnSite),
  });

  const [customTraitSelected, setCustomTraitSelected] = useState(
    Boolean(initialConfig?.athleteTrait),
  );
  const [customSceneSelected, setCustomSceneSelected] = useState(
    Boolean(initialConfig?.suggestedSceneId),
  );

  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [userPhotoImage, setUserPhotoImage] = useState<HTMLImageElement | null>(null);
  const [sceneImage, setSceneImage] = useState<HTMLImageElement | null>(null);
  const [justSnapped, setJustSnapped] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const previewStageRef = useRef<HTMLDivElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const selfieInputRef = useRef<HTMLInputElement>(null);
  const rearCameraInputRef = useRef<HTMLInputElement>(null);

  const activeScene = useMemo(() => {
    return (
      STORY_BACKDROP_SCENES.find((item) => item.id === config.suggestedSceneId) ??
      pickSuggestedBackdrop(config.sport, config.city)
    );
  }, [config.suggestedSceneId, config.sport, config.city]);

  useEffect(() => {
    return () => {
      if (photoUrl) URL.revokeObjectURL(photoUrl);
    };
  }, [photoUrl]);

  // Load the selected real-environment backdrop image cleanly for 9:16 canvas rendering
  useEffect(() => {
    if (config.theme !== "scene") return;
    let cancelled = false;
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (!cancelled) setSceneImage(img);
    };
    img.onerror = () => {
      if (!cancelled) setSceneImage(null);
    };
    img.src = activeScene.src;
    return () => {
      cancelled = true;
    };
  }, [activeScene.src, config.theme]);

  const activeBackdropImage =
    config.theme === "photo"
      ? userPhotoImage
      : config.theme === "scene"
        ? sceneImage
        : null;

  // Live instant re-render of the 1080x1920 preview canvas
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawStoryCardToCanvas(ctx, config, activeBackdropImage);
  }, [config, activeBackdropImage]);

  function update<K extends keyof StoryCardConfig>(key: K, value: StoryCardConfig[K]) {
    setFeedback("");
    setConfig((prev) => {
      const next = { ...prev, [key]: value };
      if ((key === "sport" || key === "city") && !customSceneSelected) {
        next.suggestedSceneId = pickSuggestedBackdrop(
          key === "sport" ? String(value) : prev.sport,
          key === "city" ? String(value) : prev.city,
        ).id;
      }
      if ((key === "sport" || key === "mode") && !customTraitSelected) {
        next.athleteTrait = pickDefaultAthleteTrait(
          key === "sport" ? String(value) : prev.sport,
          key === "mode" ? (value as StoryCardMode) : prev.mode,
        );
      }
      return next;
    });
  }

  async function handlePhotoSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError("");
    setFeedback("");
    setBusy(true);
    try {
      const normalized = await normalizeUploadedImage(file, {
        maxDimension: 2160,
        maxOutputBytes: 15 * 1024 * 1024,
      });
      if (!normalized.ok) {
        setError(normalized.error);
        return;
      }

      const nextUrl = URL.createObjectURL(normalized.file);
      await new Promise<void>((resolve) => {
        const img = new window.Image();
        img.onload = () => {
          if (
            img.naturalWidth > MAX_SOURCE_DIMENSION ||
            img.naturalHeight > MAX_SOURCE_DIMENSION
          ) {
            URL.revokeObjectURL(nextUrl);
            setError("Photo dimensions are too large.");
            resolve();
            return;
          }
          if (photoUrl) URL.revokeObjectURL(photoUrl);
          setPhotoUrl(nextUrl);
          setUserPhotoImage(img);
          setJustSnapped(true);
          setFeedback(labels.snappedReadyMsg);
          setConfig((prev) => ({ ...prev, theme: "photo" }));
          previewStageRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
          resolve();
        };
        img.onerror = () => {
          URL.revokeObjectURL(nextUrl);
          setError("Could not load this photo.");
          resolve();
        };
        img.src = nextUrl;
      });
    } finally {
      setBusy(false);
    }
  }

  function clearPhoto() {
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    setPhotoUrl(null);
    setUserPhotoImage(null);
    setJustSnapped(false);
    setConfig((prev) => (prev.theme === "photo" ? { ...prev, theme: "scene" } : prev));
  }

  async function handleDownload() {
    setBusy(true);
    setError("");
    setFeedback("");
    try {
      const { blob, file } = await exportStoryCardPng(config, activeBackdropImage);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = file.name;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setFeedback(labels.downloadedMsg);
    } catch {
      setError("Could not export the Story Card right now.");
    } finally {
      setBusy(false);
    }
  }

  async function handleNativeShare() {
    setBusy(true);
    setError("");
    setFeedback("");
    try {
      const { file } = await exportStoryCardPng(config, activeBackdropImage);
      if (
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: config.title,
          text: `${config.title} — ATHLEZA`,
        });
        setFeedback(labels.sharedMsg);
      } else {
        await handleDownload();
      }
    } catch (err) {
      if ((err as { name?: string })?.name !== "AbortError") {
        await handleDownload();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleCopyClipboard() {
    setBusy(true);
    setError("");
    setFeedback("");
    try {
      const { blob } = await exportStoryCardPng(config, activeBackdropImage);
      if (
        typeof navigator !== "undefined" &&
        navigator.clipboard &&
        typeof window.ClipboardItem !== "undefined"
      ) {
        await navigator.clipboard.write([new window.ClipboardItem({ "image/png": blob })]);
        setFeedback(labels.copiedMsg);
      } else {
        await handleDownload();
      }
    } catch {
      await handleDownload();
    } finally {
      setBusy(false);
    }
  }

  const allModes: Array<{ id: StoryCardMode; label: string; icon: typeof Flame }> = [
    { id: "session_complete", label: labels.modeFlex, icon: Flame },
    { id: "match_recap", label: labels.modeMatch, icon: Trophy },
    { id: "looking_for_more", label: labels.modeSpots, icon: UsersRound },
  ];
  const modes = allModes.filter((item) => permittedModes.includes(item.id));

  const themes: Array<{ id: StoryCardTheme; label: string; icon: typeof Sparkles }> = [
    { id: "photo", label: labels.themePhoto, icon: Camera },
    { id: "scene", label: labels.themeScene, icon: ImageIcon },
    { id: "sticker", label: labels.themeSticker, icon: Layers },
    { id: "dark", label: labels.themeDark, icon: Sparkles },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-3 backdrop-blur-xl sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="story-studio-title"
    >
      <div className="flex max-h-[95svh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#04081A] shadow-2xl">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4">
          <div>
            <h2
              id="story-studio-title"
              className="flex items-center gap-2 text-lg font-bold text-white"
            >
              <Sparkles className="size-5 text-[#C1EE69]" aria-hidden="true" />
              <span>{labels.title}</span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">{labels.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Story Card Studio"
            className="rounded-xl border border-white/10 p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        {/* Workspace */}
        <div className="grid min-h-0 flex-1 gap-5 overflow-y-auto p-4 lg:grid-cols-[0.95fr_1.15fr] lg:overflow-hidden sm:p-6">
          {/* Live 9:16 Preview Stage + Instant Camera & Share Flow */}
          <div ref={previewStageRef} className="flex flex-col items-center justify-center gap-3">
            {/* 1-Tap Instant Camera Bar: Selfie / Rear Camera / Gallery */}
            <div className="grid w-full max-w-[300px] grid-cols-3 gap-1.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => selfieInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-lime-400/40 bg-lime-400/12 px-2 py-2 text-[11px] font-bold text-lime-200 transition hover:bg-lime-400/20 disabled:opacity-50"
              >
                <Smartphone className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{labels.takeSelfie}</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => rearCameraInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-lime-400/40 bg-lime-400/12 px-2 py-2 text-[11px] font-bold text-lime-200 transition hover:bg-lime-400/20 disabled:opacity-50"
              >
                <Camera className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{labels.rearCamera}</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => photoInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-2 py-2 text-[11px] font-semibold text-slate-200 transition hover:bg-white/10 disabled:opacity-50"
              >
                <ImageIcon className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{labels.galleryPhoto}</span>
              </button>
            </div>

            <div
              className="relative aspect-[9/16] w-full max-w-[270px] overflow-hidden rounded-[1.75rem] border border-white/15 shadow-2xl sm:max-w-[300px]"
              style={
                config.theme === "sticker"
                  ? {
                      backgroundImage:
                        "linear-gradient(45deg, #1e293b 25%, transparent 25%), linear-gradient(-45deg, #1e293b 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1e293b 75%), linear-gradient(-45deg, transparent 75%, #1e293b 75%)",
                      backgroundSize: "20px 20px",
                      backgroundPosition: "0 0, 0 10px, 10px -10px, -10px 0px",
                      backgroundColor: "#0f172a",
                    }
                  : { backgroundColor: "#020617" }
              }
            >
              <canvas
                ref={previewCanvasRef}
                width={STORY_WIDTH}
                height={STORY_HEIGHT}
                className="h-full w-full object-contain"
              />
            </div>

            {/* Instant Share CTA directly under preview (zero-scroll mobile share right after snapping!) */}
            <div className="w-full max-w-[300px] space-y-2 lg:hidden">
              {justSnapped && feedback && (
                <p
                  role="status"
                  className="rounded-xl border border-[#C1EE69]/40 bg-[#C1EE69]/12 px-3 py-2 text-center text-[11px] font-semibold text-[#C1EE69]"
                >
                  {feedback}
                </p>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleNativeShare()}
                className={`inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#C1EE69] px-4 py-3 text-sm font-extrabold text-[#07120A] transition hover:bg-[#d2f58a] disabled:opacity-50 ${
                  justSnapped ? "shadow-[0_0_24px_rgba(193,238,105,0.45)]" : ""
                }`}
              >
                <Share2 className="size-4" aria-hidden="true" />
                <span>{busy ? labels.preparingPhoto : labels.shareInstantBtn}</span>
              </button>
            </div>

            {config.theme === "sticker" && (
              <p className="max-w-xs text-center text-[11px] leading-relaxed text-slate-400">
                {labels.stickerTip}
              </p>
            )}
          </div>

          {/* Right Editor Controls */}
          <div className="flex min-h-0 flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pe-1">
              {/* Card Mode Selector */}
              {modes.length > 1 && (
                <div
                  className={`grid gap-1.5 rounded-xl bg-slate-900 p-1 ${
                    modes.length === 2 ? "grid-cols-2" : "grid-cols-3"
                  }`}
                >
                  {modes.map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => update("mode", id)}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition ${
                        config.mode === id
                          ? "bg-[#C1EE69] text-[#07120A]"
                          : "text-slate-300 hover:text-white"
                      }`}
                    >
                      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{label}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Layer / Background Mode Selector */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {themes.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      if (id === "photo" && !userPhotoImage) {
                        photoInputRef.current?.click();
                      } else {
                        update("theme", id);
                      }
                    }}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-medium transition ${
                      config.theme === id
                        ? "border-[#C1EE69] bg-[#C1EE69]/15 text-[#C1EE69]"
                        : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25"
                    }`}
                  >
                    <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{label}</span>
                  </button>
                ))}
              </div>

              {/* User Photo Upload Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
                <span className="text-[11px] text-slate-400">{labels.privacyTip}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-lime-400/35 bg-lime-400/12 px-3 py-1.5 text-xs font-semibold text-lime-200 transition hover:bg-lime-400/20 disabled:opacity-60"
                  >
                    <Camera className="size-3.5" aria-hidden="true" />
                    <span>
                      {busy
                        ? labels.preparingPhoto
                        : userPhotoImage
                          ? labels.changePhoto
                          : labels.addPhoto}
                    </span>
                  </button>
                  {userPhotoImage && (
                    <button
                      type="button"
                      onClick={clearPhoto}
                      className="rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-white/10"
                    >
                      {labels.removePhoto}
                    </button>
                  )}
                </div>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept={UNIVERSAL_IMAGE_ACCEPT}
                  onChange={(e) => void handlePhotoSelect(e)}
                  className="hidden"
                />
                <input
                  ref={selfieInputRef}
                  type="file"
                  accept="image/*"
                  capture="user"
                  onChange={(e) => void handlePhotoSelect(e)}
                  className="hidden"
                />
                <input
                  ref={rearCameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => void handlePhotoSelect(e)}
                  className="hidden"
                />
              </div>

              {/* Suggested Real-Environment Backdrop Picker */}
              {config.theme === "scene" && (
                <div>
                  <span className="mb-2 block text-xs font-medium text-slate-300">
                    {labels.suggestedTitle}
                  </span>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {STORY_BACKDROP_SCENES.map((scene) => {
                      const active = activeScene.id === scene.id;
                      return (
                        <button
                          key={scene.id}
                          type="button"
                          onClick={() => {
                            setCustomSceneSelected(true);
                            update("suggestedSceneId", scene.id);
                          }}
                          className={`group relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border text-left transition ${
                            active
                              ? "border-[#C1EE69] ring-2 ring-[#C1EE69]/40"
                              : "border-white/15 opacity-80 hover:opacity-100"
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={scene.src}
                            alt={scene.label}
                            className="h-full w-full object-cover"
                          />
                          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent px-1.5 pb-1 pt-3 text-[10px] font-bold leading-tight text-white">
                            {scene.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Positive Athlete Trait / Compliment Picker */}
              <div>
                <span className="mb-2 block text-xs font-medium text-slate-300">
                  {labels.traitTitle}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {ATHLETE_TRAIT_PRESETS.map((trait) => {
                    const active = (config.athleteTrait || "").toUpperCase() === trait;
                    return (
                      <button
                        key={trait}
                        type="button"
                        onClick={() => {
                          setCustomTraitSelected(true);
                          update("athleteTrait", trait);
                        }}
                        className={`rounded-full border px-2.5 py-1 text-[10px] font-bold tracking-wider transition ${
                          active
                            ? "border-[#C1EE69] bg-[#C1EE69] text-[#07120A]"
                            : "border-white/12 bg-white/[0.03] text-slate-300 hover:border-white/30"
                        }`}
                      >
                        ✦ {trait}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Customizable Fields */}
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block sm:col-span-2">
                  <span className="mb-1 block text-xs text-slate-300">{labels.headline}</span>
                  <input
                    type="text"
                    maxLength={72}
                    value={config.title}
                    onChange={(e) => update("title", e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white focus:border-[#C1EE69] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs text-slate-300">{labels.sport}</span>
                  <select
                    value={config.sport}
                    onChange={(e) => update("sport", e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white focus:border-[#C1EE69] focus:outline-none"
                  >
                    {getSortedSports(locale).map((item) => (
                      <option key={item.id} value={item.name}>
                        {translateSportName(locale, item.name)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs text-slate-300">{labels.city}</span>
                  <input
                    type="text"
                    maxLength={40}
                    value={config.city}
                    onChange={(e) => update("city", e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white focus:border-[#C1EE69] focus:outline-none"
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="mb-1 block text-xs text-slate-300">{labels.location}</span>
                  <input
                    type="text"
                    maxLength={72}
                    value={config.location}
                    onChange={(e) => update("location", e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white focus:border-[#C1EE69] focus:outline-none"
                  />
                </label>

                {config.mode === "match_recap" && (
                  <>
                    <label className="block">
                      <span className="mb-1 block text-xs text-slate-300">{labels.teamA}</span>
                      <input
                        type="text"
                        maxLength={28}
                        value={config.teamA}
                        onChange={(e) => update("teamA", e.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white focus:border-[#C1EE69] focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-xs text-slate-300">{labels.teamB}</span>
                      <input
                        type="text"
                        maxLength={28}
                        value={config.teamB}
                        onChange={(e) => update("teamB", e.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white focus:border-[#C1EE69] focus:outline-none"
                      />
                    </label>
                    <label className="block sm:col-span-2">
                      <span className="mb-1 block text-xs text-slate-300">{labels.score}</span>
                      <input
                        type="text"
                        maxLength={26}
                        value={config.score}
                        onChange={(e) => update("score", e.target.value)}
                        placeholder="6-4 · 7-5"
                        className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm font-bold text-[#C1EE69] focus:border-[#C1EE69] focus:outline-none"
                      />
                    </label>
                  </>
                )}

                <div className="grid grid-cols-3 gap-2 sm:col-span-2">
                  <label className="block">
                    <span className="mb-1 block text-xs text-slate-300">{labels.duration}</span>
                    <input
                      type="number"
                      min={10}
                      max={600}
                      step={5}
                      value={config.durationMinutes}
                      onChange={(e) => update("durationMinutes", Number(e.target.value) || 60)}
                      className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white focus:border-[#C1EE69] focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs text-slate-300">{labels.athletes}</span>
                    <input
                      type="number"
                      min={1}
                      max={200}
                      value={config.athletesCount}
                      onChange={(e) => update("athletesCount", Number(e.target.value) || 1)}
                      className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white focus:border-[#C1EE69] focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs text-slate-300">{labels.maxSpots}</span>
                    <input
                      type="number"
                      min={1}
                      max={200}
                      value={config.maxParticipants}
                      onChange={(e) => update("maxParticipants", Number(e.target.value) || 4)}
                      className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white focus:border-[#C1EE69] focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block sm:col-span-2">
                  <span className="mb-1 block text-xs text-slate-300">{labels.vibeNote}</span>
                  <input
                    type="text"
                    maxLength={96}
                    value={config.vibeNote}
                    onChange={(e) => update("vibeNote", e.target.value)}
                    placeholder={labels.vibePlaceholder}
                    className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white focus:border-[#C1EE69] focus:outline-none"
                  />
                </label>
              </div>
            </div>

            {/* Export Actions */}
            <div className="space-y-2.5 border-t border-white/10 pt-3">
              {error && (
                <p role="alert" className="rounded-xl bg-red-500/15 px-3 py-2 text-xs text-red-300">
                  {error}
                </p>
              )}
              {feedback && (
                <p
                  role="status"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-lime-400/15 px-3 py-2 text-xs font-medium text-lime-200"
                >
                  <Check className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{feedback}</span>
                </p>
              )}

              <button
                type="button"
                disabled={busy}
                onClick={() => void handleNativeShare()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#C1EE69] px-4 py-3 text-sm font-extrabold text-[#07120A] transition hover:bg-[#d2f58a] disabled:opacity-50"
              >
                <Share2 className="size-4" aria-hidden="true" />
                <span>{labels.shareBtn}</span>
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleDownload()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-white/10 disabled:opacity-50"
                >
                  <Download className="size-3.5" aria-hidden="true" />
                  <span>{labels.downloadBtn}</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleCopyClipboard()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-white/10 disabled:opacity-50"
                >
                  <Copy className="size-3.5" aria-hidden="true" />
                  <span>{labels.copyBtn}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
