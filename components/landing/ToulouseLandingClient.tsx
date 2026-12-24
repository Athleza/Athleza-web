"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, MapPin, ShieldCheck, UsersRound } from "lucide-react";

import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { useI18n } from "@/components/providers/i18n-provider";
import { InviteShareButton } from "@/components/share/invite-share-button";
import { translateSportName } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import type { PublicGroupPreview } from "@/lib/sessions/types";
import { APP_NAME } from "@/lib/site-config";

type ToulouseCopy = {
  badge: string;
  h1Start: string;
  h1Accent: string;
  subtitle: string;
  ctaJoin: string;
  ctaBrowse: string;
  shareLabel: string;
  shareCopied: string;
  shareTitle: string;
  shareText: string;
  spotsLabel: string;
  liveEyebrow: string;
  liveTitle: string;
  liveSub: string;
  emptyTitle: string;
  emptyDesc: string;
  emptyCta: string;
  sportsEyebrow: string;
  sportsTitle: string;
  sports: readonly {
    title: string;
    spots: string;
    desc: string;
    image: string;
    tag: string;
  }[];
  faqEyebrow: string;
  faqTitle: string;
  faqs: readonly { q: string; a: string }[];
  closingTitle: string;
  closingSub: string;
  closingCta: string;
};

const TOULOUSE_FR: ToulouseCopy = {
  badge: "Toulouse · Communauté multisport gratuite",
  h1Start: "Trouvez vos partenaires de sport ",
  h1Accent: "à Toulouse.",
  subtitle:
    "Padel à Colomiers ou Labège, running sur les bords de Garonne et le Canal du Midi, natation à Nakache ou sorties ski Pyrénées : rejoignez gratuitement des sportifs de votre niveau à Toulouse.",
  ctaJoin: "Rejoindre Athleza Toulouse",
  ctaBrowse: "Voir les groupes ouverts",
  shareLabel: "Partager la page",
  shareCopied: "Lien copié !",
  shareTitle: "Athleza Toulouse — Partenaires de sport gratuits",
  shareText: "Trouve des partenaires de padel, running, natation ou ski à Toulouse sur Athleza (100% gratuit) : https://athleza.com/toulouse",
  spotsLabel: "Lieux populaires à Toulouse",
  liveEyebrow: "Groupes actifs à Toulouse",
  liveTitle: "Rejoignez une session ouverte dès cette semaine.",
  liveSub:
    "Consultez les clubs et sorties publiques autour de Toulouse, Blagnac, Colomiers, Balma et Labège.",
  emptyTitle: "Lancez le premier groupe de votre sport à Toulouse",
  emptyDesc:
    "Créez un groupe public en 30 secondes (padel, running, natation, escalade ou ski Pyrénées) et invitez des sportifs locaux de votre niveau.",
  emptyCta: "Créer un groupe à Toulouse",
  sportsEyebrow: "6 disciplines phares à Toulouse",
  sportsTitle: "Du Canal du Midi jusqu’aux Pyrénées.",
  sports: [
    {
      title: "Padel Toulouse",
      spots: "Toulouse Padel Club · 4Padel Colomiers · Padel Tolosa",
      desc: "Ne restez plus bloqué à 3 joueurs : trouvez un 4e joueur à votre niveau réel pour vos afterworks et week-ends.",
      image: "/images/landing/padel.jpg",
      tag: "Le plus recherché",
    },
    {
      title: "Running & Trail",
      spots: "Bords de Garonne · Canal du Midi · Pech David",
      desc: "Partagez vos sorties 5 km, 10 km ou prépa semi-marathon avec des coureurs à la même allure.",
      image: "/images/landing/running.jpg",
      tag: "Toutes allures",
    },
    {
      title: "Natation",
      spots: "Piscine Nakache · Léo Lagrange · Alex Jany",
      desc: "Partagez votre ligne d’eau le matin ou sur la pause déjeuner avec des nageurs réguliers.",
      image: "/images/landing/swimming.jpg",
      tag: "Matin & Midi",
    },
    {
      title: "Ski & Montagne Pyrénées",
      spots: "Ax 3 Domaines · Peyragudes · Saint-Lary",
      desc: "Organisez vos sorties ski, snowboard et randonnée du week-end au départ de Toulouse.",
      image: "/images/landing/ski.jpg",
      tag: "Week-ends",
    },
    {
      title: "Vélo Route & Gravel",
      spots: "Canal du Midi · Coteaux du Lauragais · Vallée de l’Ariège",
      desc: "Roulez en petit peloton adapté à votre moyenne horaire autour de la Ville Rose.",
      image: "/images/landing/community.jpg",
      tag: "Pelotons locaux",
    },
    {
      title: "Escalade & Bloc",
      spots: "Arkose · Block’Out · Altissimo Toulouse",
      desc: "Rencontrez des grimpeurs de votre niveau pour vos séances de bloc ou de voie en soirée.",
      image: "/images/landing/running.jpg",
      tag: "Soirées",
    },
  ],
  faqEyebrow: "Questions fréquentes · Toulouse",
  faqTitle: "Comment ça fonctionne à Toulouse ?",
  faqs: [
    {
      q: "Est-ce que Athleza est vraiment gratuit à Toulouse ?",
      a: "Oui, 100% gratuit (18+). Vous pouvez créer votre profil multisport, découvrir des partenaires à Toulouse, rejoindre des groupes et discuter dans la messagerie sans abonnement.",
    },
    {
      q: "Comment trouver un 4e joueur de padel ou un partenaire de running à Toulouse ?",
      a: "Indiquez vos sports et votre niveau réel, filtrez autour de Toulouse puis rejoignez un groupe ouvert ou connectez-vous directement avec des profils compatibles.",
    },
    {
      q: "Est-ce que mon adresse exacte est affichée sur la carte ?",
      a: "Jamais. L’apparition sur la carte est strictement opt-in (désactivée par défaut) et n’utilise qu’un rayon approximatif, avec outils de blocage et signalement immédiats.",
    },
  ],
  closingTitle: "Prêt pour votre prochaine session à Toulouse ?",
  closingSub:
    "Créez votre profil en moins d’une minute et rejoignez les premiers groupes toulousains sur Athleza.",
  closingCta: "Créer mon compte gratuit",
};

const TOULOUSE_EN: ToulouseCopy = {
  badge: "Toulouse · Free Local Multi-Sport Community",
  h1Start: "Find real sports partners ",
  h1Accent: "in Toulouse.",
  subtitle:
    "Padel in Colomiers or Labège, running along the Garonne & Canal du Midi, swimming at Nakache, or weekend Pyrenees ski trips — connect free with local athletes at your exact level.",
  ctaJoin: "Join Athleza Toulouse",
  ctaBrowse: "Browse open groups",
  shareLabel: "Share page",
  shareCopied: "Link copied!",
  shareTitle: "Athleza Toulouse — Free Local Sports Partners",
  shareText: "Find padel, running, swimming, climbing & Pyrenees ski partners in Toulouse on Athleza (100% free): https://athleza.com/toulouse",
  spotsLabel: "Popular spots around Toulouse",
  liveEyebrow: "Live Toulouse groups",
  liveTitle: "Join an open local session this week.",
  liveSub:
    "Explore public clubs and sessions around Toulouse, Blagnac, Colomiers, Balma, and Labège.",
  emptyTitle: "Start the first group for your sport in Toulouse",
  emptyDesc:
    "Create a public group in 30 seconds (padel, running, swimming, bouldering, or Pyrenees ski) and invite matched local partners.",
  emptyCta: "Create a Toulouse group",
  sportsEyebrow: "6 top sports in Toulouse",
  sportsTitle: "From the Canal du Midi to the Pyrenees.",
  sports: [
    {
      title: "Padel Toulouse",
      spots: "Toulouse Padel Club · 4Padel Colomiers · Padel Tolosa",
      desc: "Never cancel because you are missing a 4th — find level-matched doubles players across Toulouse.",
      image: "/images/landing/padel.jpg",
      tag: "Most active",
    },
    {
      title: "Running & Trail",
      spots: "Bords de Garonne · Canal du Midi · Pech David",
      desc: "Run 5K, 10K, or half-marathon prep with local runners who share your exact target pace.",
      image: "/images/landing/running.jpg",
      tag: "All paces",
    },
    {
      title: "Swimming",
      spots: "Piscine Nakache · Léo Lagrange · Alex Jany",
      desc: "Share morning or lunch lap sessions with consistent local swimmers.",
      image: "/images/landing/swimming.jpg",
      tag: "Morning & Lunch",
    },
    {
      title: "Pyrenees Ski & Mountain",
      spots: "Ax 3 Domaines · Peyragudes · Saint-Lary",
      desc: "Coordinate weekend ski, snowboard, and alpine hikes departing from Toulouse.",
      image: "/images/landing/ski.jpg",
      tag: "Weekends",
    },
    {
      title: "Road Cycling & Gravel",
      spots: "Canal du Midi · Lauragais Hills · Ariège Valley",
      desc: "Join small speed-matched pelotons riding out of Toulouse every week.",
      image: "/images/landing/community.jpg",
      tag: "Local rides",
    },
    {
      title: "Climbing & Bouldering",
      spots: "Arkose · Block’Out · Altissimo Toulouse",
      desc: "Meet evening climbing partners for bouldering and lead sessions across Toulouse.",
      image: "/images/landing/running.jpg",
      tag: "Evenings",
    },
  ],
  faqEyebrow: "FAQ · Toulouse",
  faqTitle: "How does Athleza work in Toulouse?",
  faqs: [
    {
      q: "Is Athleza completely free in Toulouse?",
      a: "Yes — 100% free (18+). Create your multi-sport passport, discover partners in Toulouse, join groups, and message connections with no subscription.",
    },
    {
      q: "How do I find a 4th padel player or running buddy in Toulouse?",
      a: "Pick your sports and real skill level, explore open Toulouse groups, or connect directly with compatible athletes nearby.",
    },
    {
      q: "Is my exact home address ever shown on the map?",
      a: "Never. Map visibility is strictly opt-in (off by default) and uses an approximate radius only, with instant block and report controls.",
    },
  ],
  closingTitle: "Ready for your next session in Toulouse?",
  closingSub:
    "Set up your profile in under a minute and join the growing Toulouse sports community on Athleza.",
  closingCta: "Create your free account",
};

const TOULOUSE_FA: ToulouseCopy = {
  badge: "تولوز · کامیونیتی چندورزشی رایگان",
  h1Start: "هم‌تمرین واقعی ورزشی پیدا کن ",
  h1Accent: "در تولوز.",
  subtitle:
    "پدل در Colomiers و Labège، دویدن کنار گارون و کانال دو میدی، شنا در Nakache یا اسکی آخر هفته پیرنه — رایگان با ورزشکاران هم‌سطح در تولوز آشنا شو.",
  ctaJoin: "عضویت در Athleza تولوز",
  ctaBrowse: "مشاهده گروه‌های باز",
  shareLabel: "اشتراک‌گذاری صفحه",
  shareCopied: "لینک کپی شد!",
  shareTitle: "Athleza Toulouse — هم‌تمرین ورزشی رایگان در تولوز",
  shareText: "هم‌تمرین پدل، دویدن، شنا و اسکی در تولوز روی Athleza (۱۰۰٪ رایگان): https://athleza.com/toulouse",
  spotsLabel: "مکان‌های محبوب ورزشی تولوز",
  liveEyebrow: "گروه‌های فعال تولوز",
  liveTitle: "همین هفته به یک جلسه باز در تولوز بپیوند.",
  liveSub: "گروه‌ها و جلسات عمومی فعال اطراف تولوز، Blagnac، Colomiers، Balma و Labège.",
  emptyTitle: "اولین گروه ورزش خودت را در تولوز بساز",
  emptyDesc:
    "در ۳۰ ثانیه یک گروه عمومی (پدل، دویدن، شنا، سنگ‌نوردی یا اسکی پیرنه) بساز و هم‌تمرین‌های هم‌سطح در تولوز را جمع کن.",
  emptyCta: "ساخت گروه در تولوز",
  sportsEyebrow: "۶ ورزش محبوب در تولوز",
  sportsTitle: "از کانال دو میدی تا پیست‌های پیرنه.",
  sports: [
    {
      title: "پدل تولوز",
      spots: "Toulouse Padel Club · 4Padel Colomiers · Padel Tolosa",
      desc: "دیگر برای نفر چهارم معطل نشو — بازیکن هم‌سطح برای بازی‌های عصرگاهی و آخر هفته پیدا کن.",
      image: "/images/landing/padel.jpg",
      tag: "پرطرفدارترین",
    },
    {
      title: "دویدن و تریل",
      spots: "Bords de Garonne · Canal du Midi · Pech David",
      desc: "تمرین ۵ یا ۱۰ کیلومتر را با دوندگان هم‌سرعت خودت کنار رودخانه گارون انجام بده.",
      image: "/images/landing/running.jpg",
      tag: "همه سرعت‌ها",
    },
    {
      title: "شنا",
      spots: "Piscine Nakache · Léo Lagrange · Alex Jany",
      desc: "در استخرهای تولوز با شناگران منظم صبحگاهی و ظهر هم‌لاین شو.",
      image: "/images/landing/swimming.jpg",
      tag: "صبح و ظهر",
    },
    {
      title: "اسکی و کوهستان پیرنه",
      spots: "Ax 3 Domaines · Peyragudes · Saint-Lary",
      desc: "برنامه‌های آخر هفته اسکی، اسنوبرد و کوهنوردی از مبدا تولوز را با تیم خودت هماهنگ کن.",
      image: "/images/landing/ski.jpg",
      tag: "آخر هفته‌ها",
    },
    {
      title: "دوچرخه جاده و گراول",
      spots: "Canal du Midi · Lauragais · Ariège",
      desc: "در گروه دوچرخه‌سواران هم‌سرعت اطراف تولوز رکاب بزن.",
      image: "/images/landing/community.jpg",
      tag: "گروه‌های محلی",
    },
    {
      title: "سنگ‌نوردی و بولدرینگ",
      spots: "Arkose · Block’Out · Altissimo Toulouse",
      desc: "هم‌تمرین هم‌سطح برای جلسات عصرگاهی سنگ‌نوردی در سالن‌های تولوز پیدا کن.",
      image: "/images/landing/running.jpg",
      tag: "عصرگاهی",
    },
  ],
  faqEyebrow: "سوالات متداول · تولوز",
  faqTitle: "Athleza در تولوز چطور کار می‌کند؟",
  faqs: [
    {
      q: "آیا استفاده از Athleza در تولوز کاملاً رایگان است؟",
      a: "بله، ۱۰۰٪ رایگان (۱۸+). بدون اشتراک می‌توانی پروفایل بسازی، هم‌تمرین پیدا کنی، عضو گروه‌ها شوی و در چت هماهنگ کنی.",
    },
    {
      q: "چطور نفر چهارم پدل یا هم‌تمرین دویدن در تولوز پیدا کنم؟",
      a: "رشته و سطح مهارتت را وارد کن، گروه‌های باز تولوز را ببین یا مستقیم با ورزشکاران هم‌سطح اطرافت وصل شو.",
    },
    {
      q: "آیا آدرس دقیق من روی نقشه نمایش داده می‌شود؟",
      a: "هرگز. نمایش روی نقشه کاملاً اختیاری (پیش‌فرض خاموش) و فقط به‌صورت شعاع تقریبی است.",
    },
  ],
  closingTitle: "آماده جلسه ورزشی بعدی در تولوز هستی؟",
  closingSub: "در کمتر از یک دقیقه حسابت را بساز و به اولین گروه‌های ورزشی تولوز بپیوند.",
  closingCta: "ساخت حساب رایگان",
};

function getToulouseCopy(locale: Locale): ToulouseCopy {
  if (locale === "fa") return TOULOUSE_FA;
  if (locale === "en") return TOULOUSE_EN;
  return TOULOUSE_FR;
}

const TOULOUSE_AREA_REGEX =
  /toulouse|blagnac|colomiers|lab[eè]ge|balma|ramonville|tournefeuille|muret|pyr[eé]n[eé]es|garonne/i;

const TOULOUSE_SPOTS = [
  "Bords de Garonne",
  "Canal du Midi",
  "4Padel Colomiers",
  "Toulouse Padel Club",
  "Piscine Nakache",
  "Pyrénées",
  "Arkose Toulouse",
];

export function ToulouseLandingClient() {
  const { locale, messages, engagement, format } = useI18n();
  const t = messages.landing;
  const ex = engagement.explore;
  const copy = getToulouseCopy(locale);

  const [groups, setGroups] = useState<PublicGroupPreview[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const res = await fetch("/api/explore?limit=36");
        const body = (await res.json().catch(() => null)) as {
          groups?: PublicGroupPreview[];
        } | null;
        if (!ignore && Array.isArray(body?.groups)) {
          setGroups(body.groups);
        }
      } catch {
        // Silent fallback
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }
    void load();
    return () => {
      ignore = true;
    };
  }, []);

  const toulouseGroups = useMemo(() => {
    return groups.filter((g) =>
      TOULOUSE_AREA_REGEX.test(
        [g.city ?? "", g.name, g.description].join(" "),
      ),
    );
  }, [groups]);

  return (
    <main className="min-h-screen bg-[#F6F8FB] text-[#090F24]">
      {/* Sticky Clean Navbar */}
      <header className="sticky top-0 z-50 flex h-16 items-center justify-between gap-3 border-b border-[#090F24]/8 bg-[#F6F8FB]/85 px-4 backdrop-blur-xl sm:px-6 lg:px-12">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 text-lg font-extrabold tracking-tight text-[#090F24] sm:text-xl"
        >
          <Image
            src="/icon-192.png"
            alt={APP_NAME}
            width={30}
            height={30}
            priority
            className="size-7 rounded-lg object-cover sm:size-[30px]"
          />
          <span>{APP_NAME}</span>
          <span className="hidden rounded-full bg-[#C1EE69] px-2.5 py-0.5 text-[11px] font-extrabold text-[#07120A] sm:inline-block">
            Toulouse
          </span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-2.5">
          <LanguageSwitcher compact tone="light" />
          <Link
            href="/login"
            className="rounded-full px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-900/5 sm:px-4 sm:py-2 sm:text-sm"
          >
            {t.logIn}
          </Link>
          <Link
            href="/register"
            className="rounded-full bg-[#C1EE69] px-3.5 py-2 text-xs font-extrabold text-[#07120A] shadow-[0_4px_14px_rgba(193,238,105,0.35)] transition hover:bg-[#AEE648] sm:px-5 sm:text-sm"
          >
            {format(t.joinApp, { appName: APP_NAME })}
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[radial-gradient(ellipse_65%_45%_at_50%_0%,rgba(193,238,105,0.28)_0%,rgba(193,238,105,0)_72%),linear-gradient(180deg,#FFFFFF_0%,#F6F8FB_100%)] px-4 pt-14 pb-16 sm:px-6 lg:px-14 lg:pt-20 lg:pb-24">
        <div className="mx-auto max-w-5xl text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#090F24]/10 bg-[#090F24]/5 px-4 py-1.5 text-xs font-bold text-[#090F24]">
            <MapPin className="size-3.5 text-[#5D9B00]" aria-hidden="true" />
            <span>{copy.badge}</span>
          </div>

          <h1 className="text-4xl leading-[1.08] font-extrabold tracking-tight text-[#090F24] sm:text-6xl lg:text-7xl rtl:tracking-normal rtl:leading-[1.2]">
            <span>{copy.h1Start}</span>
            <span className="mt-2 inline-block rounded-2xl bg-[#C1EE69] px-4 pt-0.5 pb-1.5 text-[#07120A]">
              {copy.h1Accent}
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed font-medium text-[#52607A] sm:text-lg lg:text-xl">
            {copy.subtitle}
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/register"
              className="w-full rounded-full bg-[#090F24] px-7 py-3.5 text-center text-sm font-bold text-white shadow-[0_12px_28px_rgba(9,15,36,0.2)] transition hover:-translate-y-0.5 sm:w-auto sm:text-[15px]"
            >
              {copy.ctaJoin}
            </Link>
            <a
              href="#toulouse-groups"
              className="w-full rounded-full border border-[#090F24]/15 bg-white px-7 py-3.5 text-center text-sm font-bold text-[#090F24] transition hover:border-[#090F24] sm:w-auto sm:text-[15px]"
            >
              {copy.ctaBrowse}
            </a>
            <InviteShareButton
              url="https://athleza.com/toulouse"
              title={copy.shareTitle}
              text={copy.shareText}
              label={copy.shareLabel}
              copiedLabel={copy.shareCopied}
              className="rounded-full border-[#090F24]/15 bg-white text-[#090F24] hover:bg-slate-100"
            />
          </div>

          <div className="mt-10">
            <p className="mb-3 text-xs font-bold tracking-wider text-[#52607A] uppercase">
              {copy.spotsLabel}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {TOULOUSE_SPOTS.map((spot) => (
                <span
                  key={spot}
                  className="rounded-full border border-[#090F24]/10 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#090F24] shadow-xs"
                >
                  {spot}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Live Toulouse Groups Section */}
      <section
        id="toulouse-groups"
        className="border-t border-white/10 bg-[#04081A] px-4 py-20 text-white sm:px-6 lg:px-14"
      >
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-extrabold tracking-wider text-[#C1EE69] uppercase">
                {copy.liveEyebrow}
              </p>
              <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">
                {copy.liveTitle}
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-400 sm:text-base">
                {copy.liveSub}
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

          {!isLoading && toulouseGroups.length > 0 ? (
            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {toulouseGroups.map((group) => (
                <article
                  key={group.id}
                  className="flex flex-col rounded-2xl border border-white/10 bg-white/[0.04] p-5 transition hover:-translate-y-0.5 hover:border-[#C1EE69]/50"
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
                  <h3 className="mt-3 text-lg font-bold text-white">{group.name}</h3>
                  <p className="mt-2 line-clamp-3 flex-1 text-sm text-slate-400">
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
          ) : (
            <div className="mt-8 rounded-3xl border border-[#C1EE69]/25 bg-white/[0.04] p-7 sm:p-9">
              <h3 className="text-xl font-extrabold text-white sm:text-2xl">
                {copy.emptyTitle}
              </h3>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
                {copy.emptyDesc}
              </p>
              <Link
                href="/groups/create"
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#C1EE69] px-6 py-3 text-sm font-extrabold text-[#07120A] transition hover:bg-[#AEE648]"
              >
                <span>{copy.emptyCta}</span>
                <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 6 Signature Toulouse Sports Grid */}
      <section className="bg-white px-4 py-20 sm:px-6 lg:px-14">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-2xl">
            <p className="mb-2 inline-block rounded-full bg-[#C1EE69]/50 px-3.5 py-1 text-xs font-extrabold tracking-wider text-[#3E6B00] uppercase">
              {copy.sportsEyebrow}
            </p>
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-5xl rtl:tracking-normal">
              {copy.sportsTitle}
            </h2>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {copy.sports.map((sport) => (
              <article
                key={sport.title}
                className="group flex flex-col overflow-hidden rounded-3xl border border-[#090F24]/8 bg-[#F6F8FB] transition hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="relative h-48 overflow-hidden bg-[#081026]">
                  <Image
                    src={sport.image}
                    alt={sport.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover transition duration-500 group-hover:scale-105"
                  />
                  <span className="absolute start-3.5 top-3.5 rounded-full bg-[#04081A]/80 px-3 py-1 text-[11px] font-extrabold text-[#C1EE69] backdrop-blur-md">
                    {sport.tag}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="text-xl font-extrabold text-[#090F24]">
                    {sport.title}
                  </h3>
                  <p className="mt-1 text-xs font-bold text-[#3E6B00]">
                    {sport.spots}
                  </p>
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-[#52607A]">
                    {sport.desc}
                  </p>
                  <Link
                    href="/register"
                    className="mt-5 inline-flex items-center gap-1.5 text-sm font-extrabold text-[#090F24] underline decoration-[#C1EE69] decoration-2 underline-offset-4 hover:text-[#3E6B00]"
                  >
                    <span>{copy.ctaJoin}</span>
                    <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Local SEO FAQ */}
      <section className="border-t border-[#090F24]/8 bg-[#F6F8FB] px-4 py-20 sm:px-6 lg:px-14">
        <div className="mx-auto max-w-4xl">
          <div className="mb-10 text-center">
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-[#C1EE69]/45 px-3.5 py-1 text-xs font-extrabold text-[#3E6B00] uppercase">
              <ShieldCheck className="size-4" aria-hidden="true" />
              <span>{copy.faqEyebrow}</span>
            </div>
            <h2 className="text-3xl font-extrabold sm:text-4xl">{copy.faqTitle}</h2>
          </div>

          <div className="grid gap-4">
            {copy.faqs.map((item) => (
              <article
                key={item.q}
                className="rounded-2xl border border-[#090F24]/8 bg-white p-6 shadow-xs"
              >
                <h3 className="flex items-start gap-2.5 text-base font-extrabold text-[#090F24] sm:text-lg">
                  <Check className="mt-1 size-4 shrink-0 text-[#5D9B00]" aria-hidden="true" />
                  <span>{item.q}</span>
                </h3>
                <p className="mt-2.5 ps-6.5 text-sm leading-relaxed text-[#52607A] sm:text-[15px]">
                  {item.a}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Closing CTA + Footer */}
      <section className="bg-[#04081A] px-5 py-20 text-center text-white">
        <div className="mx-auto max-w-2xl">
          <h2 className="text-3xl font-extrabold sm:text-5xl">{copy.closingTitle}</h2>
          <p className="mt-4 text-base text-slate-300 sm:text-lg">{copy.closingSub}</p>
          <Link
            href="/register"
            className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#C1EE69] px-8 py-4 text-base font-extrabold text-[#07120A] shadow-[0_12px_32px_rgba(193,238,105,0.35)] transition hover:bg-[#AEE648]"
          >
            <span>{copy.closingCta}</span>
            <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-white/10 bg-[#020512] px-4 py-9 text-sm text-slate-400 sm:px-6 lg:px-14">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p>{format(t.footerBeta, { appName: APP_NAME })}</p>
          <nav aria-label="Legal and safety footer" className="flex flex-wrap gap-5 text-slate-300">
            <Link href="/terms" className="transition hover:text-[#C1EE69]">{t.footerTerms}</Link>
            <Link href="/privacy" className="transition hover:text-[#C1EE69]">{t.footerPrivacy}</Link>
            <Link href="/safety" className="transition hover:text-[#C1EE69]">{t.footerSafety}</Link>
            <Link href="/mentions-legales" className="transition hover:text-[#C1EE69]">{t.footerLegal}</Link>
            <Link href="/contact" className="transition hover:text-[#C1EE69]">{t.footerContact}</Link>
          </nav>
        </div>
      </footer>
    </main>
  );
}
