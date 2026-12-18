"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { useI18n } from "@/components/providers/i18n-provider";
import { validateEmail } from "@/lib/auth/validation";

export default function ForgotPasswordPage() {
  const { messages } = useI18n();
  const t = messages.auth;
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = validateEmail(new FormData(event.currentTarget).get("email"));
    if (!email.ok) return setStatus(email.error);
    setBusy(true);
    const response = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: email.value }),
    });
    const result = await response.json().catch(() => null) as { error?: string; message?: string } | null;
    setStatus(
      response.ok
        ? (result?.message ?? t.recoverySentFallback)
        : (result?.error ?? messages.common.genericError),
    );
    setBusy(false);
  }

  return (
    <main className="mx-auto grid min-h-[75svh] w-full max-w-md place-items-center px-4 py-12">
      <div className="mb-4 flex w-full justify-end">
        <LanguageSwitcher compact />
      </div>
      <section className="w-full rounded-3xl border border-white/10 bg-white/5 p-7">
        <p className="text-sm font-semibold uppercase tracking-[.2em] text-lime-300">{t.recoveryEyebrow}</p>
        <h1 className="mt-3 text-3xl font-bold">{t.resetTitle}</h1>
        <p className="mt-3 text-sm text-muted-foreground">{t.resetDesc}</p>
        <form className="mt-7 space-y-4" onSubmit={submit}>
          <label className="block text-sm font-medium" htmlFor="email">{t.email}</label>
          <input className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 focus:border-lime-400 focus:outline-none" id="email" name="email" type="email" autoComplete="email" required />
          {status && <p role="status" className="rounded-xl bg-white/5 p-3 text-sm">{status}</p>}
          <button disabled={busy} className="w-full rounded-xl bg-lime-400 px-4 py-3 font-semibold text-slate-950 disabled:opacity-60">
            {busy ? t.sendingBtn : t.sendRecoveryBtn}
          </button>
        </form>
        <Link className="mt-5 inline-block text-sm text-lime-300" href="/login">{t.backToLogin}</Link>
      </section>
    </main>
  );
}
