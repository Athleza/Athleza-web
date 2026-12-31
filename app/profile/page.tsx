"use client";

import Link from "next/link";
import Image from "next/image";
import {
  ChangeEvent,
  FormEvent,
  useEffect,
  useState,
} from "react";
import { useRouter } from "next/navigation";

import { useI18n } from "@/components/providers/i18n-provider";
import { useAuth } from "@/hooks/use-auth";
import { resolveCityCoordinates } from "@/lib/geo/cities";
import { translateLanguageName, translateLookingFor } from "@/lib/i18n";
import { APP_NAME } from "@/lib/site-config";
import {
  normalizeUploadedImage,
  UNIVERSAL_IMAGE_ACCEPT,
} from "@/lib/media/normalize-image";
import { safeStorageImageUrl } from "@/lib/supabase/storage-url";
import { AvatarEditorModal } from "@/components/profile/avatar-editor-modal";
import { ProfileZonePicker } from "@/components/map/profile-zone-picker";

const languageOptions = [
  "English",
  "French",
  "German",
  "Italian",
  "Spanish",
  "Persian",
  "Chinese",
  "Arabic",
  "Portuguese",
  "Turkish",
  "Russian",
  "Dutch",
  "Japanese",
  "Korean",
];

const lookingForOptions = [
  "Sports partner",
  "Training buddy",
  "Team",
  "Group activities",
  "Friendship",
  "Coach",
  "Students",
  "Professional networking",
  "Dating",
];

const MAX_AVATAR_UPLOAD_BYTES = 15 * 1024 * 1024;

function avatarObjectPath(value: string | null) {
  if (!value) return null;
  const marker = "/storage/v1/object/public/avatars/";
  const markerIndex = value.indexOf(marker);
  if (markerIndex === -1) return null;

  try {
    return decodeURIComponent(
      value.slice(markerIndex + marker.length).split("?")[0],
    );
  } catch {
    return null;
  }
}

export default function ProfilePage() {
  const router = useRouter();
  const { supabase, user, isAuthLoading } = useAuth();
  const { locale, messages, details, catalog, engagement, format } = useI18n();
  const t = messages.profile;
  const pf = details.profileFull;

  const [userId, setUserId] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [cityName, setCityName] = useState("");
  const [countryName, setCountryName] = useState("");
  const [languages, setLanguages] = useState<string[]>([]);
  const [lookingFor, setLookingFor] = useState<string[]>([]);
  const [searchRadius, setSearchRadius] = useState(10);
  const [locationVisibility, setLocationVisibility] = useState("city");
  const [profileVisibility, setProfileVisibility] = useState("public");
  const [readyThisWeek, setReadyThisWeek] = useState(false);
  const [showOnMap, setShowOnMap] = useState(false);
  const [approxLat, setApproxLat] = useState<number | null>(null);
  const [approxLng, setApproxLng] = useState<number | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isPreparingAvatar, setIsPreparingAvatar] = useState(false);
  const [isRemovingAvatar, setIsRemovingAvatar] = useState(false);
  const [cropImageUrl, setCropImageUrl] =
    useState<string | null>(null);

  const [birthDate, setBirthDate] = useState<string | null>(null);

  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    return () => {
      if (cropImageUrl) URL.revokeObjectURL(cropImageUrl);
    };
  }, [cropImageUrl]);

  useEffect(() => {
    let ignore = false;

    async function loadProfile() {
      if (isAuthLoading) return;

      if (!user) {
        router.replace("/login");
        return;
      }

      const userBirthDate = user.user_metadata?.birth_date || null;

      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      if (ignore) return;

      setUserId(user.id);
      setBirthDate(userBirthDate);

      if (error) {
        setMessage("Your profile could not be loaded. Please try again.");
        setIsLoading(false);
        return;
      }

      if (data) {
        setDisplayName(data.display_name || "");
        setAvatarUrl(data.avatar_url || null);
        setBio(data.bio || "");
        setCityName(data.city_name || "");
        setCountryName(data.country_name || "");
        setLanguages(data.languages || []);
        setLookingFor(data.looking_for || []);
        setSearchRadius(data.search_radius_km || 10);
        setLocationVisibility(data.location_visibility || "city");
        setProfileVisibility(data.profile_visibility || "public");
        setShowOnMap(Boolean((data as { show_on_map?: boolean | null }).show_on_map));
        if (
          typeof data.latitude === "number" &&
          typeof data.longitude === "number"
        ) {
          setApproxLat(Number(data.latitude.toFixed(2)));
          setApproxLng(Number(data.longitude.toFixed(2)));
        } else {
          const fallbackPoint = resolveCityCoordinates(
            data.city_name || "",
            data.country_name || "",
          );
          if (fallbackPoint) {
            setApproxLat(fallbackPoint.lat);
            setApproxLng(fallbackPoint.lng);
          }
        }
        const isReadyActive =
          Boolean((data as { ready_this_week?: boolean }).ready_this_week) &&
          (!(data as { ready_until?: string | null }).ready_until ||
            new Date((data as { ready_until?: string | null }).ready_until!).getTime() > Date.now());
        setReadyThisWeek(isReadyActive);
        setBirthDate(data.birth_date || userBirthDate);
      } else {
        setDisplayName(user.user_metadata?.first_name || "");
        setBirthDate(userBirthDate);
      }

      setIsLoading(false);
    }

    void loadProfile();

    return () => {
      ignore = true;
    };
  }, [isAuthLoading, router, supabase, user]);

  function toggleLanguage(language: string) {
    setLanguages((current) =>
      current.includes(language)
        ? current.filter((item) => item !== language)
        : [...current, language]
    );
  }

  function toggleLookingFor(option: string) {
    setLookingFor((current) =>
      current.includes(option)
        ? current.filter((item) => item !== option)
        : [...current, option]
    );
  }

  async function handleAvatarSelect(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) {
      return;
    }

    setMessage("");
    setIsPreparingAvatar(true);
    try {
      const normalized = await normalizeUploadedImage(file, {
        maxOutputBytes: MAX_AVATAR_UPLOAD_BYTES,
        maxDimension: 2400,
      });
      if (!normalized.ok) {
        setMessage(normalized.error);
        return;
      }

      const objectUrl = URL.createObjectURL(normalized.file);
      setCropImageUrl(objectUrl);
    } finally {
      setIsPreparingAvatar(false);
    }
  }

  async function handleEditCurrentAvatar() {
    const safeUrl = safeStorageImageUrl(avatarUrl);
    if (!safeUrl || isUploadingAvatar || isRemovingAvatar) return;

    setMessage("");
    try {
      const response = await fetch(safeUrl, { mode: "cors", cache: "no-store" });
      if (!response.ok) throw new Error("fetch_failed");
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      setCropImageUrl(objectUrl);
    } catch {
      setMessage("Could not load your current photo into the editor. Choose a photo from your device instead.");
    }
  }

  async function uploadAvatarFile(file: File): Promise<boolean> {
    if (!userId) {
      setMessage("Your profile is not ready yet. Please try again.");
      return false;
    }

    if (!file.type.startsWith("image/")) {
      setMessage("Please select an image file.");
      return false;
    }

    if (file.size > MAX_AVATAR_UPLOAD_BYTES) {
      setMessage("Edited profile photo must be smaller than 15 MB.");
      return false;
    }

    setMessage("");
    setIsUploadingAvatar(true);

    const previousAvatarUrl = avatarUrl;
    const cacheKey = crypto.randomUUID();
    const filePath = `${userId}/avatar-${cacheKey}.jpg`;
    let uploaded = false;

    try {
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, {
          cacheControl: "31536000",
          contentType: "image/jpeg",
          upsert: false,
        });

      if (uploadError) {
        setMessage("Your profile photo could not be uploaded. Please try again.");
        return false;
      }
      uploaded = true;

      const {
        data: { publicUrl },
      } = supabase.storage
        .from("avatars")
        .getPublicUrl(filePath);
      const versionedPublicUrl = `${publicUrl}?v=${cacheKey}`;

      const { data: updatedProfile, error: profileError } = await supabase
        .from("profiles")
        .update({
          avatar_url: versionedPublicUrl,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId)
        .select("avatar_url")
        .single();

      if (
        profileError
        || !updatedProfile
        || updatedProfile.avatar_url !== versionedPublicUrl
      ) {
        await cleanupAvatar(filePath);
        setMessage("Your profile photo was uploaded, but the profile could not be updated.");
        return false;
      }

      setAvatarUrl(versionedPublicUrl);
      setMessage("Profile photo uploaded successfully.");
      router.refresh();

      const previousPath = avatarObjectPath(previousAvatarUrl);
      if (previousPath && previousPath !== filePath) {
        void cleanupAvatar(previousPath).then((cleaned) => {
          if (!cleaned) console.warn("The previous profile photo could not be cleaned up.");
        });
      }

      return true;
    } catch {
      if (uploaded) await cleanupAvatar(filePath);
      setMessage("Your profile photo could not be saved. Please try again.");
      return false;
    } finally {
      setIsUploadingAvatar(false);
    }
  }

  async function cleanupAvatar(path: string) {
    try {
      const response = await fetch("/api/profile/avatar", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path }),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  async function handleRemoveAvatar() {
    if (!userId || !avatarUrl || isUploadingAvatar || isRemovingAvatar) {
      return;
    }

    setMessage("");
    setIsRemovingAvatar(true);

    const previousPath = avatarObjectPath(avatarUrl);

    try {
      const { data: updatedProfile, error: profileError } = await supabase
        .from("profiles")
        .update({
          avatar_url: null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId)
        .select("avatar_url")
        .single();

      if (profileError || !updatedProfile || updatedProfile.avatar_url !== null) {
        setMessage("Your profile photo could not be removed. Please try again.");
        return;
      }

      setAvatarUrl(null);
      setMessage("Profile photo removed successfully.");
      router.refresh();

      if (previousPath) {
        void cleanupAvatar(previousPath).then((cleaned) => {
          if (!cleaned) {
            console.warn("The removed profile photo could not be cleaned up.");
          }
        });
      }
    } catch {
      setMessage("Your profile photo could not be removed. Please try again.");
    } finally {
      setIsRemovingAvatar(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!userId) return;

    if (!displayName.trim()) {
      setMessage("Please enter a display name.");
      return;
    }

    if (!cityName.trim()) {
      setMessage("Please enter your city.");
      return;
    }

    if (languages.length === 0) {
      setMessage("Please select at least one language.");
      return;
    }

    if (lookingFor.length === 0) {
      setMessage("Please select at least one connection type.");
      return;
    }

    setMessage("");
    setIsSaving(true);

    const allowMapCoords = showOnMap && locationVisibility !== "hidden";

    let coords =
      !allowMapCoords
        ? null
        : approxLat !== null && approxLng !== null
          ? {
              lat: Number(approxLat.toFixed(2)),
              lng: Number(approxLng.toFixed(2)),
              isApproximate: true,
            }
          : resolveCityCoordinates(cityName.trim(), countryName.trim());

    if (!coords && allowMapCoords && cityName.trim()) {
      try {
        const params = new URLSearchParams({
          city: cityName.trim(),
          country: countryName.trim(),
        });
        const geoRes = await fetch(`/api/geo/resolve?${params.toString()}`);
        const geoJson = (await geoRes.json().catch(() => null)) as {
          point?: { lat: number; lng: number } | null;
        } | null;
        if (geoJson?.point) {
          coords = {
            lat: geoJson.point.lat,
            lng: geoJson.point.lng,
            isApproximate: true,
          };
        }
      } catch {
        // Keep null if geocoder is unavailable.
      }
    }

    const basePayload = {
      id: userId,
      display_name: displayName.trim(),
      avatar_url: avatarUrl,
      birth_date: birthDate,
      bio: bio.trim() || null,
      city_name: cityName.trim(),
      country_name: countryName.trim() || null,
      latitude: coords ? coords.lat : null,
      longitude: coords ? coords.lng : null,
      languages,
      looking_for: lookingFor,
      search_radius_km: searchRadius,
      location_visibility: locationVisibility,
      profile_visibility: profileVisibility,
      dating_enabled: lookingFor.includes("Dating"),
      updated_at: new Date().toISOString(),
    };

    const readyPayload = {
      ...basePayload,
      ready_this_week: readyThisWeek,
      ready_until: readyThisWeek
        ? new Date(Date.now() + 7 * 24 * 3_600_000).toISOString()
        : null,
      show_on_map: allowMapCoords,
    };

    let { error } = await supabase.from("profiles").upsert(readyPayload);
    if (error && (error.code === "42703" || error.code === "PGRST204")) {
      const retry = await supabase.from("profiles").upsert(basePayload);
      error = retry.error;
    }

    if (error) {
      setMessage("Your profile could not be saved. Please try again.");
      setIsSaving(false);
      return;
    }

    setMessage("Profile saved successfully.");
    setIsSaving(false);
  }

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-transparent text-white">
        <p className="text-slate-400">{pf.loadingProfile}</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-transparent text-white">
      <section className="mx-auto max-w-4xl px-6 py-14">
        <div className="mb-10">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-lime-400">
            {t.eyebrow}
          </p>

          <h1 className="mt-4 text-4xl font-bold">
            {t.title}
          </h1>

          <p className="mt-4 max-w-2xl text-slate-400">
            {t.subtitle}
          </p>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          <Link
            href="/profile/sports"
            className="rounded-2xl border border-white/10 bg-slate-900 p-5 transition hover:border-lime-400/50"
          >
            <p className="text-sm text-slate-400">{t.sportsCardLabel}</p>

            <h2 className="mt-2 text-xl font-semibold">
              {t.sportsCardTitle}
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              {t.sportsCardDesc}
            </p>
          </Link>

          <Link
            href="/profile/availability"
            className="rounded-2xl border border-white/10 bg-slate-900 p-5 transition hover:border-lime-400/50"
          >
            <p className="text-sm text-slate-400">
              {t.availabilityCardLabel}
            </p>

            <h2 className="mt-2 text-xl font-semibold">
              {t.availabilityCardTitle}
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              {t.availabilityCardDesc}
            </p>
          </Link>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-8 rounded-3xl border border-white/10 bg-white/5 p-6 sm:p-8"
        >
          <section className="border-t border-white/10 pt-8">
            <h2 className="text-xl font-semibold">{t.photoSectionTitle}</h2>

            <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-slate-900">
                {avatarUrl ? (
                  <Image
                    key={avatarUrl}
                    src={avatarUrl}
                    alt="Profile"
                    width={112}
                    height={112}
                    unoptimized
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-4xl font-bold text-lime-400">
                    {displayName.trim().charAt(0).toUpperCase() || "?"}
                  </span>
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <label
                    htmlFor="avatar"
                    className={`inline-flex rounded-xl bg-lime-400 px-5 py-3 font-semibold text-slate-950 transition hover:bg-lime-300 ${
                      isUploadingAvatar || isPreparingAvatar || isRemovingAvatar
                        ? "cursor-not-allowed opacity-50"
                        : "cursor-pointer"
                    }`}
                  >
                    {isUploadingAvatar
                      ? t.uploadingPhoto
                      : isPreparingAvatar
                        ? locale === "fr"
                          ? "Préparation…"
                          : locale === "fa"
                            ? "در حال آماده‌سازی عکس…"
                            : "Preparing photo…"
                        : t.choosePhoto}
                  </label>

                  {avatarUrl ? (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleEditCurrentAvatar()}
                        disabled={isUploadingAvatar || isRemovingAvatar}
                        className="inline-flex cursor-pointer rounded-xl border border-lime-400/35 bg-lime-400/10 px-5 py-3 font-semibold text-lime-200 transition hover:bg-lime-400/20 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {locale === "fr" ? "Éditer la photo" : locale === "fa" ? "ویرایش عکس فعلی" : "Edit current photo"}
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleRemoveAvatar()}
                        disabled={isUploadingAvatar || isRemovingAvatar}
                        className="inline-flex cursor-pointer rounded-xl border border-red-400/30 bg-red-500/10 px-5 py-3 font-semibold text-red-200 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isRemovingAvatar ? t.removingPhoto : t.removePhoto}
                      </button>
                    </>
                  ) : null}
                </div>

                <input
                  id="avatar"
                  type="file"
                  accept={UNIVERSAL_IMAGE_ACCEPT}
                  onChange={(event) => void handleAvatarSelect(event)}
                  disabled={isUploadingAvatar || isPreparingAvatar || isRemovingAvatar}
                  className="hidden"
                />

                <p className="mt-3 text-sm text-slate-500">
                  {t.photoHint}
                </p>
              </div>
            </div>
          </section>

          <section className="border-t border-white/10 pt-8">
            <h2 className="text-xl font-semibold">{pf.basicInfo}</h2>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="displayName"
                  className="mb-2 block text-sm text-slate-300"
                >
                  {pf.displayNameLabel}
                </label>

                <input
                  id="displayName"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  placeholder={pf.displayNamePlaceholder}
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-3 outline-none focus:border-lime-400"
                />
              </div>

              <div>
                <label
                  htmlFor="birthDate"
                  className="mb-2 block text-sm text-slate-300"
                >
                  {pf.birthDateLabel}
                </label>

                <input
                  id="birthDate"
                  type="date"
                  value={birthDate || ""}
                  onChange={(event) => setBirthDate(event.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-3 outline-none transition focus:border-lime-400"
                />

                <p className="mt-2 text-xs text-slate-500">
                  {pf.birthDateHint}
                </p>
              </div>

              <div>
                <label
                  htmlFor="city"
                  className="mb-2 block text-sm text-slate-300"
                >
                  {pf.cityLabel}
                </label>

                <input
                  id="city"
                  value={cityName}
                  onChange={(event) => {
                    const nextCity = event.target.value;
                    setCityName(nextCity);
                    const matched = resolveCityCoordinates(nextCity, countryName);
                    setApproxLat(matched ? matched.lat : null);
                    setApproxLng(matched ? matched.lng : null);
                  }}
                  placeholder={pf.cityPlaceholder}
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-3 outline-none focus:border-lime-400"
                />
              </div>

              <div>
                <label
                  htmlFor="country"
                  className="mb-2 block text-sm text-slate-300"
                >
                  {pf.countryLabel}
                </label>

                <input
                  id="country"
                  value={countryName}
                  onChange={(event) => setCountryName(event.target.value)}
                  placeholder={messages.common.optional}
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-3 outline-none focus:border-lime-400"
                />
              </div>

              <div>
                <label
                  htmlFor="radius"
                  className="mb-2 block text-sm text-slate-300"
                >
                  {pf.searchRadiusLabel}
                </label>

                <select
                  id="radius"
                  value={searchRadius}
                  onChange={(event) =>
                    setSearchRadius(Number(event.target.value))
                  }
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-3 outline-none focus:border-lime-400"
                >
                  <option value={1}>1 km</option>
                  <option value={3}>3 km</option>
                  <option value={5}>5 km</option>
                  <option value={10}>10 km</option>
                  <option value={20}>20 km</option>
                  <option value={50}>50 km</option>
                </select>
              </div>
            </div>

            {locationVisibility !== "hidden" && (
              <div className="mt-6 space-y-3">
                <label className="flex cursor-pointer items-start justify-between gap-4 rounded-2xl border border-white/10 bg-slate-900 p-4">
                  <div>
                    <p className="text-sm font-medium text-white">
                      {engagement.map.showOnMapLabel}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {engagement.map.showOnMapHint}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={showOnMap}
                    onChange={(event) => setShowOnMap(event.target.checked)}
                    className="mt-1 h-5 w-5 accent-lime-400"
                  />
                </label>

                {showOnMap && (
                  <ProfileZonePicker
                    latitude={approxLat}
                    longitude={approxLng}
                    searchRadiusKm={searchRadius}
                    onSelectZone={({ lat, lng, city, country }) => {
                      setApproxLat(lat);
                      setApproxLng(lng);
                      if (city) setCityName(city);
                      if (country) setCountryName(country);
                    }}
                  />
                )}
              </div>
            )}

            <div className="mt-5">
              <label
                htmlFor="bio"
                className="mb-2 block text-sm text-slate-300"
              >
                {pf.bioLabel}
                <span className="ms-2 text-slate-500">{messages.common.optional}</span>
              </label>

              <textarea
                id="bio"
                value={bio}
                onChange={(event) => setBio(event.target.value)}
                maxLength={300}
                rows={4}
                placeholder={pf.bioPlaceholder}
                className="w-full resize-none rounded-xl border border-white/10 bg-slate-900 px-4 py-3 outline-none focus:border-lime-400"
              />

              <p className="mt-2 text-end text-xs text-slate-500">
                {bio.length}/300
              </p>
            </div>

            <section className="border-t border-white/10 pt-8">
              <h2 className="text-xl font-semibold">{pf.languagesLabel}</h2>

              <p className="mt-2 text-sm text-slate-400">
                {catalog.ui.selectLanguagesHint}
              </p>

              <div className="mt-5 flex flex-wrap gap-3">
                {languageOptions.map((language) => {
                  const selected = languages.includes(language);

                  return (
                    <button
                      key={language}
                      type="button"
                      onClick={() => toggleLanguage(language)}
                      className={`rounded-full border px-4 py-2 text-sm transition ${selected
                        ? "border-lime-400 bg-lime-400 text-slate-950"
                        : "border-white/10 bg-slate-900 text-slate-300 hover:border-white/30"
                        }`}
                    >
                      {translateLanguageName(locale, language)}
                    </button>
                  );
                })}
              </div>
            </section>

          </section>

          <section className="border-t border-white/10 pt-8">
            <h2 className="text-xl font-semibold">
              {pf.lookingForLabel}
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              {pf.lookingForHint}
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {lookingForOptions.map((option) => {
                const selected = lookingFor.includes(option);

                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => toggleLookingFor(option)}
                    className={`rounded-xl border px-4 py-3 text-start transition ${selected
                      ? "border-lime-400 bg-lime-400/10 text-lime-300"
                      : "border-white/10 bg-slate-900 text-slate-300 hover:border-white/30"
                      }`}
                  >
                    {translateLookingFor(locale, option)}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="border-t border-white/10 pt-8">
            <h2 className="text-xl font-semibold">{engagement.trust.readyTitle}</h2>
            <label className="mt-4 flex cursor-pointer items-start justify-between gap-4 rounded-2xl border border-white/10 bg-slate-900 p-4">
              <div>
                <p className="font-medium text-white">{engagement.trust.readyToggleLabel}</p>
                <p className="mt-1 text-sm text-slate-400">{engagement.trust.readyToggleHint}</p>
              </div>
              <input
                type="checkbox"
                checked={readyThisWeek}
                onChange={(event) => setReadyThisWeek(event.target.checked)}
                className="mt-1 h-5 w-5 accent-lime-400"
              />
            </label>
          </section>

          <section className="border-t border-white/10 pt-8">
            <h2 className="text-xl font-semibold">{pf.privacySectionLabel}</h2>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  {pf.locationVisLabel}
                </label>

                <select
                  value={locationVisibility}
                  onChange={(event) =>
                    setLocationVisibility(event.target.value)
                  }
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-3 outline-none focus:border-lime-400"
                >
                  <option value="city">{pf.visCity}</option>
                  <option value="approximate">{pf.visApprox}</option>
                  <option value="distance">{pf.visDistance}</option>
                  <option value="hidden">{pf.visHidden}</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  {pf.profileVisLabel}
                </label>

                <select
                  value={profileVisibility}
                  onChange={(event) =>
                    setProfileVisibility(event.target.value)
                  }
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-3 outline-none focus:border-lime-400"
                >
                  <option value="public">{format(pf.visPublic, { appName: APP_NAME })}</option>
                  <option value="connections">{pf.visConnections}</option>
                  <option value="private">{pf.visPrivate}</option>
                </select>
              </div>
            </div>

            {locationVisibility !== "hidden" && (
              <div className="mt-6 space-y-3">
                <label className="flex cursor-pointer items-start justify-between gap-4 rounded-2xl border border-white/10 bg-slate-900 p-4">
                  <div>
                    <p className="text-sm font-medium text-white">
                      {engagement.map.showOnMapLabel}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {engagement.map.showOnMapHint}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={showOnMap}
                    onChange={(event) => setShowOnMap(event.target.checked)}
                    className="mt-1 h-5 w-5 accent-lime-400"
                  />
                </label>

                {showOnMap && (
                  <ProfileZonePicker
                    latitude={approxLat}
                    longitude={approxLng}
                    searchRadiusKm={searchRadius}
                    onSelectZone={({ lat, lng, city, country }) => {
                      setApproxLat(lat);
                      setApproxLng(lng);
                      if (city) setCityName(city);
                      if (country) setCountryName(country);
                    }}
                  />
                )}
              </div>
            )}

            <div className="mt-5">
              <Link
                href="/settings/account"
                className="text-sm font-medium text-slate-400 underline hover:text-white"
              >
                {pf.accountSettingsLink}
              </Link>
            </div>
          </section>

          {message && (
            <p
              className={`rounded-xl px-4 py-3 text-sm ${message.includes("successfully")
                ? "bg-lime-400/10 text-lime-300"
                : "bg-red-500/10 text-red-300"
                }`}
            >
              {message}
            </p>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
            <Link
              href="/dashboard"
              className="rounded-xl border border-white/10 px-6 py-3 text-center font-medium text-slate-300 hover:bg-white/5"
            >
              {t.skipForNow}
            </Link>

            <button
              type="submit"
              disabled={isSaving}
              className="rounded-xl bg-lime-400 px-7 py-3 font-semibold text-slate-950 hover:bg-lime-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? t.saving : t.saveAndContinue}
            </button>
          </div>
        </form>
      </section>
      {cropImageUrl && (
        <AvatarEditorModal
          imageSource={cropImageUrl}
          isUploading={isUploadingAvatar}
          statusMessage={message}
          onCancel={() => setCropImageUrl(null)}
          onSave={async (editedFile) => {
            const saved = await uploadAvatarFile(editedFile);
            if (saved) setCropImageUrl(null);
          }}
        />
      )}
    </main>
  );
}
