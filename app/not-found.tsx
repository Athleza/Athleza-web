"use client";

import Link from "next/link";

import { useI18n } from "@/components/providers/i18n-provider";

export default function NotFound() {
  const { details } = useI18n();
  const s = details.system;

  return (
    <main className="grid min-h-[70svh] place-items-center px-4">
      <section className="text-center">
        <p className="text-sm font-semibold uppercase tracking-[.2em] text-lime-300">404</p>
        <h1 className="mt-3 text-4xl font-bold">{s.notFoundTitle}</h1>
        <p className="mt-3 text-muted-foreground">{s.notFoundDesc}</p>
        <Link href="/" className="mt-6 inline-block rounded-xl bg-lime-400 px-5 py-3 font-semibold text-slate-950">
          {s.returnHome}
        </Link>
      </section>
    </main>
  );
}
