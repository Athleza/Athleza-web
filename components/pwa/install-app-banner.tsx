"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Download, PlusSquare, Share, X } from "lucide-react";

import { useI18n } from "@/components/providers/i18n-provider";
import {
  getPwaInstallCopy,
  isDismissedRecently,
  isIosDevice,
  PWA_DISMISS_STORAGE_KEY,
  shouldHideBannerOnPath,
} from "@/lib/pwa/install-copy";
import { APP_NAME } from "@/lib/site-config";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

export function InstallAppBanner() {
  const pathname = usePathname();
  const { locale } = useI18n();
  const copy = getPwaInstallCopy(locale);

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [iosEligible, setIosEligible] = useState(false);
  const [showIosSteps, setShowIosSteps] = useState(false);
  const [readyToShow, setReadyToShow] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  // Register lightweight service worker so Android/Chrome enables native PWA install.
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // Non-blocking: browsers that restrict service workers still work normally.
    });
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Never show if already running as an installed standalone PWA.
    const isStandalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
    if (isStandalone) return;

    try {
      if (isDismissedRecently(window.localStorage.getItem(PWA_DISMISS_STORAGE_KEY))) {
        return;
      }
    } catch {
      // Ignore storage access errors in restricted private modes.
    }

    const ios = isIosDevice(window.navigator.userAgent, window.navigator.maxTouchPoints ?? 0);
    const delayTimer = window.setTimeout(() => {
      if (ios) setIosEligible(true);
      setReadyToShow(true);
    }, 3500);

    function handleBeforeInstallPrompt(event: Event) {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
      setIosEligible(false);
    }

    function handleAppInstalled() {
      setDeferredPrompt(null);
      setIosEligible(false);
      setDismissed(true);
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.clearTimeout(delayTimer);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  function handleDismiss() {
    setDismissed(true);
    setShowIosSteps(false);
    try {
      window.localStorage.setItem(PWA_DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {
      // Ignore storage restrictions.
    }
  }

  async function handleNativeInstall() {
    if (!deferredPrompt) return;
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setDeferredPrompt(null);
        setDismissed(true);
      } else {
        handleDismiss();
      }
    } catch {
      handleDismiss();
    }
  }

  if (dismissed || !readyToShow || shouldHideBannerOnPath(pathname)) {
    return null;
  }

  if (!deferredPrompt && !iosEligible) {
    return null;
  }

  return (
    <aside
      aria-label={copy.title}
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-md sm:inset-x-auto sm:end-5 sm:bottom-5 sm:w-[23rem]"
    >
      <div className="overflow-hidden rounded-2xl border border-lime-400/25 bg-[#04081A]/95 p-3.5 text-white shadow-2xl shadow-black/50 backdrop-blur-xl">
        <div className="flex items-start gap-3">
          <div className="relative mt-0.5 size-11 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-slate-900">
            <Image
              src="/icon-192.png"
              alt={APP_NAME}
              width={44}
              height={44}
              className="size-full object-cover"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center rounded-full bg-[#C1EE69]/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#C1EE69]">
                {copy.badge}
              </span>
              <button
                type="button"
                aria-label={copy.dismissAria}
                onClick={handleDismiss}
                className="rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-1 text-sm font-bold leading-snug text-white">
              {copy.title}
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
              {copy.subtitle}
            </p>

            {showIosSteps && iosEligible ? (
              <ol className="mt-3 space-y-2 rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-slate-200">
                <li className="flex items-start gap-2">
                  <Share className="mt-0.5 size-4 shrink-0 text-[#C1EE69]" aria-hidden="true" />
                  <span>{copy.iosStep1}</span>
                </li>
                <li className="flex items-start gap-2">
                  <PlusSquare className="mt-0.5 size-4 shrink-0 text-[#C1EE69]" aria-hidden="true" />
                  <span>{copy.iosStep2}</span>
                </li>
              </ol>
            ) : null}

            <div className="mt-3 flex items-center gap-2">
              {deferredPrompt ? (
                <button
                  type="button"
                  onClick={() => void handleNativeInstall()}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#C1EE69] px-4 py-2 text-xs font-extrabold text-[#07120A] transition hover:bg-[#d2f58a]"
                >
                  <Download className="size-3.5" aria-hidden="true" />
                  <span>{copy.installCta}</span>
                </button>
              ) : showIosSteps ? (
                <button
                  type="button"
                  onClick={handleDismiss}
                  className="inline-flex flex-1 items-center justify-center rounded-full bg-[#C1EE69] px-4 py-2 text-xs font-extrabold text-[#07120A] transition hover:bg-[#d2f58a]"
                >
                  {copy.gotIt}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowIosSteps(true)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#C1EE69] px-4 py-2 text-xs font-extrabold text-[#07120A] transition hover:bg-[#d2f58a]"
                >
                  <Share className="size-3.5" aria-hidden="true" />
                  <span>{copy.iosGuideCta}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
