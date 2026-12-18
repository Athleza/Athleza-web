"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { useI18n } from "@/components/providers/i18n-provider";
import { validateEmail } from "@/lib/auth/validation";
import { APP_NAME } from "@/lib/site-config";

export default function LoginPage() {
  const { messages, format } = useI18n();
  const t = messages.auth;
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage("");
    setIsLoading(true);

    try {
      const formData = new FormData(event.currentTarget);

      const emailResult = validateEmail(formData.get("email"));
      const password = String(formData.get("password") || "");
      if (!emailResult.ok) {
        setMessage(emailResult.error);
        return;
      }

      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: emailResult.value, password }),
      });
      const result = await response.json().catch(() => null) as { error?: string } | null;

      if (!response.ok) {
        setMessage(result?.error ?? messages.common.genericError);
        return;
      }

      window.location.assign("/dashboard");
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
              href="/register"
              className="rounded-full bg-lime-400 px-5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-lime-300"
            >
              {format(messages.landing.joinApp, { appName: APP_NAME })}
            </Link>
          </div>
        </header>

        <section className="mx-auto max-w-md py-20">
          <div className="rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl">
            <div className="text-center">
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-lime-400">
                {t.welcomeBack}
              </p>

              <h1 className="mt-4 text-3xl font-bold">
                {format(t.loginTitle, { appName: APP_NAME })}
              </h1>

              <p className="mt-3 text-sm text-slate-400">
                {t.loginSubtitle}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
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
                  autoComplete="email"
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-3 outline-none transition placeholder:text-slate-600 focus:border-lime-400"
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label
                    htmlFor="password"
                    className="text-sm font-medium text-slate-200"
                  >
                    {t.password}
                  </label>

                  <Link
                    href="/forgot-password"
                    className="text-sm font-medium text-lime-400 hover:text-lime-300"
                  >
                    {t.forgotPassword}
                  </Link>
                </div>

                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-3 pe-20 outline-none transition placeholder:text-slate-600 focus:border-lime-400"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword((currentValue) => !currentValue)
                    }
                    className="absolute end-4 top-1/2 -translate-y-1/2 text-sm font-medium text-lime-400 hover:text-lime-300"
                  >
                    {showPassword ? t.hide : t.show}
                  </button>
                </div>
              </div>

              {message && (
                <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full rounded-xl bg-lime-400 px-5 py-4 font-semibold text-slate-950 transition hover:bg-lime-300 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? t.loggingIn : t.loginButton}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-400">
              {format(t.noAccount, { appName: APP_NAME })}{" "}
              <Link
                href="/register"
                className="font-medium text-lime-400 hover:text-lime-300"
              >
                {t.createAccountLink}
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
