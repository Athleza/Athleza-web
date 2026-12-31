import type { Locale } from "@/lib/i18n/config";

export type PwaInstallCopy = {
  badge: string;
  title: string;
  subtitle: string;
  installCta: string;
  iosGuideCta: string;
  dismissAria: string;
  iosStep1: string;
  iosStep2: string;
  gotIt: string;
};

export const PWA_DISMISS_STORAGE_KEY = "athleza-pwa-dismissed-at";
export const PWA_DISMISS_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 days

export function isDismissedRecently(storedValue: string | null, now = Date.now()): boolean {
  if (!storedValue) return false;
  const timestamp = Number(storedValue);
  if (!Number.isFinite(timestamp) || timestamp <= 0) return false;
  return now - timestamp < PWA_DISMISS_TTL_MS;
}

export function isIosDevice(userAgent: string, maxTouchPoints = 0): boolean {
  if (/iPhone|iPad|iPod/i.test(userAgent)) return true;
  // iPadOS 13+ reports Macintosh with touch points > 1
  if (/Macintosh/i.test(userAgent) && maxTouchPoints > 1) return true;
  return false;
}

export function shouldHideBannerOnPath(pathname: string): boolean {
  return (
    pathname.startsWith("/rooms/") ||
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/forgot-password" ||
    pathname === "/reset-password" ||
    pathname.startsWith("/admin")
  );
}

const COPY: Record<Locale, PwaInstallCopy> = {
  en: {
    badge: "Web App",
    title: "Add Athleza to your phone",
    subtitle: "Launch full-screen from your home screen — fast, free, no App Store needed.",
    installCta: "Install app",
    iosGuideCta: "How to add",
    dismissAria: "Dismiss install banner",
    iosStep1: "Tap the Share icon at the bottom of Safari.",
    iosStep2: "Scroll down and tap “Add to Home Screen”.",
    gotIt: "Got it",
  },
  fr: {
    badge: "App Web",
    title: "Ajoutez Athleza sur votre téléphone",
    subtitle: "Ouvrez en plein écran depuis l’écran d’accueil — rapide, gratuit, sans App Store.",
    installCta: "Installer",
    iosGuideCta: "Comment ajouter",
    dismissAria: "Fermer la bannière d’installation",
    iosStep1: "Touchez l’icône Partager en bas de Safari.",
    iosStep2: "Faites défiler et touchez « Sur l’écran d’accueil ».",
    gotIt: "Compris",
  },
  fa: {
    badge: "وب‌اپلیکیشن",
    title: "نصب Athleza روی صفحه گوشی",
    subtitle: "تمام‌صفحه مثل اپ واقعی باز میشه — سریع، رایگان و بدون نیاز به اپ‌استور.",
    installCta: "نصب اپ",
    iosGuideCta: "راهنمای نصب",
    dismissAria: "بستن بنر نصب",
    iosStep1: "روی دکمه Share (مربع با فلش بالا) پایین سافاری بزن.",
    iosStep2: "گزینه «Add to Home Screen» را انتخاب کن و Add را بزن.",
    gotIt: "متوجه شدم",
  },
  es: {
    badge: "App Web",
    title: "Añade Athleza a tu teléfono",
    subtitle: "Ábrela a pantalla completa desde tu inicio — rápida, gratis y sin App Store.",
    installCta: "Instalar",
    iosGuideCta: "Cómo añadir",
    dismissAria: "Cerrar aviso de instalación",
    iosStep1: "Toca el botón Compartir en la parte inferior de Safari.",
    iosStep2: "Desliza y toca «Añadir a pantalla de inicio».",
    gotIt: "Entendido",
  },
  pt: {
    badge: "App Web",
    title: "Adicione o Athleza ao seu celular",
    subtitle: "Abra em tela cheia direto da tela inicial — rápido, grátis e sem loja de apps.",
    installCta: "Instalar",
    iosGuideCta: "Como adicionar",
    dismissAria: "Fechar banner de instalação",
    iosStep1: "Toque no ícone Compartilhar na barra inferior do Safari.",
    iosStep2: "Role e toque em “Adicionar à Tela de Início”.",
    gotIt: "Entendi",
  },
  ar: {
    badge: "تطبيق ويب",
    title: "أضف Athleza إلى شاشة هاتفك",
    subtitle: "افتحه بملء الشاشة مثل تطبيق حقيقي — سريع ومجاني دون متجر تطبيقات.",
    installCta: "تثبيت",
    iosGuideCta: "طريقة الإضافة",
    dismissAria: "إغلاق إشعار التثبيت",
    iosStep1: "اضغط على زر المشاركة أسفل متصفح Safari.",
    iosStep2: "اختر «إضافة إلى الشاشة الرئيسية» ثم اضغط إضافة.",
    gotIt: "حسناً",
  },
  hi: {
    badge: "वेब ऐप",
    title: "Athleza को अपने फ़ोन में जोड़ें",
    subtitle: "होम स्क्रीन से फ़ुल-स्क्रीन खोलें — तेज़, मुफ़्त और बिना ऐप स्टोर के।",
    installCta: "इंस्टॉल करें",
    iosGuideCta: "कैसे जोड़ें",
    dismissAria: "इंस्टॉल बैनर बंद करें",
    iosStep1: "Safari में नीचे शेयर आइकन पर टैप करें।",
    iosStep2: "नीचे स्क्रॉल करें और “Add to Home Screen” चुनें।",
    gotIt: "समझ गया",
  },
  zh: {
    badge: "网页应用",
    title: "将 Athleza 添加到手机桌面",
    subtitle: "像原生 App 一样全屏打开 — 快速、免费，无需应用商店。",
    installCta: "安装应用",
    iosGuideCta: "如何添加",
    dismissAria: "关闭安装提示",
    iosStep1: "点击 Safari 底部的“分享”图标。",
    iosStep2: "向下滚动并点击“添加到主屏幕”。",
    gotIt: "知道了",
  },
};

export function getPwaInstallCopy(locale: Locale): PwaInstallCopy {
  return COPY[locale] ?? COPY.en;
}
