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

import { useAuth } from "@/hooks/use-auth";
import { APP_NAME } from "@/lib/site-config";
import { AvatarEditorModal } from "@/components/profile/avatar-editor-modal";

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

const MAX_AVATAR_INPUT_BYTES = 25 * 1024 * 1024;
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
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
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

  function handleAvatarSelect(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (
      !file.type.startsWith("image/")
      && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)
    ) {
      setMessage("Please select an image file.");
      return;
    }

    if (file.size > MAX_AVATAR_INPUT_BYTES) {
      setMessage("Selected photo must be smaller than 25 MB.");
      return;
    }

    setMessage("");
    const objectUrl = URL.createObjectURL(file);

    setCropImageUrl(objectUrl);

    event.target.value = "";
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

    const { error } = await supabase.from("profiles").upsert({
      id: userId,
      display_name: displayName.trim(),
      avatar_url: avatarUrl,
      birth_date: birthDate,
      bio: bio.trim() || null,
      city_name: cityName.trim(),
      country_name: countryName.trim() || null,
      languages,
      looking_for: lookingFor,
      search_radius_km: searchRadius,
      location_visibility: locationVisibility,
      profile_visibility: profileVisibility,
      dating_enabled: lookingFor.includes("Dating"),
      updated_at: new Date().toISOString(),
    });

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
        <p className="text-slate-400">Loading your profile...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-transparent text-white">
      <section className="mx-auto max-w-4xl px-6 py-14">
        <div className="mb-10">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-lime-400">
            Your profile
          </p>

          <h1 className="mt-4 text-4xl font-bold">
            Tell us how you want to connect
          </h1>

          <p className="mt-4 max-w-2xl text-slate-400">
            Only a few details are required. Everything else can be completed
            later.
          </p>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          <Link
            href="/profile/sports"
            className="rounded-2xl border border-white/10 bg-slate-900 p-5 transition hover:border-lime-400/50"
          >
            <p className="text-sm text-slate-400">Sports profile</p>

            <h2 className="mt-2 text-xl font-semibold">
              Manage your sports
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Add sports, levels, goals and frequency.
            </p>
          </Link>

          <Link
            href="/profile/availability"
            className="rounded-2xl border border-white/10 bg-slate-900 p-5 transition hover:border-lime-400/50"
          >
            <p className="text-sm text-slate-400">
              Availability
            </p>

            <h2 className="mt-2 text-xl font-semibold">
              Set your availability
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Choose the days and times that usually work for you.
            </p>
          </Link>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-8 rounded-3xl border border-white/10 bg-white/5 p-6 sm:p-8"
        >
          <section className="border-t border-white/10 pt-8">
            <h2 className="text-xl font-semibold">Profile photo</h2>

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
                      isUploadingAvatar || isRemovingAvatar
                        ? "cursor-not-allowed opacity-50"
                        : "cursor-pointer"
                    }`}
                  >
                    {isUploadingAvatar ? "Uploading..." : "Choose profile photo"}
                  </label>

                  {avatarUrl ? (
                    <button
                      type="button"
                      onClick={() => void handleRemoveAvatar()}
                      disabled={isUploadingAvatar || isRemovingAvatar}
                      className="inline-flex cursor-pointer rounded-xl border border-red-400/30 bg-red-500/10 px-5 py-3 font-semibold text-red-200 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isRemovingAvatar ? "Removing..." : "Remove photo"}
                    </button>
                  ) : null}
                </div>

                <input
                  id="avatar"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                  onChange={handleAvatarSelect}
                  disabled={isUploadingAvatar || isRemovingAvatar}
                  className="hidden"
                />

                <p className="mt-3 text-sm text-slate-500">
                  JPG, PNG, WebP or HEIC up to 25 MB. Crop, rotate, and adjust before saving.
                </p>
              </div>
            </div>
          </section>

          <section className="border-t border-white/10 pt-8">
            <h2 className="text-xl font-semibold">Basic information</h2>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="displayName"
                  className="mb-2 block text-sm text-slate-300"
                >
                  Display name *
                </label>

                <input
                  id="displayName"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  placeholder="How should people call you?"
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-3 outline-none focus:border-lime-400"
                />
              </div>

              <div>
                <label
                  htmlFor="birthDate"
                  className="mb-2 block text-sm text-slate-300"
                >
                  Date of birth
                </label>

                <input
                  id="birthDate"
                  type="date"
                  value={birthDate || ""}
                  onChange={(event) => setBirthDate(event.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-3 outline-none transition focus:border-lime-400"
                />

                <p className="mt-2 text-xs text-slate-500">
                  Your full date of birth will remain private. Only your age may be shown on your public profile.
                </p>
              </div>

              <div>
                <label
                  htmlFor="city"
                  className="mb-2 block text-sm text-slate-300"
                >
                  City *
                </label>

                <input
                  id="city"
                  value={cityName}
                  onChange={(event) => setCityName(event.target.value)}
                  placeholder="Start typing your city"
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-3 outline-none focus:border-lime-400"
                />
              </div>

              <div>
                <label
                  htmlFor="country"
                  className="mb-2 block text-sm text-slate-300"
                >
                  Country
                </label>

                <input
                  id="country"
                  value={countryName}
                  onChange={(event) => setCountryName(event.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-3 outline-none focus:border-lime-400"
                />
              </div>

              <div>
                <label
                  htmlFor="radius"
                  className="mb-2 block text-sm text-slate-300"
                >
                  Search radius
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

            <div className="mt-5">
              <label
                htmlFor="bio"
                className="mb-2 block text-sm text-slate-300"
              >
                Short introduction
                <span className="ml-2 text-slate-500">Optional</span>
              </label>

              <textarea
                id="bio"
                value={bio}
                onChange={(event) => setBio(event.target.value)}
                maxLength={300}
                rows={4}
                placeholder="Tell people a little about your sports interests and personality."
                className="w-full resize-none rounded-xl border border-white/10 bg-slate-900 px-4 py-3 outline-none focus:border-lime-400"
              />

              <p className="mt-2 text-right text-xs text-slate-500">
                {bio.length}/300
              </p>
            </div>

            <section className="border-t border-white/10 pt-8">
              <h2 className="text-xl font-semibold">Communication languages *</h2>

              <p className="mt-2 text-sm text-slate-400">
                Select all languages you are comfortable using.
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
                      {language}
                    </button>
                  );
                })}
              </div>
            </section>

          </section>

          <section className="border-t border-white/10 pt-8">
            <h2 className="text-xl font-semibold">
              What are you open to finding? *
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              Choose at least one. Dating is optional and can be disabled at
              any time.
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {lookingForOptions.map((option) => {
                const selected = lookingFor.includes(option);

                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => toggleLookingFor(option)}
                    className={`rounded-xl border px-4 py-3 text-left transition ${selected
                      ? "border-lime-400 bg-lime-400/10 text-lime-300"
                      : "border-white/10 bg-slate-900 text-slate-300 hover:border-white/30"
                      }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="border-t border-white/10 pt-8">
            <h2 className="text-xl font-semibold">Privacy</h2>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Location visibility
                </label>

                <select
                  value={locationVisibility}
                  onChange={(event) =>
                    setLocationVisibility(event.target.value)
                  }
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-3 outline-none focus:border-lime-400"
                >
                  <option value="city">Show city only</option>
                  <option value="approximate">Approximate area</option>
                  <option value="distance">Distance only</option>
                  <option value="hidden">Hidden</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Profile visibility
                </label>

                <select
                  value={profileVisibility}
                  onChange={(event) =>
                    setProfileVisibility(event.target.value)
                  }
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-3 outline-none focus:border-lime-400"
                >
                  <option value="public">Visible to {APP_NAME} members</option>
                  <option value="connections">Connections only</option>
                  <option value="private">Private</option>
                </select>
              </div>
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
              Skip for now
            </Link>

            <button
              type="submit"
              disabled={isSaving}
              className="rounded-xl bg-lime-400 px-7 py-3 font-semibold text-slate-950 hover:bg-lime-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? "Saving..." : "Save and continue"}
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
