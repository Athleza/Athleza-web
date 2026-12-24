"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, MapPin, ShieldCheck, UsersRound } from "lucide-react";

import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { useI18n } from "@/components/providers/i18n-provider";
import { translateSportName } from "@/lib/i18n";
import {
  getFlagshipLandingCopy,
  type FlagshipSubpageKey,
} from "@/lib/i18n/landing-flagship";
import type { PublicGroupPreview } from "@/lib/sessions/types";
import { APP_NAME } from "@/lib/site-config";
import { cn } from "@/lib/utils";

type FocusPanel = "left" | "center" | "right";

type ExtraChatMessage = {
  id: number;
  text: string;
};

function clamp01(value: number) {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function sectionProgress(el: HTMLElement | null, topOffset = 0) {
  if (!el) return 0;
  const rect = el.getBoundingClientRect();
  const viewportHeight = window.innerHeight - topOffset;
  const scrollable = el.offsetHeight - viewportHeight;
  if (scrollable <= 0) return 0;
  return clamp01((topOffset - rect.top) / scrollable);
}

export function AthlezaFlagshipLanding() {
  const { locale, dir, messages, engagement, format } = useI18n();
  const t = messages.landing;
  const ex = engagement.explore;
  const copy = getFlagshipLandingCopy(locale);
  const isRtl = dir === "rtl";

  const [publicGroups, setPublicGroups] = useState<PublicGroupPreview[]>([]);
  const [isDarkNav, setIsDarkNav] = useState(false);
  const [activeChapter, setActiveChapter] = useState(0);
  const [activeSubpage, setActiveSubpage] = useState<FlagshipSubpageKey>("discover");
  const [isSwitchingSubpage, setIsSwitchingSubpage] = useState(false);
  const [spotlightPanel, setSpotlightPanel] = useState<FocusPanel>("center");
  const [mobileWorkflowTab, setMobileWorkflowTab] = useState<FocusPanel>("center");
  const [rsvpConfirmed, setRsvpConfirmed] = useState(false);
  const [extraMessages, setExtraMessages] = useState<ExtraChatMessage[]>([]);

  // Section refs
  const navProgressRef = useRef<HTMLDivElement>(null);
  const heroTrackRef = useRef<HTMLDivElement>(null);
  const heroFrameRef = useRef<HTMLDivElement>(null);
  const heroVideoRef = useRef<HTMLVideoElement>(null);
  const heroHudLeftRef = useRef<HTMLDivElement>(null);
  const heroHudCardRef = useRef<HTMLDivElement>(null);

  const sportsSectionRef = useRef<HTMLElement>(null);
  const layer0Ref = useRef<HTMLDivElement>(null);
  const layer1Ref = useRef<HTMLDivElement>(null);
  const layer2Ref = useRef<HTMLDivElement>(null);
  const layer4Ref = useRef<HTMLDivElement>(null);
  const stripRefs = useRef<(HTMLDivElement | null)[]>([null, null, null, null, null]);
  const stageSheenRef = useRef<HTMLDivElement>(null);
  const tabBarRefs = useRef<(HTMLDivElement | null)[]>([null, null, null, null, null]);

  const workflowSectionRef = useRef<HTMLElement>(null);
  const triLeftRef = useRef<HTMLDivElement>(null);
  const triCenterRef = useRef<HTMLDivElement>(null);
  const triRightRef = useRef<HTMLDivElement>(null);
  const badgeLeftRef = useRef<HTMLDivElement>(null);
  const badgeRightRef = useRef<HTMLDivElement>(null);
  const msgRefs = useRef<(HTMLDivElement | null)[]>([null, null, null]);

  const exploreSectionRef = useRef<HTMLElement>(null);
  const closingSectionRef = useRef<HTMLElement>(null);
  const bentoRefs = useRef<(HTMLElement | null)[]>([]);

  const spotlightRef = useRef<FocusPanel>("center");
  useEffect(() => {
    spotlightRef.current = spotlightPanel;
  }, [spotlightPanel]);

  // Fetch live open public groups from /api/explore
  useEffect(() => {
    let ignore = false;
    async function loadPreview() {
      try {
        const res = await fetch("/api/explore?limit=3");
        const body = (await res.json().catch(() => null)) as {
          groups?: PublicGroupPreview[];
        } | null;
        if (!ignore && Array.isArray(body?.groups)) {
          setPublicGroups(body.groups.slice(0, 3));
        }
      } catch {
        // Graceful fallback when preview is unavailable.
      }
    }
    void loadPreview();
    return () => {
      ignore = true;
    };
  }, []);

  // Bento reveal via IntersectionObserver
  useEffect(() => {
    const cards = bentoRefs.current.filter((el): el is HTMLElement => el !== null);
    if (cards.length === 0) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.setAttribute("data-revealed", "true");
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.14 },
    );

    cards.forEach((card) => io.observe(card));
    return () => io.disconnect();
  }, []);

  // Single 60fps scroll choreography loop (zero React re-renders per frame)
  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const videoEl = heroVideoRef.current;

    let videoReady = false;
    let videoPrimed = false;
    let smoothHeroTime = 0.05;
    let lastDark = false;
    let lastChapter = 0;
    let lastConfirmed = false;
    let rafId = 0;

    const primeVideoDecoder = () => {
      if (!videoEl || videoPrimed) return;
      videoPrimed = true;
      const playPromise = videoEl.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => {
            videoEl.pause();
            if (videoEl.currentTime < 0.05) {
              try {
                videoEl.currentTime = 0.05;
              } catch {
                // Ignore early seek before buffer
              }
            }
          })
          .catch(() => {
            videoPrimed = false;
          });
      }
    };

    const markVideoReady = () => {
      if (!videoEl) return;
      videoReady = true;
      videoEl.pause();
      if (videoEl.currentTime < 0.05) {
        try {
          videoEl.currentTime = 0.05;
        } catch {
          // Ignore early seek before buffer
        }
      }
      primeVideoDecoder();
    };

    if (videoEl) {
      if (videoEl.readyState >= 2) {
        markVideoReady();
      } else {
        videoEl.load();
      }
      videoEl.addEventListener("loadedmetadata", markVideoReady);
      videoEl.addEventListener("loadeddata", markVideoReady);
      videoEl.addEventListener("canplay", markVideoReady);
    }

    const handleFirstInteraction = () => {
      primeVideoDecoder();
    };
    window.addEventListener("touchstart", handleFirstInteraction, { passive: true, once: true });
    window.addEventListener("pointerdown", handleFirstInteraction, { passive: true, once: true });

    const tick = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const totalRatio = docHeight > 0 ? clamp01(window.scrollY / docHeight) : 0;
      if (navProgressRef.current) {
        navProgressRef.current.style.width = `${(totalRatio * 100).toFixed(2)}%`;
      }

      // Adaptive navbar light/dark switch
      const sportsRect = sportsSectionRef.current?.getBoundingClientRect();
      const exRect = exploreSectionRef.current?.getBoundingClientRect();
      const closingRect = closingSectionRef.current?.getBoundingClientRect();
      const darkNow = Boolean(
        (sportsRect && sportsRect.top <= 66 && sportsRect.bottom >= 66) ||
          (exRect && exRect.top <= 66 && exRect.bottom >= 66) ||
          (closingRect && closingRect.top <= 66),
      );
      if (darkNow !== lastDark) {
        lastDark = darkNow;
        setIsDarkNav(darkNow);
      }

      // 1) Full-Height Hero Frame Expanding Smoothly in Width + Scroll-Scrubbed Motion Film
      const hp = sectionProgress(heroTrackRef.current, 64);
      const expandProg = reducedMotion ? 1 : easeOutCubic(clamp01(hp / 0.5));
      const isMobile = window.innerWidth < 768;

      if (heroFrameRef.current) {
        const startInsetX = isMobile ? 3.5 : 6;
        const startRadius = isMobile ? 22 : 30;
        const insetX = (1 - expandProg) * startInsetX;
        const radius = (1 - expandProg) * startRadius;
        heroFrameRef.current.style.clipPath = `inset(0% ${insetX.toFixed(2)}% 0% ${insetX.toFixed(2)}% round ${radius.toFixed(1)}px)`;
      }

      if (videoEl) {
        videoEl.style.transform = `scale(${(1.09 - expandProg * 0.03).toFixed(4)})`;
        if (
          !reducedMotion &&
          (videoReady || videoEl.readyState >= 2) &&
          Number.isFinite(videoEl.duration) &&
          videoEl.duration > 0
        ) {
          const minT = 0.05;
          const maxT = Math.max(minT, videoEl.duration - 0.08);
          const targetHeroTime = minT + clamp01(hp / 0.95) * (maxT - minT);
          smoothHeroTime += (targetHeroTime - smoothHeroTime) * 0.15;
          if (!videoEl.seeking && Math.abs(videoEl.currentTime - smoothHeroTime) > 0.025) {
            videoEl.currentTime = smoothHeroTime;
          }
        }
      }

      const leftAlpha = reducedMotion ? 1 : clamp01((hp - 0.62) / 0.22);
      if (heroHudLeftRef.current) {
        heroHudLeftRef.current.style.opacity = leftAlpha.toFixed(3);
        heroHudLeftRef.current.style.transform = `translate3d(0, ${((1 - leftAlpha) * 26).toFixed(1)}px, 0)`;
      }

      const cardAlpha = reducedMotion ? 1 : easeOutCubic(clamp01((hp - 0.74) / 0.2));
      if (heroHudCardRef.current) {
        heroHudCardRef.current.style.opacity = cardAlpha.toFixed(3);
        const shiftX = isMobile ? 0 : (isRtl ? -1 : 1) * (1 - cardAlpha) * 42;
        heroHudCardRef.current.style.transform = `translate3d(${shiftX.toFixed(1)}px, ${((1 - cardAlpha) * 18).toFixed(1)}px, 0)`;
      }

      // 2) Sticky 5-Sport Pinned Stage with 4 Bespoke Clean Transitions
      const sp = sectionProgress(sportsSectionRef.current);
      const scaled = sp * 4;

      const c1 = easeInOutCubic(clamp01((scaled - 0.1) / 0.78));
      const leftEdge = 50 - c1 * 50;
      const rightEdge = 50 + c1 * 50;
      const skewOffset = Math.sin(c1 * Math.PI) * 7;
      if (layer1Ref.current) {
        layer1Ref.current.style.clipPath = `polygon(${Math.max(0, leftEdge + skewOffset).toFixed(2)}% 0%, ${Math.min(100, rightEdge + skewOffset).toFixed(2)}% 0%, ${Math.max(0, rightEdge - skewOffset).toFixed(2)}% 100%, ${Math.max(0, leftEdge - skewOffset).toFixed(2)}% 100%)`;
        const img1 = layer1Ref.current.firstElementChild as HTMLElement | null;
        if (img1) img1.style.transform = `scale(${(1.1 - c1 * 0.1).toFixed(4)})`;
      }
      if (layer0Ref.current) {
        const img0 = layer0Ref.current.firstElementChild as HTMLElement | null;
        if (img0) img0.style.transform = `scale(${(1 + c1 * 0.1).toFixed(4)})`;
      }

      const c2 = easeInOutCubic(clamp01((scaled - 1.1) / 0.78));
      const topX = Math.max(0, Math.min(100, 100 - c2 * 145));
      const botX = Math.max(0, Math.min(100, 145 - c2 * 145));
      if (layer2Ref.current) {
        layer2Ref.current.style.clipPath =
          c2 <= 0.001
            ? "polygon(100% 0%, 100% 0%, 100% 0%, 100% 0%)"
            : c2 >= 0.999
              ? "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)"
              : `polygon(${topX.toFixed(2)}% 0%, 100% 0%, 100% 100%, ${botX.toFixed(2)}% 100%)`;
        const img2 = layer2Ref.current.firstElementChild as HTMLElement | null;
        if (img2) {
          img2.style.transform = `scale(${(1.11 - c2 * 0.11).toFixed(4)}) translate3d(${((1 - c2) * 24).toFixed(1)}px, ${(-(1 - c2) * 14).toFixed(1)}px, 0)`;
        }
      }

      const c3Raw = clamp01((scaled - 2.1) / 0.78);
      for (let s = 0; s < 5; s++) {
        const stripEl = stripRefs.current[s];
        if (!stripEl) continue;
        const stripProg = easeOutCubic(clamp01((c3Raw - s * 0.075) / 0.7));
        const y0 = s * 20;
        const y1 = (s + 1) * 20 + 0.35;
        stripEl.style.clipPath = `inset(${y0}% 0% ${Math.max(0, 100 - y1).toFixed(2)}% ${((1 - stripProg) * 100).toFixed(2)}%)`;
        const imgS = stripEl.firstElementChild as HTMLElement | null;
        if (imgS) {
          imgS.style.transform = `scale(${(1.09 - stripProg * 0.09).toFixed(4)}) translate3d(${((1 - stripProg) * 28).toFixed(1)}px, 0, 0)`;
        }
      }

      const c4 = easeInOutCubic(clamp01((scaled - 3.1) / 0.78));
      const insetVal = (1 - c4) * 50;
      const pillRad = (1 - c4) * 260;
      if (layer4Ref.current) {
        layer4Ref.current.style.clipPath = `inset(${insetVal.toFixed(2)}% ${insetVal.toFixed(2)}% ${insetVal.toFixed(2)}% ${insetVal.toFixed(2)}% round ${pillRad.toFixed(1)}px)`;
        const img4 = layer4Ref.current.firstElementChild as HTMLElement | null;
        if (img4) img4.style.transform = `scale(${(1.12 - c4 * 0.12).toFixed(4)})`;
      }

      if (stageSheenRef.current) {
        const activeCut =
          c1 > 0.02 && c1 < 0.98
            ? c1
            : c2 > 0.02 && c2 < 0.98
              ? c2
              : c3Raw > 0.02 && c3Raw < 0.98
                ? c3Raw
                : c4 > 0.02 && c4 < 0.98
                  ? c4
                  : 0;
        if (activeCut > 0 && !reducedMotion) {
          stageSheenRef.current.style.opacity = (Math.sin(activeCut * Math.PI) * 0.44).toFixed(3);
          stageSheenRef.current.style.transform = `translate3d(${((activeCut - 0.5) * 90).toFixed(1)}%, 0, 0)`;
        } else {
          stageSheenRef.current.style.opacity = "0";
        }
      }

      const nextChapter = Math.min(4, Math.round(scaled));
      if (nextChapter !== lastChapter) {
        lastChapter = nextChapter;
        setActiveChapter(nextChapter);
      }

      for (let idx = 0; idx < 5; idx++) {
        const bar = tabBarRefs.current[idx];
        if (!bar) continue;
        const fill =
          idx < nextChapter
            ? 100
            : idx === nextChapter
              ? clamp01(scaled - idx + 0.5) * 100
              : 0;
        bar.style.width = `${fill.toFixed(1)}%`;
      }

      // 3) Desktop 3D Tri-Fold Unfolding Workflow
      if (window.innerWidth >= 1024) {
        const up = sectionProgress(workflowSectionRef.current);
        const ue = reducedMotion ? 1 : easeOutCubic(clamp01(up / 0.72));
        const spot = spotlightRef.current;

        if (triCenterRef.current) {
          const tiltX = (1 - ue) * 12;
          const sc = 0.92 + ue * 0.08 + (spot === "center" ? 0.03 : -0.02);
          triCenterRef.current.style.transform = `translate3d(0, 0, ${spot === "center" ? 35 : 0}px) rotateX(${tiltX.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
        }

        const wingOp = reducedMotion ? 1 : clamp01(up / 0.24);
        const wingOffset = window.innerWidth >= 1280 ? 386 : 330;

        if (triLeftRef.current) {
          triLeftRef.current.style.opacity = wingOp.toFixed(3);
          triLeftRef.current.style.transform = `translate3d(${(-ue * wingOffset).toFixed(1)}px, 0, ${(-120 + ue * 120 + (spot === "left" ? 40 : 0)).toFixed(1)}px) rotateY(${(-36 + ue * 42).toFixed(2)}deg) scale(${(0.88 + ue * 0.12).toFixed(4)})`;
        }
        if (triRightRef.current) {
          triRightRef.current.style.opacity = wingOp.toFixed(3);
          triRightRef.current.style.transform = `translate3d(${(ue * wingOffset).toFixed(1)}px, 0, ${(-120 + ue * 120 + (spot === "right" ? 40 : 0)).toFixed(1)}px) rotateY(${(36 - ue * 42).toFixed(2)}deg) scale(${(0.88 + ue * 0.12).toFixed(4)})`;
        }

        const bp = reducedMotion ? 1 : clamp01((up - 0.34) / 0.35);
        if (badgeLeftRef.current) {
          badgeLeftRef.current.style.opacity = bp.toFixed(3);
          badgeLeftRef.current.style.transform = `translate3d(0, ${((1 - bp) * 22).toFixed(1)}px, 0)`;
        }
        if (badgeRightRef.current) {
          badgeRightRef.current.style.opacity = bp.toFixed(3);
          badgeRightRef.current.style.transform = `translate3d(0, ${((1 - bp) * 22).toFixed(1)}px, 0)`;
        }

        const thresholds = [0.22, 0.45, 0.65];
        thresholds.forEach((th, idx) => {
          const el = msgRefs.current[idx];
          if (!el) return;
          const visible = reducedMotion || up > th;
          el.style.opacity = visible ? "1" : "0";
          el.style.transform = visible ? "translate3d(0,0,0) scale(1)" : "translate3d(0,12px,0) scale(0.96)";
        });

        const confirmedNow = reducedMotion || up > 0.55;
        if (confirmedNow !== lastConfirmed) {
          lastConfirmed = confirmedNow;
          setRsvpConfirmed(confirmedNow);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("touchstart", handleFirstInteraction);
      window.removeEventListener("pointerdown", handleFirstInteraction);
      if (videoEl) {
        videoEl.removeEventListener("loadedmetadata", markVideoReady);
        videoEl.removeEventListener("loadeddata", markVideoReady);
        videoEl.removeEventListener("canplay", markVideoReady);
      }
    };
  }, [isRtl]);

  function scrollToSportChapter(idx: number) {
    const el = sportsSectionRef.current;
    if (!el) return;
    const scrollable = el.offsetHeight - window.innerHeight;
    if (scrollable <= 0) return;
    window.scrollTo({
      top: el.offsetTop + (idx / 4) * scrollable,
      behavior: "smooth",
    });
  }

  function handleSubpageSelect(key: FlagshipSubpageKey) {
    if (key === activeSubpage) return;
    setIsSwitchingSubpage(true);
    window.setTimeout(() => {
      setActiveSubpage(key);
      setIsSwitchingSubpage(false);
    }, 150);
  }

  function handleQuickReply(text: string) {
    setExtraMessages((prev) => {
      const next = [...prev, { id: Date.now(), text }];
      return next.slice(-2);
    });
  }

  const currentChapter = copy.chapters[activeChapter] ?? copy.chapters[0];
  const currentSubpage =
    copy.subpages.find((item) => item.key === activeSubpage) ?? copy.subpages[0];

  return (
    <main className="min-h-screen overflow-x-clip bg-[#F6F8FB] text-[#090F24]">
      {/* ================= STICKY ADAPTIVE GLASS NAVBAR ================= */}
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 flex h-16 items-center justify-between gap-3 border-b px-4 backdrop-blur-xl transition-colors duration-300 sm:px-6 lg:px-12",
          isDarkNav
            ? "border-white/10 bg-[#04081A]/80 text-white"
            : "border-[#090F24]/8 bg-[#F6F8FB]/82 text-[#090F24]",
        )}
      >
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 text-lg font-extrabold tracking-tight sm:text-xl"
        >
          <Image
            src="/icon-192.png"
            alt={APP_NAME}
            width={30}
            height={30}
            priority
            className="size-7 rounded-lg object-cover shadow-sm sm:size-[30px]"
          />
          <span>{APP_NAME}</span>
        </Link>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-7 text-sm font-semibold md:flex"
        >
          <a
            href="#how-it-works"
            className="opacity-75 transition hover:opacity-100"
          >
            {t.howItWorksNav}
          </a>
          <Link
            href="/explore"
            className="opacity-75 transition hover:opacity-100"
          >
            {ex.navLink}
          </Link>
          <a
            href="#community"
            className="opacity-75 transition hover:opacity-100"
          >
            {t.communityNav}
          </a>
          <a
            href="#safety"
            className="opacity-75 transition hover:opacity-100"
          >
            {t.safetyNav}
          </a>
        </nav>

        <div className="flex items-center gap-2 sm:gap-2.5">
          <LanguageSwitcher compact tone={isDarkNav ? "dark" : "light"} />
          <Link
            href="/login"
            className={cn(
              "rounded-full px-3 py-1.5 text-xs font-semibold transition sm:px-4 sm:py-2 sm:text-sm",
              isDarkNav ? "text-slate-200 hover:bg-white/10" : "text-slate-700 hover:bg-slate-900/5",
            )}
          >
            {t.logIn}
          </Link>
          <Link
            href="/register"
            className="rounded-full bg-[#C1EE69] px-3.5 py-2 text-xs font-extrabold text-[#07120A] shadow-[0_4px_16px_rgba(193,238,105,0.35)] transition hover:-translate-y-0.5 hover:bg-[#AEE648] sm:px-5 sm:text-sm"
          >
            {format(t.joinApp, { appName: APP_NAME })}
          </Link>
        </div>

        <div
          ref={navProgressRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 start-0 bottom-0 h-[2.5px] w-0 bg-gradient-to-r from-[#C1EE69] to-[#22D3EE]"
        />
      </header>

      {/* ================= SECTION 1: FLAGSHIP LIGHT HERO + SCROLL-EXPANDING MOTION FILM ================= */}
      <section className="relative bg-[radial-gradient(ellipse_65%_42%_at_50%_6%,rgba(193,238,105,0.24)_0%,rgba(193,238,105,0)_70%),linear-gradient(180deg,#FFFFFF_0%,#F4F7FB_100%)] pt-24 sm:pt-28 lg:pt-32">
        <div className="mx-auto max-w-4xl px-5 pb-8 text-center sm:px-6 sm:pb-10">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#090F24]/10 bg-[#090F24]/5 px-3.5 py-1.5 text-xs font-bold tracking-wide text-[#090F24]">
            <span className="size-2 rounded-full bg-[#AEE648] shadow-[0_0_0_4px_rgba(193,238,105,0.38)]" />
            <span>{t.heroBadge}</span>
          </div>

          <h1 className="text-[2.35rem] leading-[1.08] font-extrabold tracking-tight text-[#090F24] sm:text-6xl lg:text-[4.85rem] rtl:tracking-normal rtl:leading-[1.2]">
            <span>{t.heroTitleStart}</span>
            <span className="mt-2 inline-block rounded-2xl bg-[#C1EE69] px-4 pt-0.5 pb-1.5 text-[#07120A] sm:px-5">
              {t.heroTitleHighlight}
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed font-medium text-[#52607A] sm:mt-6 sm:text-lg lg:text-xl">
            {t.heroSubtitle}
          </p>

          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:mt-8 sm:flex-row">
            <Link
              href="/register"
              className="w-full rounded-full bg-[#090F24] px-7 py-3.5 text-center text-sm font-bold text-white shadow-[0_12px_28px_rgba(9,15,36,0.2)] transition hover:-translate-y-0.5 sm:w-auto sm:text-[15px]"
            >
              {t.ctaPrimary}
            </Link>
            <Link
              href="/explore"
              className="w-full rounded-full border border-[#090F24]/15 bg-white px-7 py-3.5 text-center text-sm font-bold text-[#090F24] transition hover:border-[#090F24] sm:w-auto sm:text-[15px]"
            >
              {ex.viewAllPublic}
            </Link>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-semibold text-[#52607A] sm:text-sm">
            <span>{t.trustFree}</span>
            <span>{t.trustLocal}</span>
            <span>{t.trustSafe}</span>
          </div>
        </div>

        {/* Sticky Full-Height Hero Stage (sits cleanly below 64px navbar, expands smoothly in width) */}
        <div
          ref={heroTrackRef}
          className="relative h-[300vh] md:h-[420vh]"
        >
          <div className="sticky top-16 flex h-[calc(100svh-4rem)] w-full items-center justify-center overflow-hidden">
            <div
              ref={heroFrameRef}
              className="relative h-full w-full overflow-hidden bg-[#04081A] will-change-[clip-path]"
              style={{ clipPath: "inset(0% 6% 0% 6% round 30px)" }}
            >
              <video
                ref={heroVideoRef}
                src="/videos/hero-motion.mp4"
                muted
                playsInline
                preload="auto"
                className="h-full w-full object-cover will-change-transform"
                style={{ transform: "scale(1.09)" }}
              />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#04081A]/15 via-transparent to-[#04081A]/80"
              />

              {/* Finale Overlay: Left Headline + Right Session Card (stacks cleanly on mobile!) */}
              <div className="pointer-events-none absolute inset-x-4 bottom-5 flex flex-col justify-end gap-4 sm:inset-x-8 sm:bottom-8 md:flex-row md:items-end md:justify-between lg:inset-x-14 lg:bottom-12">
                <div
                  ref={heroHudLeftRef}
                  className="max-w-md text-white will-change-transform"
                  style={{ opacity: 0 }}
                >
                  <div className="mb-2.5 inline-flex items-center gap-2 rounded-full border border-[#C1EE69]/45 bg-[#04081A]/65 px-3 py-1 text-[11px] font-bold tracking-wide text-[#C1EE69] backdrop-blur-md">
                    <span className="size-1.5 rounded-full bg-[#C1EE69]" />
                    <span>{copy.hudTag}</span>
                  </div>
                  <h2 className="text-xl leading-tight font-extrabold tracking-tight drop-shadow sm:text-3xl lg:text-4xl rtl:tracking-normal">
                    {copy.hudTitle}
                  </h2>
                </div>

                <div
                  ref={heroHudCardRef}
                  className="pointer-events-auto w-full rounded-2xl border border-white/70 bg-white/92 p-4 text-[#090F24] shadow-[0_24px_60px_rgba(4,8,26,0.34)] backdrop-blur-xl will-change-transform sm:w-auto sm:min-w-[275px] sm:p-5"
                  style={{ opacity: 0 }}
                >
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-extrabold">{copy.hudSession}</div>
                      <div className="text-xs text-[#52607A]">{copy.hudLoc}</div>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#C1EE69] px-2.5 py-1 text-[11px] font-extrabold text-[#07120A]">
                      {copy.hudGoing}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 border-t border-[#090F24]/10 pt-3 text-center">
                    <div>
                      <strong className="block text-sm font-extrabold sm:text-base">4:45</strong>
                      <span className="text-[11px] font-semibold text-[#52607A]">
                        {copy.hudPaceLabel}
                      </span>
                    </div>
                    <div>
                      <strong className="block text-sm font-extrabold sm:text-base">96%</strong>
                      <span className="text-[11px] font-semibold text-[#52607A]">
                        {copy.hudFitLabel}
                      </span>
                    </div>
                    <div>
                      <strong className="block text-sm font-extrabold sm:text-base">07:00</strong>
                      <span className="text-[11px] font-semibold text-[#52607A]">
                        {copy.hudTimeLabel}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= SECTION 2: PINNED 5-SPORT STAGE (4 BESPOKE CREATIVE TRANSITIONS) ================= */}
      <section
        ref={sportsSectionRef}
        id="how-it-works"
        className="relative h-[390vh] bg-[#04081A] text-white lg:h-[520vh]"
      >
        <div className="sticky top-0 flex h-[100svh] w-full flex-col justify-center gap-4 overflow-hidden px-4 pt-20 pb-5 sm:px-6 lg:grid lg:grid-cols-[minmax(320px,420px)_1fr] lg:items-center lg:gap-12 lg:px-14 lg:pt-20 lg:pb-8">
          {/* Left Rail / Mobile Top Controls */}
          <div className="z-10 flex flex-col justify-center">
            <div className="mb-2 text-xs font-bold tracking-wider text-[#C1EE69] lg:mb-3">
              {currentChapter.num}
            </div>
            <h2 className="text-2xl leading-tight font-extrabold tracking-tight sm:text-3xl lg:min-h-[2.2em] lg:text-[2.75rem] rtl:tracking-normal rtl:leading-[1.25]">
              {currentChapter.heading}
            </h2>
            <p className="mt-2 hidden text-[15px] leading-relaxed text-slate-400 lg:mt-3 lg:mb-6 lg:block lg:min-h-[4.6em]">
              {currentChapter.desc}
            </p>

            {/* Sport Selector Pills (Horizontal Scroll on Mobile, Vertical Rail on Desktop) */}
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1 lg:mt-0 lg:flex-col lg:overflow-visible lg:pb-0">
              {copy.chapters.map((ch, idx) => {
                const isActive = idx === activeChapter;
                return (
                  <button
                    key={ch.num}
                    type="button"
                    onClick={() => scrollToSportChapter(idx)}
                    className={cn(
                      "relative flex shrink-0 items-center justify-between gap-3 overflow-hidden rounded-xl border px-3.5 py-2.5 text-start transition lg:w-full lg:rounded-2xl lg:px-4 lg:py-3",
                      isActive
                        ? "border-[#C1EE69]/55 bg-[#C1EE69]/12 text-white"
                        : "border-white/10 bg-white/[0.03] text-slate-400 hover:bg-white/[0.07] hover:text-white",
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className={cn(
                          "text-[11px] font-extrabold tabular-nums text-[#C1EE69]",
                          isActive ? "opacity-100" : "opacity-65",
                        )}
                      >
                        0{idx + 1}
                      </span>
                      <span className="text-xs font-bold whitespace-nowrap sm:text-sm">
                        {ch.tab}
                      </span>
                    </span>
                    <span className="hidden text-xs opacity-65 lg:inline">{ch.meta}</span>
                    <div
                      ref={(el) => {
                        tabBarRefs.current[idx] = el;
                      }}
                      className="absolute start-0 bottom-0 h-[2.5px] w-0 bg-[#C1EE69]"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Visual Stage (Full 5 High-Res Bright Sports + 4 Clean Code Cuts) */}
          <div className="relative min-h-[340px] flex-1 overflow-hidden rounded-3xl border border-white/15 bg-[#081026] shadow-[0_36px_90px_rgba(0,0,0,0.55)] lg:h-[min(76vh,660px)] lg:flex-none lg:rounded-[28px]">
            {/* Layer 0: Running */}
            <div ref={layer0Ref} className="absolute inset-0 z-[1] overflow-hidden">
              <div className="relative h-full w-full will-change-transform">
                <Image
                  src="/images/landing/running.jpg"
                  alt={copy.chapters[0].tab}
                  fill
                  sizes="(max-width: 1024px) 100vw, 62vw"
                  className="object-cover"
                />
              </div>
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#04081A]/10 via-transparent to-[#04081A]/80" />
            </div>

            {/* Layer 1: Swimming (Split-Lane Gate) */}
            <div
              ref={layer1Ref}
              className="absolute inset-0 z-[2] overflow-hidden will-change-[clip-path]"
              style={{ clipPath: "polygon(50% 0%, 50% 0%, 50% 100%, 50% 100%)" }}
            >
              <div className="relative h-full w-full will-change-transform">
                <Image
                  src="/images/landing/swimming.jpg"
                  alt={copy.chapters[1].tab}
                  fill
                  sizes="(max-width: 1024px) 100vw, 62vw"
                  className="object-cover"
                />
              </div>
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#04081A]/10 via-transparent to-[#04081A]/80" />
            </div>

            {/* Layer 2: Padel (Diagonal Smash Slice) */}
            <div
              ref={layer2Ref}
              className="absolute inset-0 z-[3] overflow-hidden will-change-[clip-path]"
              style={{ clipPath: "polygon(100% 0%, 100% 0%, 100% 0%, 100% 0%)" }}
            >
              <div className="relative h-full w-full will-change-transform">
                <Image
                  src="/images/landing/padel.jpg"
                  alt={copy.chapters[2].tab}
                  fill
                  sizes="(max-width: 1024px) 100vw, 62vw"
                  className="object-cover"
                />
              </div>
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#04081A]/10 via-transparent to-[#04081A]/80" />
            </div>

            {/* Layer 3: Alpine Ski (5 Staggered Carving Ribbons) */}
            <div className="pointer-events-none absolute inset-0 z-[4]">
              {[0, 1, 2, 3, 4].map((stripIdx) => (
                <div
                  key={stripIdx}
                  ref={(el) => {
                    stripRefs.current[stripIdx] = el;
                  }}
                  className="absolute inset-0 overflow-hidden will-change-[clip-path]"
                  style={{ clipPath: "inset(0% 0% 100% 100%)" }}
                >
                  <div className="relative h-full w-full will-change-transform">
                    <Image
                      src="/images/landing/ski.jpg"
                      alt={copy.chapters[3].tab}
                      fill
                      sizes="(max-width: 1024px) 100vw, 62vw"
                      className="object-cover"
                    />
                  </div>
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#04081A]/10 via-transparent to-[#04081A]/80" />
                </div>
              ))}
            </div>

            {/* Layer 4: Waterfront Community (Horizon Stadium Aperture) */}
            <div
              ref={layer4Ref}
              className="absolute inset-0 z-[5] overflow-hidden will-change-[clip-path]"
              style={{ clipPath: "inset(50% 50% 50% 50% round 999px)" }}
            >
              <div className="relative h-full w-full will-change-transform">
                <Image
                  src="/images/landing/community.jpg"
                  alt={copy.chapters[4].tab}
                  fill
                  sizes="(max-width: 1024px) 100vw, 62vw"
                  className="object-cover"
                />
              </div>
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#04081A]/10 via-transparent to-[#04081A]/80" />
            </div>

            {/* Ultra-subtle glass specular sheen */}
            <div
              ref={stageSheenRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 opacity-0 will-change-transform"
              style={{
                background:
                  "linear-gradient(120deg, transparent 35%, rgba(255,255,255,0.2) 50%, transparent 65%)",
              }}
            />

            {/* Floating Live Session Card */}
            <div className="absolute inset-x-3 bottom-3 z-30 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-[#04081A]/75 px-4 py-3.5 backdrop-blur-xl sm:inset-x-5 sm:bottom-5 sm:px-5 sm:py-4">
              <div>
                <div className="text-sm font-extrabold text-white sm:text-base">
                  {currentChapter.cardTitle}
                </div>
                <div className="mt-0.5 text-xs text-slate-300 sm:text-[13px]">
                  {currentChapter.cardMeta}
                </div>
              </div>
              <Link
                href={currentChapter.href}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#C1EE69] px-4 py-2 text-xs font-extrabold text-[#07120A] transition hover:bg-[#AEE648] sm:text-[13px]"
              >
                <span>{currentChapter.cardPill}</span>
                <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ================= SECTION 3: CONNECTED WORKFLOW (DESKTOP 3D TRI-FOLD + MOBILE NATIVE TABS) ================= */}
      <section
        ref={workflowSectionRef}
        id="community"
        className="relative bg-[radial-gradient(ellipse_75%_50%_at_50%_48%,rgba(193,238,105,0.22)_0%,rgba(246,248,251,0)_70%),#F6F8FB] py-20 text-[#090F24] lg:h-[265vh] lg:py-0"
      >
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-center px-4 sm:px-6 lg:sticky lg:top-0 lg:h-[100svh] lg:overflow-hidden lg:pt-16">
          <div className="mb-7 max-w-2xl text-center lg:mb-8">
            <div className="mb-3 inline-block rounded-full bg-[#C1EE69]/50 px-3.5 py-1 text-xs font-extrabold tracking-wider text-[#3E6B00] uppercase">
              {copy.wfBadge}
            </div>
            <h2 className="text-3xl leading-tight font-extrabold tracking-tight sm:text-5xl rtl:tracking-normal rtl:leading-[1.2]">
              {copy.wfTitle}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#52607A] sm:text-base lg:text-lg">
              {copy.wfSub}
            </p>
          </div>

          {/* Mobile Interactive 3-Tab Showcase (< lg) */}
          <div className="w-full max-w-md lg:hidden">
            <div className="mb-4 grid grid-cols-3 gap-1.5 rounded-2xl border border-[#090F24]/10 bg-white p-1.5 shadow-sm">
              {(
                [
                  ["left", copy.fDiscover],
                  ["center", copy.fGroups],
                  ["right", copy.fMessages],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setMobileWorkflowTab(key)}
                  className={cn(
                    "rounded-xl px-2 py-2.5 text-xs font-bold transition",
                    mobileWorkflowTab === key
                      ? "bg-[#090F24] text-[#C1EE69] shadow-sm"
                      : "text-[#52607A] hover:text-[#090F24]",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            {mobileWorkflowTab === "left" && (
              <div className="rounded-[24px] border border-white/15 bg-[#081026] p-5 text-white shadow-2xl">
                <div className="mb-3.5 flex items-center justify-between border-b border-white/10 pb-3 text-xs text-slate-400">
                  <span className="font-extrabold text-[#C1EE69]">{copy.pDiscover}</span>
                  <span>{copy.pOptIn}</span>
                </div>
                <div className="relative mb-4 grid h-32 place-items-center overflow-hidden rounded-2xl border border-[#C1EE69]/25 bg-[radial-gradient(circle_at_50%_50%,rgba(193,238,105,0.24)_0%,rgba(34,211,238,0.08)_45%,rgba(4,8,26,0.92)_78%)]">
                  <div className="absolute size-16 rounded-full border border-dashed border-[#C1EE69]/35" />
                  <div className="absolute size-32 rounded-full border border-dashed border-[#C1EE69]/30" />
                  <div className="relative rounded-full bg-[#C1EE69] px-3 py-1.5 text-[11px] font-extrabold text-[#07120A] shadow-[0_0_0_8px_rgba(193,238,105,0.22)]">
                    ● {copy.pRadar}
                  </div>
                </div>
                <div className="mb-3.5 flex items-center gap-3">
                  <div className="relative size-12 shrink-0 overflow-hidden rounded-2xl border-2 border-[#C1EE69]">
                    <Image src="/images/landing/padel.jpg" alt="Athlete" fill sizes="48px" className="object-cover" />
                  </div>
                  <div>
                    <div className="text-sm font-extrabold">Camille L.</div>
                    <div className="text-xs text-slate-400">{copy.pDist}</div>
                  </div>
                  <span className="ms-auto rounded-full border border-[#C1EE69]/45 bg-[#C1EE69]/15 px-2.5 py-1 text-xs font-extrabold text-[#C1EE69]">
                    96%
                  </span>
                </div>
                <Link
                  href="/discover"
                  className="block w-full rounded-xl bg-[#C1EE69] py-2.5 text-center text-xs font-extrabold text-[#07120A]"
                >
                  {copy.pConnect}
                </Link>
              </div>
            )}

            {mobileWorkflowTab === "center" && (
              <div className="rounded-[24px] border border-[#C1EE69]/55 bg-gradient-to-br from-[#0D1736] to-[#060B1D] p-5 text-white shadow-2xl">
                <div className="mb-3.5 flex items-center justify-between border-b border-white/10 pb-3 text-xs text-slate-400">
                  <span className="font-extrabold text-[#C1EE69]">{copy.pSessions}</span>
                  <span>{copy.pOpen}</span>
                </div>
                <div className="relative mb-3.5 h-36 overflow-hidden rounded-2xl border border-white/15">
                  <Image src="/images/landing/padel.jpg" alt={copy.pSessionName} fill sizes="380px" className="object-cover" />
                  <span className="absolute start-2.5 top-2.5 rounded-full border border-[#C1EE69]/45 bg-[#04081A]/80 px-2.5 py-1 text-[10px] font-extrabold text-[#C1EE69]">
                    ● {copy.pTonight}
                  </span>
                </div>
                <div className="text-base font-extrabold">{copy.pSessionName}</div>
                <div className="mb-3.5 text-xs text-slate-400">{copy.pSessionMeta}</div>
                <div className="mb-3.5 flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs">
                  <span>{copy.pSquad}</span>
                  <strong className="text-[#C1EE69]">{copy.pSpotsFull}</strong>
                </div>
                <Link
                  href="/groups"
                  className="block w-full rounded-xl bg-[#C1EE69] py-2.5 text-center text-xs font-extrabold text-[#07120A]"
                >
                  {copy.pConfirmed}
                </Link>
              </div>
            )}

            {mobileWorkflowTab === "right" && (
              <div className="rounded-[24px] border border-white/15 bg-gradient-to-br from-[#0A1530] to-[#050919] p-5 text-white shadow-2xl">
                <div className="mb-3.5 flex items-center justify-between border-b border-white/10 pb-3 text-xs text-slate-400">
                  <span className="font-extrabold text-[#C1EE69]">{copy.pMessages}</span>
                  <span className="text-[#C1EE69]">● {copy.pOnline}</span>
                </div>
                <div className="mb-4 flex flex-col gap-2.5">
                  <div className="max-w-[88%] rounded-2xl bg-white/10 px-3.5 py-2.5 text-xs leading-relaxed text-slate-100">
                    <div className="mb-0.5 text-[10px] opacity-70">Camille · 18:10</div>
                    {copy.chat1}
                  </div>
                  <div className="max-w-[88%] self-end rounded-2xl bg-[#C1EE69] px-3.5 py-2.5 text-xs leading-relaxed font-semibold text-[#07120A]">
                    <div className="mb-0.5 text-[10px] opacity-70">{copy.chatYou}</div>
                    {copy.chat2}
                  </div>
                  <div className="max-w-[88%] rounded-2xl bg-white/10 px-3.5 py-2.5 text-xs leading-relaxed text-slate-100">
                    <div className="mb-0.5 text-[10px] opacity-70">Lucas · 18:13</div>
                    {copy.chat3}
                  </div>
                  {extraMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className="max-w-[88%] self-end rounded-2xl bg-[#C1EE69] px-3.5 py-2.5 text-xs leading-relaxed font-semibold text-[#07120A]"
                    >
                      <div className="mb-0.5 text-[10px] opacity-70">{copy.chatJustNow}</div>
                      {msg.text}
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickReply(copy.qr1)}
                    className="rounded-full border border-[#C1EE69]/40 bg-[#C1EE69]/12 px-3 py-1.5 text-xs font-bold text-[#C1EE69] transition hover:bg-[#C1EE69] hover:text-[#07120A]"
                  >
                    + {copy.qr1}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickReply(copy.qr2)}
                    className="rounded-full border border-[#C1EE69]/40 bg-[#C1EE69]/12 px-3 py-1.5 text-xs font-bold text-[#C1EE69] transition hover:bg-[#C1EE69] hover:text-[#07120A]"
                  >
                    + {copy.qr2}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Desktop 3D Tri-Fold Stage (lg+) */}
          <div
            dir="ltr"
            className="relative hidden h-[445px] w-[min(1180px,95vw)] items-center justify-center lg:flex"
            style={{ perspective: "2000px" }}
          >
            <div
              ref={badgeLeftRef}
              className="pointer-events-none absolute top-[-14px] left-7 z-25 inline-flex items-center gap-2 rounded-full border border-[#090F24]/10 bg-white px-4 py-2 text-xs font-extrabold text-[#090F24] shadow-[0_18px_40px_rgba(9,15,36,0.18)] will-change-transform"
              style={{ opacity: 0 }}
            >
              <span className="size-2 rounded-full bg-[#AEE648]" />
              <span>{copy.wfFloat1}</span>
            </div>
            <div
              ref={badgeRightRef}
              className="pointer-events-none absolute top-[-14px] right-7 z-25 inline-flex items-center gap-2 rounded-full border border-[#090F24]/10 bg-white px-4 py-2 text-xs font-extrabold text-[#090F24] shadow-[0_18px_40px_rgba(9,15,36,0.18)] will-change-transform"
              style={{ opacity: 0 }}
            >
              <span className="size-2 rounded-full bg-[#AEE648]" />
              <span>{copy.wfFloat2}</span>
            </div>

            {/* Left Wing: /discover */}
            <div
              ref={triLeftRef}
              dir={dir}
              className={cn(
                "absolute z-10 flex h-[428px] w-[320px] flex-col justify-between rounded-[26px] border bg-[#081026] p-5 text-white shadow-[0_34px_80px_rgba(9,15,36,0.24)] transition-[border-color,box-shadow] duration-200 will-change-transform xl:w-[362px]",
                spotlightPanel === "left"
                  ? "border-[#C1EE69]/80 shadow-[0_34px_90px_rgba(9,15,36,0.34),0_0_0_2px_rgba(193,238,105,0.38)]"
                  : "border-white/15",
              )}
              style={{ transformOrigin: "right center", backfaceVisibility: "hidden", opacity: 0 }}
            >
              <div>
                <div className="mb-3.5 flex items-center justify-between border-b border-white/10 pb-3 text-[11.5px] text-slate-400">
                  <span className="font-extrabold text-[#C1EE69]">{copy.pDiscover}</span>
                  <span>{copy.pOptIn}</span>
                </div>
                <div className="relative mb-3.5 grid h-[126px] place-items-center overflow-hidden rounded-2xl border border-[#C1EE69]/25 bg-[radial-gradient(circle_at_50%_50%,rgba(193,238,105,0.24)_0%,rgba(34,211,238,0.08)_42%,rgba(4,8,26,0.9)_75%)]">
                  <div className="absolute size-[70px] rounded-full border border-dashed border-[#C1EE69]/35" />
                  <div className="absolute size-[130px] rounded-full border border-dashed border-[#C1EE69]/30" />
                  <div className="absolute size-[195px] rounded-full border border-dashed border-[#C1EE69]/20" />
                  <div className="relative z-10 rounded-full bg-[#C1EE69] px-3 py-1.5 text-[11px] font-extrabold text-[#07120A] shadow-[0_0_0_8px_rgba(193,238,105,0.22)]">
                    ● {copy.pRadar}
                  </div>
                </div>
                <div className="mb-3.5 flex items-center gap-3">
                  <div className="relative size-12 shrink-0 overflow-hidden rounded-2xl border-2 border-[#C1EE69]">
                    <Image src="/images/landing/padel.jpg" alt="Camille" fill sizes="48px" className="object-cover" />
                  </div>
                  <div>
                    <div className="text-[15px] font-extrabold">Camille L.</div>
                    <div className="text-xs text-slate-400">{copy.pDist}</div>
                  </div>
                  <span className="ms-auto rounded-full border border-[#C1EE69]/45 bg-[#C1EE69]/15 px-2.5 py-1 text-[11.5px] font-extrabold text-[#C1EE69]">
                    96%
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <span className="rounded-full border border-[#C1EE69]/40 bg-[#C1EE69]/15 px-2.5 py-1 text-[11px] font-semibold text-[#C1EE69]">
                    Padel · 4.0
                  </span>
                  <span className="rounded-full border border-[#C1EE69]/40 bg-[#C1EE69]/15 px-2.5 py-1 text-[11px] font-semibold text-[#C1EE69]">
                    Run · 4:50/km
                  </span>
                  <span className="rounded-full border border-white/10 bg-white/8 px-2.5 py-1 text-[11px] font-semibold text-slate-200">
                    Swim
                  </span>
                </div>
              </div>
              <Link
                href="/discover"
                className="block w-full rounded-xl bg-[#C1EE69] py-2.5 text-center text-[13px] font-extrabold text-[#07120A] transition hover:bg-[#AEE648]"
              >
                {copy.pConnect}
              </Link>
            </div>

            {/* Center Core: /groups & /explore */}
            <div
              ref={triCenterRef}
              dir={dir}
              className={cn(
                "absolute z-15 flex h-[428px] w-[320px] flex-col justify-between rounded-[26px] border bg-gradient-to-br from-[#0D1736] to-[#060B1D] p-5 text-white shadow-[0_34px_80px_rgba(9,15,36,0.28)] transition-[border-color,box-shadow] duration-200 will-change-transform xl:w-[362px]",
                spotlightPanel === "center"
                  ? "border-[#C1EE69]/80 shadow-[0_34px_90px_rgba(9,15,36,0.34),0_0_0_2px_rgba(193,238,105,0.38)]"
                  : "border-white/15",
              )}
              style={{ backfaceVisibility: "hidden" }}
            >
              <div>
                <div className="mb-3.5 flex items-center justify-between border-b border-white/10 pb-3 text-[11.5px] text-slate-400">
                  <span className="font-extrabold text-[#C1EE69]">{copy.pSessions}</span>
                  <span>{copy.pOpen}</span>
                </div>
                <div className="relative mb-3.5 h-[146px] overflow-hidden rounded-2xl border border-white/15">
                  <Image
                    src="/images/landing/padel.jpg"
                    alt={copy.pSessionName}
                    fill
                    sizes="360px"
                    className="object-cover"
                  />
                  <span className="absolute start-2.5 top-2.5 rounded-full border border-[#C1EE69]/45 bg-[#04081A]/80 px-2.5 py-1 text-[10.5px] font-extrabold text-[#C1EE69]">
                    ● {copy.pTonight}
                  </span>
                </div>
                <div className="mb-1 text-[17px] font-extrabold">{copy.pSessionName}</div>
                <div className="mb-3.5 text-xs text-slate-400">{copy.pSessionMeta}</div>
                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs">
                  <span>{copy.pSquad}</span>
                  <strong className="text-[#C1EE69]">
                    {rsvpConfirmed ? copy.pSpotsFull : copy.pSpotsOpen}
                  </strong>
                </div>
              </div>
              <Link
                href="/groups"
                className="block w-full rounded-xl bg-[#C1EE69] py-2.5 text-center text-[13px] font-extrabold text-[#07120A] transition hover:bg-[#AEE648]"
              >
                {rsvpConfirmed ? copy.pConfirmed : copy.pReserve}
              </Link>
            </div>

            {/* Right Wing: /messages */}
            <div
              ref={triRightRef}
              dir={dir}
              className={cn(
                "absolute z-10 flex h-[428px] w-[320px] flex-col justify-between rounded-[26px] border bg-gradient-to-br from-[#0A1530] to-[#050919] p-5 text-white shadow-[0_34px_80px_rgba(9,15,36,0.24)] transition-[border-color,box-shadow] duration-200 will-change-transform xl:w-[362px]",
                spotlightPanel === "right"
                  ? "border-[#C1EE69]/80 shadow-[0_34px_90px_rgba(9,15,36,0.34),0_0_0_2px_rgba(193,238,105,0.38)]"
                  : "border-white/15",
              )}
              style={{ transformOrigin: "left center", backfaceVisibility: "hidden", opacity: 0 }}
            >
              <div>
                <div className="mb-3.5 flex items-center justify-between border-b border-white/10 pb-3 text-[11.5px] text-slate-400">
                  <span className="font-extrabold text-[#C1EE69]">{copy.pMessages}</span>
                  <span className="text-[#C1EE69]">● {copy.pOnline}</span>
                </div>
                <div className="flex min-h-[220px] flex-col gap-2">
                  <div
                    ref={(el) => {
                      msgRefs.current[0] = el;
                    }}
                    className="max-w-[88%] rounded-2xl bg-white/10 px-3 py-2 text-xs leading-relaxed text-slate-100 transition-all duration-300"
                    style={{ opacity: 0 }}
                  >
                    <div className="mb-0.5 text-[10px] opacity-70">Camille · 18:10</div>
                    {copy.chat1}
                  </div>
                  <div
                    ref={(el) => {
                      msgRefs.current[1] = el;
                    }}
                    className="max-w-[88%] self-end rounded-2xl bg-[#C1EE69] px-3 py-2 text-xs leading-relaxed font-semibold text-[#07120A] transition-all duration-300"
                    style={{ opacity: 0 }}
                  >
                    <div className="mb-0.5 text-[10px] opacity-70">{copy.chatYou}</div>
                    {copy.chat2}
                  </div>
                  <div
                    ref={(el) => {
                      msgRefs.current[2] = el;
                    }}
                    className="max-w-[88%] rounded-2xl bg-white/10 px-3 py-2 text-xs leading-relaxed text-slate-100 transition-all duration-300"
                    style={{ opacity: 0 }}
                  >
                    <div className="mb-0.5 text-[10px] opacity-70">Lucas · 18:13</div>
                    {copy.chat3}
                  </div>
                  {extraMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className="max-w-[88%] self-end rounded-2xl bg-[#C1EE69] px-3 py-2 text-xs leading-relaxed font-semibold text-[#07120A]"
                    >
                      <div className="mb-0.5 text-[10px] opacity-70">{copy.chatJustNow}</div>
                      {msg.text}
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => handleQuickReply(copy.qr1)}
                  className="rounded-full border border-[#C1EE69]/40 bg-[#C1EE69]/12 px-3 py-1.5 text-[11.5px] font-bold text-[#C1EE69] transition hover:bg-[#C1EE69] hover:text-[#07120A]"
                >
                  + {copy.qr1}
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickReply(copy.qr2)}
                  className="rounded-full border border-[#C1EE69]/40 bg-[#C1EE69]/12 px-3 py-1.5 text-[11.5px] font-bold text-[#C1EE69] transition hover:bg-[#C1EE69] hover:text-[#07120A]"
                >
                  + {copy.qr2}
                </button>
              </div>
            </div>
          </div>

          {/* Desktop Focus Switcher */}
          <div className="mt-4 hidden items-center justify-center gap-2 lg:flex">
            {(
              [
                ["left", copy.fDiscover],
                ["center", copy.fGroups],
                ["right", copy.fMessages],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSpotlightPanel(key)}
                className={cn(
                  "rounded-full border px-4 py-2 text-xs font-bold transition",
                  spotlightPanel === key
                    ? "border-[#090F24] bg-[#090F24] text-[#C1EE69]"
                    : "border-[#090F24]/15 bg-white text-[#090F24] hover:border-[#090F24]",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ================= SECTION 4: EVERY PART OF ATHLEZA + LIVE PUBLIC GROUPS ================= */}
      <section
        ref={exploreSectionRef}
        id="rooms"
        className="border-t border-white/10 bg-[#04081A] px-4 py-20 text-white sm:px-6 lg:px-14 lg:py-28"
      >
        <div className="mx-auto max-w-6xl">
          <div className="max-w-2xl">
            <div className="mb-3 inline-block rounded-full bg-[#C1EE69]/16 px-3.5 py-1 text-xs font-extrabold tracking-wider text-[#C1EE69] uppercase">
              {copy.exBadge}
            </div>
            <h2 className="text-3xl leading-tight font-extrabold tracking-tight sm:text-5xl rtl:tracking-normal rtl:leading-[1.22]">
              {copy.exTitle}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-400">
              {copy.exSub}
            </p>
          </div>

          {/* 7 Interactive Section Pills */}
          <div className="mt-7 flex gap-2 overflow-x-auto pb-2 sm:flex-wrap sm:overflow-visible">
            {copy.subpages.map((item) => {
              const active = item.key === activeSubpage;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleSubpageSelect(item.key)}
                  className={cn(
                    "shrink-0 rounded-full border px-4 py-2.5 text-xs font-bold transition sm:text-sm",
                    active
                      ? "border-[#C1EE69] bg-[#C1EE69] text-[#07120A]"
                      : "border-white/15 bg-white/[0.04] text-slate-300 hover:border-[#C1EE69]/45 hover:text-white",
                  )}
                >
                  {item.tab}
                </button>
              );
            })}
          </div>

          {/* Sub-Page Feature Preview Card */}
          <div className="mt-6 overflow-hidden rounded-3xl border border-white/15 bg-[#081026] shadow-[0_36px_90px_rgba(0,0,0,0.45)]">
            <div
              className={cn(
                "grid transition-all duration-200 lg:grid-cols-[1.05fr_1fr]",
                isSwitchingSubpage ? "translate-y-2 opacity-0" : "translate-y-0 opacity-100",
              )}
            >
              <div className="relative min-h-[220px] sm:min-h-[300px] lg:min-h-[370px]">
                <Image
                  src={currentSubpage.image}
                  alt={currentSubpage.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#081026]/10 to-[#081026]/90 lg:bg-gradient-to-r lg:from-[#081026]/10 lg:to-[#081026]/92 rtl:lg:bg-gradient-to-l"
                />
                <div className="absolute start-4 bottom-4 rounded-xl border border-[#C1EE69]/45 bg-[#04081A]/80 px-3.5 py-2 text-xs font-bold text-[#C1EE69] backdrop-blur-md sm:start-5 sm:bottom-5">
                  {currentSubpage.badge}
                </div>
              </div>

              <div className="flex flex-col justify-center gap-4 p-6 sm:p-8 lg:p-10">
                <div className="text-xs font-extrabold tracking-wider text-[#C1EE69]">
                  {currentSubpage.kicker}
                </div>
                <h3 className="text-2xl leading-snug font-extrabold sm:text-3xl">
                  {currentSubpage.title}
                </h3>
                <p className="text-sm leading-relaxed text-slate-300 sm:text-[15px]">
                  {currentSubpage.desc}
                </p>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  {currentSubpage.highlights.map(([label, detail]) => (
                    <div
                      key={label}
                      className="rounded-2xl border border-white/10 bg-white/[0.05] px-3.5 py-3 text-xs font-semibold text-slate-100 sm:text-[13px]"
                    >
                      <span className="mb-1 block text-[10.5px] font-extrabold text-[#C1EE69]">
                        {label}
                      </span>
                      {detail}
                    </div>
                  ))}
                </div>

                <div className="pt-1">
                  <Link
                    href={currentSubpage.href}
                    className="inline-flex items-center gap-2 rounded-full bg-[#C1EE69] px-5 py-2.5 text-xs font-extrabold text-[#07120A] transition hover:bg-[#AEE648] sm:text-sm"
                  >
                    <span>{copy.openSectionCta}</span>
                    <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Live Open Public Groups from /api/explore */}
          <div className="mt-16">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-extrabold tracking-wider text-[#C1EE69] uppercase">
                  {publicGroups.length > 0 ? ex.landingEyebrow : t.communityEyebrow}
                </p>
                <h3 className="mt-2 max-w-2xl text-2xl font-extrabold sm:text-3xl">
                  {publicGroups.length > 0
                    ? format(ex.landingTitle, { appName: APP_NAME })
                    : t.communityTitle}
                </h3>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
                  {publicGroups.length > 0 ? ex.landingSubtitle : t.communityDesc}
                </p>
              </div>
              <Link
                href="/explore"
                className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-[#C1EE69]/40 bg-[#C1EE69]/12 px-5 py-2.5 text-sm font-bold text-[#C1EE69] transition hover:bg-[#C1EE69]/22 sm:self-auto"
              >
                <span>{ex.viewAllPublic}</span>
                <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
              </Link>
            </div>

            {publicGroups.length > 0 && (
              <div className="mt-7 grid gap-5 md:grid-cols-3">
                {publicGroups.map((group) => (
                  <article
                    key={group.id}
                    className="flex flex-col rounded-2xl border border-white/10 bg-white/[0.04] p-5 transition hover:-translate-y-0.5 hover:border-[#C1EE69]/45"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-[#C1EE69]/15 px-2.5 py-1 text-xs font-bold text-[#C1EE69]">
                        {translateSportName(locale, group.sport)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                        <UsersRound className="size-3.5" aria-hidden="true" />
                        {format(ex.memberCount, { count: group.member_count })}
                      </span>
                    </div>
                    <h4 className="mt-3 text-lg font-bold text-white">{group.name}</h4>
                    <p className="mt-2 line-clamp-2 flex-1 text-sm text-slate-400">
                      {group.description}
                    </p>
                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3.5 text-[#C1EE69]" aria-hidden="true" />
                        {[group.city, group.country].filter(Boolean).join(", ")}
                      </span>
                      <Link
                        href="/register"
                        className="font-bold text-[#C1EE69] hover:text-[#d8f79a]"
                      >
                        {ex.signUpToJoin}
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ================= SECTION 5: ARCHITECTURAL BENTO GRID (MESSAGES + 40+ SPORTS + SAFETY) ================= */}
      <section
        id="safety"
        className="border-t border-[#090F24]/8 bg-white px-4 py-20 text-[#090F24] sm:px-6 lg:px-14 lg:py-28"
      >
        <div className="mx-auto max-w-6xl">
          <div className="max-w-2xl">
            <div className="mb-3 inline-block rounded-full bg-[#C1EE69]/50 px-3.5 py-1 text-xs font-extrabold tracking-wider text-[#3E6B00] uppercase">
              {copy.bBadge}
            </div>
            <h2 className="text-3xl leading-tight font-extrabold tracking-tight sm:text-5xl rtl:tracking-normal rtl:leading-[1.2]">
              {copy.bTitle}
            </h2>
          </div>

          <div className="mt-10 grid gap-5 lg:grid-cols-12">
            {/* Tile 1: Real-Time Messaging */}
            <article
              ref={(el) => {
                bentoRefs.current[0] = el;
              }}
              className="flex min-h-[260px] translate-y-6 flex-col justify-between rounded-[28px] bg-[#081026] p-7 text-white opacity-0 transition-all duration-700 data-[revealed=true]:translate-y-0 data-[revealed=true]:opacity-100 lg:col-span-6"
            >
              <div>
                <div className="mb-2.5 text-xs font-extrabold tracking-wider text-[#C1EE69] uppercase">
                  {copy.b1Kicker}
                </div>
                <h3 className="text-2xl leading-snug font-extrabold sm:text-[1.75rem]">
                  {copy.b1Title}
                </h3>
                <p className="mt-2.5 max-w-md text-sm leading-relaxed text-slate-300">
                  {copy.b1Desc}
                </p>
              </div>
              <div className="mt-5 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.07] px-3.5 py-2.5 text-xs sm:text-[13px]">
                  <span>
                    <strong>{copy.b1Msg1Author}</strong> · {copy.b1Msg1Text}
                  </span>
                  <span className="shrink-0 rounded-full bg-[#C1EE69] px-2.5 py-0.5 text-[11px] font-extrabold text-[#07120A]">
                    {copy.b1Unread}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.07] px-3.5 py-2.5 text-xs sm:text-[13px]">
                  <span>
                    <strong>{copy.b1Msg2Author}</strong> · {copy.b1Msg2Text}
                  </span>
                  <span className="shrink-0 rounded-full bg-[#C1EE69] px-2.5 py-0.5 text-[11px] font-extrabold text-[#07120A]">
                    {copy.b1Live}
                  </span>
                </div>
              </div>
            </article>

            {/* Tile 2: Signature Electric Lime Card */}
            <article
              ref={(el) => {
                bentoRefs.current[1] = el;
              }}
              className="flex min-h-[260px] translate-y-6 flex-col justify-between rounded-[28px] bg-[#C1EE69] p-7 text-[#07120A] opacity-0 transition-all duration-700 data-[revealed=true]:translate-y-0 data-[revealed=true]:opacity-100 lg:col-span-6"
            >
              <div>
                <div className="mb-2.5 text-xs font-extrabold tracking-wider uppercase opacity-75">
                  {copy.b2Kicker}
                </div>
                <h3 className="text-2xl leading-snug font-extrabold sm:text-[1.75rem]">
                  {copy.b2Title}
                </h3>
                <p className="mt-2.5 max-w-md text-sm leading-relaxed opacity-85">
                  {copy.b2Desc}
                </p>
              </div>
              <div className="mt-6 flex items-baseline gap-2.5">
                <span className="text-4xl font-black tracking-tight sm:text-5xl">
                  {copy.b2StatNum}
                </span>
                <span className="text-base font-bold sm:text-lg">{copy.b2StatSuffix}</span>
              </div>
            </article>

            {/* Tile 3: Alpine Photo Card */}
            <article
              ref={(el) => {
                bentoRefs.current[2] = el;
              }}
              className="group relative flex min-h-[260px] translate-y-6 flex-col justify-between overflow-hidden rounded-[28px] bg-[#070D21] p-7 text-white opacity-0 transition-all duration-700 data-[revealed=true]:translate-y-0 data-[revealed=true]:opacity-100 lg:col-span-5"
            >
              <Image
                src="/images/landing/ski.jpg"
                alt={copy.b3Title}
                fill
                sizes="(max-width: 1024px) 100vw, 40vw"
                className="object-cover opacity-55 transition duration-500 group-hover:scale-105"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#04081A]/85 via-[#04081A]/25 to-transparent" />
              <div className="relative z-10">
                <div className="mb-2.5 text-xs font-extrabold tracking-wider text-[#C1EE69] uppercase">
                  {copy.b3Kicker}
                </div>
                <h3 className="text-2xl leading-snug font-extrabold sm:text-[1.75rem]">
                  {copy.b3Title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-200">
                  {copy.b3Desc}
                </p>
              </div>
            </article>

            {/* Tile 4: Safety & Privacy */}
            <article
              ref={(el) => {
                bentoRefs.current[3] = el;
              }}
              className="flex min-h-[260px] translate-y-6 flex-col justify-between rounded-[28px] border border-[#090F24]/8 bg-[#F6F8FB] p-7 text-[#090F24] opacity-0 transition-all duration-700 data-[revealed=true]:translate-y-0 data-[revealed=true]:opacity-100 lg:col-span-7"
            >
              <div>
                <div className="mb-2.5 inline-flex items-center gap-1.5 text-xs font-extrabold tracking-wider text-[#3E6B00] uppercase">
                  <ShieldCheck className="size-4" aria-hidden="true" />
                  <span>{copy.b4Kicker}</span>
                </div>
                <h3 className="text-2xl leading-snug font-extrabold sm:text-[1.75rem]">
                  {copy.b4Title}
                </h3>
                <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-[#52607A]">
                  {format(t.safetyDesc, { appName: APP_NAME })}
                </p>
              </div>
              <div>
                <div className="mt-5 flex flex-wrap gap-2">
                  {copy.safetyBadges.map((badge) => (
                    <span
                      key={badge}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#090F24]/10 bg-white px-3.5 py-1.5 text-xs font-bold text-[#090F24]"
                    >
                      <Check className="size-3.5 text-[#5D9B00]" aria-hidden="true" />
                      {badge}
                    </span>
                  ))}
                </div>
                <Link
                  href="/safety"
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-extrabold text-[#090F24] underline decoration-[#C1EE69] decoration-2 underline-offset-4 transition hover:text-[#3E6B00]"
                >
                  <span>{t.safetyCta}</span>
                  <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
                </Link>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* ================= SECTION 6: FLAGSHIP CLOSING CTA + FOOTER ================= */}
      <section
        ref={closingSectionRef}
        className="relative overflow-hidden bg-[#04081A] px-5 py-24 text-center text-white sm:py-32"
      >
        <Image
          src="/images/landing/community.jpg"
          alt={APP_NAME}
          fill
          sizes="100vw"
          className="object-cover opacity-32"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_65%_at_50%_50%,rgba(4,8,26,0.45)_0%,rgba(4,8,26,0.95)_100%)]"
        />
        <div className="relative z-10 mx-auto max-w-3xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#C1EE69]/40 bg-white/10 px-4 py-1.5 text-xs font-bold tracking-wider text-[#C1EE69] uppercase backdrop-blur-md">
            <span className="size-2 rounded-full bg-[#C1EE69]" />
            <span>{APP_NAME}</span>
          </div>
          <h2 className="text-3xl leading-tight font-extrabold tracking-tight sm:text-5xl lg:text-6xl rtl:tracking-normal rtl:leading-[1.2]">
            {copy.closeTitleStart}
            <span className="text-[#C1EE69]">{copy.closeTitleAccent}</span>
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base text-slate-300 sm:text-lg">
            {copy.closeSub}
          </p>
          <Link
            href="/register"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#C1EE69] px-8 py-4 text-base font-extrabold text-[#07120A] shadow-[0_12px_34px_rgba(193,238,105,0.35)] transition hover:-translate-y-0.5 hover:bg-[#AEE648]"
          >
            <span>{copy.closeCta}</span>
            <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-white/10 bg-[#020512] px-4 py-9 text-sm text-slate-400 sm:px-6 lg:px-14">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <Image
              src="/icon-192.png"
              alt={APP_NAME}
              width={22}
              height={22}
              className="size-[22px] rounded-md object-cover"
            />
            <p>{format(t.footerBeta, { appName: APP_NAME })}</p>
          </div>
          <nav
            aria-label="Legal and safety footer"
            className="flex flex-wrap gap-5 text-slate-300"
          >
            <Link href="/terms" className="transition hover:text-[#C1EE69]">
              {t.footerTerms}
            </Link>
            <Link href="/privacy" className="transition hover:text-[#C1EE69]">
              {t.footerPrivacy}
            </Link>
            <Link href="/safety" className="transition hover:text-[#C1EE69]">
              {t.footerSafety}
            </Link>
            <Link href="/mentions-legales" className="transition hover:text-[#C1EE69]">
              {t.footerLegal}
            </Link>
            <Link href="/contact" className="transition hover:text-[#C1EE69]">
              {t.footerContact}
            </Link>
          </nav>
        </div>
      </footer>
    </main>
  );
}
