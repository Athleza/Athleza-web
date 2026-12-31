"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import {
  Camera,
  Check,
  Copy,
  Download,
  Flame,
  Layers,
  Share2,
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
  drawStoryCardToCanvas,
  exportStoryCardPng,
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
  themeDark: string;
  themePhoto: string;
  themeSticker: string;
  addPhoto: string;
  changePhoto: string;
  removePhoto: string;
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
      subtitle: "Créez une carte 9:16 prête pour Instagram Story (format Strava + score d’équipe).",
      modeFlex: "Fin de séance",
      modeMatch: "Score du match",
      modeSpots: "Places dispo",
      themeDark: "Athleza Dark",
      themePhoto: "Votre photo",
      themeSticker: "Sticker transparent",
      addPhoto: "Ajouter ma photo",
      changePhoto: "Changer la photo",
      removePhoto: "Retirer",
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
      stickerTip: "Astuce : en mode Sticker transparent, copiez ou téléchargez le PNG pour le poser sur n’importe quelle photo ou vidéo Instagram.",
      privacyTip: "100 % privé : votre photo reste sur votre appareil et n’est jamais envoyée sur nos serveurs.",
    };
  }

  if (locale === "fa") {
    return {
      title: "استودیو کارت استوری Athleza",
      subtitle: "کارت ۹:۱۶ آماده استوری اینستاگرام بساز (سبک Strava + اسکوربورد بازی + دعوت به نفر آخر).",
      modeFlex: "پایان تمرین 🔥",
      modeMatch: "نتیجه بازی 🏆",
      modeSpots: "نفر کم داریم 👥",
      themeDark: "تم دارک Athleza",
      themePhoto: "روی عکس خودت",
      themeSticker: "استیکر شفاف",
      addPhoto: "انتخاب عکس از گالری",
      changePhoto: "تعویض عکس",
      removePhoto: "حذف عکس",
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
      downloadBtn: "دانلود PNG فول‌اچ‌دی",
      copyBtn: "کپی استیکر",
      copiedMsg: "کپی شد! الان مستقیم توی استوری اینستاگرام Paste کن.",
      downloadedMsg: "کارت فول‌اچ‌دی (1080×1920) دانلود شد!",
      sharedMsg: "با موفقیت به اشتراک گذاشته شد!",
      stickerTip: "نکته: در حالت «استیکر شفاف» پس‌زمینه کاملاً بی‌رنگه و مثل Strava مستقیم روی عکس یا ویدیوی استوریت می‌شینه.",
      privacyTip: "۱۰۰٪ خصوصی: عکس تو اصلاً روی سرور آپلود نمی‌شود و همان‌جا داخل گوشی ساخته می‌شود.",
    };
  }

  return {
    title: "Athleza Story Card Studio",
    subtitle: "Create a 9:16 Instagram Story card — Strava-style overlay, match scoreboard, or spots-open invite.",
    modeFlex: "Workout Flex",
    modeMatch: "Match Score",
    modeSpots: "Spots Open",
    themeDark: "Athleza Dark",
    themePhoto: "My Photo",
    themeSticker: "Transparent Sticker",
    addPhoto: "Add workout photo",
    changePhoto: "Change photo",
    removePhoto: "Remove",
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
    stickerTip: "Tip: Transparent Sticker exports a clean PNG overlay you can drop onto any Instagram Story photo or video.",
    privacyTip: "100% private: your workout photo is rendered locally on your device and never uploaded.",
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

  const [config, setConfig] = useState<StoryCardConfig>({
    mode: initialMode,
    theme: initialConfig?.theme ?? "dark",
    sport: initialConfig?.sport ?? "Padel",
    title: initialConfig?.title ?? "Evening Padel Doubles",
    location: initialConfig?.location ?? "4PADEL Toulouse",
    city: initialConfig?.city ?? "Toulouse",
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
    verifiedOnSite: Boolean(initialConfig?.verifiedOnSite),
  });

  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoImage, setPhotoImage] = useState<HTMLImageElement | null>(null);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (photoUrl) URL.revokeObjectURL(photoUrl);
    };
  }, [photoUrl]);

  // Live instant re-render of the 1080x1920 preview canvas
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawStoryCardToCanvas(ctx, config, photoImage);
  }, [config, photoImage]);

  function update<K extends keyof StoryCardConfig>(key: K, value: StoryCardConfig[K]) {
    setFeedback("");
    setConfig((prev) => ({ ...prev, [key]: value }));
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
          setPhotoImage(img);
          setConfig((prev) => ({ ...prev, theme: "photo" }));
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
    setPhotoImage(null);
    setConfig((prev) => (prev.theme === "photo" ? { ...prev, theme: "dark" } : prev));
  }

  async function handleDownload() {
    setBusy(true);
    setError("");
    setFeedback("");
    try {
      const { blob, file } = await exportStoryCardPng(config, photoImage);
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
      const { file, blob } = await exportStoryCardPng(config, photoImage);
      const shareData: ShareData = {
        title: `${config.title} — Athleza`,
        text: `${config.title} (${config.sport}) on @athleza.team — https://athleza.com`,
        files: [file],
      };

      if (
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function" &&
        (!navigator.canShare || navigator.canShare({ files: [file] }))
      ) {
        await navigator.share(shareData);
        setFeedback(labels.sharedMsg);
      } else {
        // Fallback to direct HD PNG download on desktop browsers
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = file.name;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        URL.revokeObjectURL(url);
        setFeedback(labels.downloadedMsg);
      }
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") {
        setError("Could not share the Story Card. Try Download HD PNG instead.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleCopySticker() {
    setBusy(true);
    setError("");
    setFeedback("");
    try {
      const { blob } = await exportStoryCardPng(config, photoImage);
      if (
        typeof navigator !== "undefined" &&
        navigator.clipboard &&
        typeof navigator.clipboard.write === "function" &&
        typeof window !== "undefined" &&
        "ClipboardItem" in window
      ) {
        await navigator.clipboard.write([new window.ClipboardItem({ "image/png": blob })]);
        setFeedback(labels.copiedMsg);
      } else {
        // Fallback to download when browser doesn't support image clipboard
        await handleDownload();
      }
    } catch {
      setError("Clipboard image copy is restricted in this browser — use Download HD PNG instead.");
    } finally {
      setBusy(false);
    }
  }

  const modes: Array<{ id: StoryCardMode; label: string; icon: typeof Flame }> = (
    [
      { id: "session_complete" as const, label: labels.modeFlex, icon: Flame },
      { id: "match_recap" as const, label: labels.modeMatch, icon: Trophy },
      { id: "looking_for_more" as const, label: labels.modeSpots, icon: UsersRound },
    ]
  ).filter((m) => permittedModes.includes(m.id));

  const themes: Array<{ id: StoryCardTheme; label: string; icon: typeof Sparkles }> = [
    { id: "dark", label: labels.themeDark, icon: Sparkles },
    { id: "photo", label: labels.themePhoto, icon: Camera },
    { id: "sticker", label: labels.themeSticker, icon: Layers },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={labels.title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-2.5 backdrop-blur-md sm:p-5"
    >
      <div className="flex max-h-[95vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-white/12 bg-slate-950 text-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3.5 sm:px-6">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold sm:text-xl">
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
          {/* Live 9:16 Preview Stage */}
          <div className="flex flex-col items-center justify-center">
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

            {config.theme === "sticker" && (
              <p className="mt-3 max-w-xs text-center text-[11px] leading-relaxed text-slate-400">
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

              {/* Visual Theme Selector */}
              <div className="grid grid-cols-3 gap-2">
                {themes.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      if (id === "photo" && !photoImage) {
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

              {/* Photo Picker Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
                <span className="text-[11px] text-slate-400">{labels.privacyTip}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-lime-400/35 bg-lime-400/12 px-3 py-1.5 text-xs font-semibold text-lime-200 transition hover:bg-lime-400/20"
                  >
                    <Camera className="size-3.5" aria-hidden="true" />
                    <span>{photoImage ? labels.changePhoto : labels.addPhoto}</span>
                  </button>
                  {photoImage && (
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
                  onClick={() => void handleCopySticker()}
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
