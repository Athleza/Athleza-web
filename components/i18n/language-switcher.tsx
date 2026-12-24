"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";

import { useI18n } from "@/components/providers/i18n-provider";
import { LOCALE_METADATA, SUPPORTED_LOCALES, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type LanguageSwitcherProps = {
  compact?: boolean;
  align?: "start" | "end";
  tone?: "dark" | "light";
  className?: string;
};

export function LanguageSwitcher({
  compact = false,
  align = "end",
  tone = "dark",
  className,
}: LanguageSwitcherProps) {
  const { locale, messages, setLocale } = useI18n();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const current = LOCALE_METADATA[locale];

  function selectLanguage(nextLocale: Locale) {
    setLocale(nextLocale);
    setOpen(false);
  }

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${messages.nav.languageLabel}: ${current.nativeName}`}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-xl border text-xs font-medium transition focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
          tone === "light"
            ? "border-slate-900/12 bg-slate-900/5 text-slate-800 hover:bg-slate-900/10"
            : "border-white/10 bg-white/5 text-slate-200 hover:bg-white/10",
          compact ? "h-8 px-2.5" : "h-9 px-3",
        )}
      >
        <Globe
          aria-hidden="true"
          className={cn("size-3.5", tone === "light" ? "text-lime-700" : "text-lime-400")}
        />
        <span>{compact ? current.shortLabel : current.nativeName}</span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "size-3 transition-transform",
            tone === "light" ? "text-slate-500" : "text-slate-400",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={messages.nav.languageLabel}
          className={cn(
            "absolute z-50 mt-2 w-48 overflow-hidden rounded-2xl border border-white/10 bg-slate-950/95 p-1.5 shadow-2xl backdrop-blur-xl",
            align === "end" ? "end-0" : "start-0",
          )}
        >
          {SUPPORTED_LOCALES.map((code) => {
            const info = LOCALE_METADATA[code];
            const selected = code === locale;
            return (
              <button
                key={code}
                type="button"
                role="option"
                aria-selected={selected}
                dir={info.dir}
                onClick={() => selectLanguage(code)}
                className={cn(
                  "flex w-full items-center justify-between rounded-xl px-3 py-2 text-start text-sm transition",
                  selected
                    ? "bg-lime-400/15 font-semibold text-lime-300"
                    : "text-slate-200 hover:bg-white/10",
                )}
              >
                <span className="flex items-center gap-2">
                  <span>{info.nativeName}</span>
                  <span className="text-[10px] font-mono text-slate-400">{info.shortLabel}</span>
                </span>
                {selected && <Check aria-hidden="true" className="size-3.5 text-lime-300" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
