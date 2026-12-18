"use client";

import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";

import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { useI18n } from "@/components/providers/i18n-provider";
import { APP_NAME } from "@/lib/site-config";

export default function RegisterPage() {
  const { locale, messages, format } = useI18n();
  const t = messages.auth;
  const [message, setMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [accountExists, setAccountExists] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const monthNames = useMemo(() => {
    const formatter = new Intl.DateTimeFormat(locale, { month: "long" });
    return Array.from({ length: 12 }, (_, index) =>
      formatter.format(new Date(Date.UTC(2024, index, 1))),
    );
  }, [locale]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;

    setMessage("");
    setIsSuccess(false);
    setAccountExists(false);
    setIsLoading(true);

    try {
      const formData = new FormData(form);

      const firstName = String(formData.get("firstName") || "").trim();
      const lastName = String(formData.get("lastName") || "").trim();
      const email = String(formData.get("email") || "").trim();
      const password = String(formData.get("password") || "");
      const birthDay = String(formData.get("birthDay") || "");
      const birthMonth = String(formData.get("birthMonth") || "");
      const birthYear = String(formData.get("birthYear") || "");

      const birthDate = `${birthYear}-${birthMonth.padStart(2, "0")}-${birthDay.padStart(2, "0")}`;

      const birth = new Date(birthDate);
      const isValidDate =
        birth.getFullYear() === Number(birthYear) &&
        birth.getMonth() + 1 === Number(birthMonth) &&
        birth.getDate() === Number(birthDay);

      if (!isValidDate || !birthDate || Number.isNaN(birth.getTime())) {
        setMessage(t.invalidBirthDate);
        return;
      }

      const today = new Date();
      let age = today.getFullYear() - birth.getFullYear();
      const monthDifference = today.getMonth() - birth.getMonth();

      if (
        monthDifference < 0 ||
        (monthDifference === 0 && today.getDate() < birth.getDate())
      ) {
        age--;
      }

      if (age < 18) {
        setMessage(t.mustBeAdult);
        return;
      }

      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          firstName,
          lastName,
          email,
          password,
          birthDate,
        }),
      });
      const result = await response.json().catch(() => null) as { error?: string; code?: string } | null;

      if (!response.ok) {
        const exists = response.status === 409 || result?.code === "ACCOUNT_EXISTS";
        setAccountExists(exists);
        setMessage(exists ? t.accountExistsMsg : (result?.error ?? messages.common.genericError));
        return;
      }

      setIsSuccess(true);
      setMessage(t.accountCreatedMsg);
      form.reset();
    } catch {
      setMessage(messages.common.genericError);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-10 text-white">
      <div className="mx-auto max-w-6xl">
        <header className="flex items-center justify-between gap-3">
          <Link href="/" className="text-2xl font-bold tracking-tight">
            {APP_NAME}
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSwitcher compact />
            <Link
              href="/login"
              className="rounded-full border border-white/15 px-5 py-2 text-sm font-medium text-slate-200 transition hover:bg-white/10"
            >
              {messages.landing.logIn}
            </Link>
          </div>
        </header>

        <section className="grid gap-12 py-16 lg:grid-cols-2 lg:items-start">
          <div className="pt-6">
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-lime-400">
              {format(t.joinEyebrow, { appName: APP_NAME })}
            </p>

            <h1 className="mt-5 max-w-xl text-4xl font-bold leading-tight sm:text-5xl">
              {t.registerTitle}
            </h1>

            <p className="mt-6 max-w-lg text-lg leading-8 text-slate-300">
              {t.registerSubtitle}
            </p>

            <div className="mt-10 space-y-4 text-slate-300">
              <p>{messages.landing.trustFree}</p>
              <p>{messages.landing.trustLocal}</p>
              <p>{messages.landing.trustSafe}</p>
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur sm:p-8">
            <div>
              <h2 className="text-2xl font-semibold">{t.createAccountLink}</h2>
              <p className="mt-2 text-sm text-slate-400">
                {t.registerSubtitle}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="firstName"
                    className="mb-2 block text-sm font-medium text-slate-200"
                  >
                    {t.firstName}
                  </label>

                  <input
                    id="firstName"
                    name="firstName"
                    type="text"
                    required
                    className="w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-3 outline-none transition placeholder:text-slate-600 focus:border-lime-400"
                  />
                </div>

                <div>
                  <label
                    htmlFor="lastName"
                    className="mb-2 block text-sm font-medium text-slate-200"
                  >
                    {t.lastName}
                  </label>

                  <input
                    id="lastName"
                    name="lastName"
                    type="text"
                    required
                    className="w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-3 outline-none transition placeholder:text-slate-600 focus:border-lime-400"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-medium text-slate-200"
                >
                  {t.email}
                </label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-3 outline-none transition placeholder:text-slate-600 focus:border-lime-400"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-medium text-slate-200"
                >
                  {t.password}
                </label>

                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-3 pe-20 outline-none transition placeholder:text-slate-600 focus:border-lime-400"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    className="absolute end-4 top-1/2 -translate-y-1/2 text-sm font-medium text-lime-400 hover:text-lime-300"
                    aria-label={showPassword ? t.hide : t.show}
                  >
                    {showPassword ? t.hide : t.show}
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-200">
                  {t.birthDate}
                </label>

                <div className="grid grid-cols-3 gap-3">
                  <select
                    name="birthDay"
                    required
                    defaultValue=""
                    className="w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-3 outline-none transition focus:border-lime-400"
                  >
                    <option value="" disabled>
                      {t.day}
                    </option>

                    {Array.from({ length: 31 }, (_, index) => index + 1).map((day) => (
                      <option key={day} value={day}>
                        {day}
                      </option>
                    ))}
                  </select>

                  <select
                    name="birthMonth"
                    required
                    defaultValue=""
                    className="w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-3 outline-none transition focus:border-lime-400"
                  >
                    <option value="" disabled>
                      {t.month}
                    </option>

                    {monthNames.map((month, index) => (
                      <option key={month} value={index + 1}>
                        {month}
                      </option>
                    ))}
                  </select>

                  <select
                    name="birthYear"
                    required
                    defaultValue=""
                    className="w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-3 outline-none transition focus:border-lime-400"
                  >
                    <option value="" disabled>
                      {t.year}
                    </option>

                    {Array.from(
                      { length: 83 },
                      (_, index) => new Date().getFullYear() - 18 - index
                    ).map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                </div>

                <p className="mt-2 text-xs text-slate-500">
                  {t.ageHint}
                </p>
              </div>

              <div className="space-y-4 border-t border-white/10 pt-5">
                <label className="flex items-start gap-3 text-sm leading-6 text-slate-300">
                  <input
                    type="checkbox"
                    required
                    className="mt-1 h-4 w-4 accent-lime-400"
                  />

                  <span>{t.confirmAge}</span>
                </label>

                <label className="flex items-start gap-3 text-sm leading-6 text-slate-300">
                  <input
                    type="checkbox"
                    required
                    className="mt-1 h-4 w-4 accent-lime-400"
                  />

                  <span>
                    {t.acceptTermsPrefix}{" "}
                    <Link
                      href="/terms"
                      className="font-medium text-lime-400 hover:text-lime-300"
                    >
                      {t.termsLink}
                    </Link>
                    .
                  </span>
                </label>

                <label className="flex items-start gap-3 text-sm leading-6 text-slate-300">
                  <input
                    type="checkbox"
                    required
                    className="mt-1 h-4 w-4 accent-lime-400"
                  />

                  <span>
                    {t.readPrivacyPrefix}{" "}
                    <Link
                      href="/privacy"
                      className="font-medium text-lime-400 hover:text-lime-300"
                    >
                      {t.privacyLink}
                    </Link>{" "}
                    {t.privacySuffix}
                  </span>
                </label>

                <label className="flex items-start gap-3 text-sm leading-6 text-slate-300">
                  <input
                    type="checkbox"
                    required
                    className="mt-1 h-4 w-4 accent-lime-400"
                  />

                  <span>
                    {t.agreeSafetyPrefix}{" "}
                    <Link
                      href="/safety"
                      className="font-medium text-lime-400 hover:text-lime-300"
                    >
                      {t.safetyLink}
                    </Link>{" "}
                    {t.safetySuffix}
                  </span>
                </label>

                <label className="flex items-start gap-3 text-sm leading-6 text-slate-400">
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 accent-lime-400"
                  />

                  <span>
                    {format(t.marketingOptIn, { appName: APP_NAME })}
                  </span>
                </label>
              </div>

              {message && (
                <div
                  role={isSuccess ? "status" : "alert"}
                  className={`rounded-xl px-4 py-3 text-sm ${
                    isSuccess
                      ? "bg-lime-400/10 text-lime-300"
                      : "bg-red-500/10 text-red-300"
                  }`}
                >
                  <p>{message}</p>
                  {accountExists && (
                    <div className="mt-2 flex flex-wrap gap-4 text-xs font-semibold">
                      <Link href="/login" className="text-lime-300 underline hover:text-lime-200">
                        {t.logInExisting}
                      </Link>
                      <Link href="/forgot-password" className="text-slate-200 underline hover:text-white">
                        {t.forgotPassword}
                      </Link>
                    </div>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full rounded-xl bg-lime-400 px-5 py-4 font-semibold text-slate-950 transition hover:bg-lime-300 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? t.creatingAccountBtn : t.createAccountBtn}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-400">
              {t.alreadyHaveAccount}{" "}
              <Link
                href="/login"
                className="font-medium text-lime-400 hover:text-lime-300"
              >
                {messages.landing.logIn}
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
