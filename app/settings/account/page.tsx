"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BellRing, Check, Mail } from "lucide-react";

import { useI18n } from "@/components/providers/i18n-provider";
import { useAuth } from "@/hooks/use-auth";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

type EmailAlertPreferences = {
  email_connection_requests: boolean;
  email_connection_accepted: boolean;
  email_matching_groups: boolean;
  email_group_sessions: boolean;
  email_direct_messages: boolean;
};

const DEFAULT_PREFS: EmailAlertPreferences = {
  email_connection_requests: true,
  email_connection_accepted: true,
  email_matching_groups: true,
  email_group_sessions: true,
  email_direct_messages: true,
};

type EmailAlertsCopy = {
  eyebrow: string;
  title: string;
  subtitle: string;
  saveBtn: string;
  savingBtn: string;
  savedMsg: string;
  loadError: string;
  saveError: string;
  items: Array<{
    key: keyof EmailAlertPreferences;
    label: string;
    desc: string;
  }>;
};

function getEmailAlertsCopy(locale: string): EmailAlertsCopy {
  if (locale === "fr") {
    return {
      eyebrow: "Notifications par e-mail",
      title: "Alertes e-mail intelligentes",
      subtitle: "Choisissez exactement quels événements Athleza vous envoie par e-mail.",
      saveBtn: "Enregistrer les préférences",
      savingBtn: "Enregistrement…",
      savedMsg: "Préférences d’alertes e-mail enregistrées.",
      loadError: "Impossible de charger vos préférences e-mail.",
      saveError: "Impossible d’enregistrer vos préférences e-mail.",
      items: [
        {
          key: "email_connection_requests",
          label: "Demandes d’amis et partenaires",
          desc: "Recevez un e-mail dès qu’un athlète souhaite s’entraîner avec vous.",
        },
        {
          key: "email_connection_accepted",
          label: "Demandes acceptées",
          desc: "Soyez averti lorsqu’un athlète accepte votre invitation.",
        },
        {
          key: "email_matching_groups",
          label: "Nouveaux groupes dans votre ville ou vos sports favoris",
          desc: "Soyez parmi les premiers informés lorsqu’un groupe public ouvre près de chez vous ou dans vos sports.",
        },
        {
          key: "email_group_sessions",
          label: "Séances de groupe, RSVP et validations",
          desc: "Nouvelles séances planifiées, participants qui rejoignent votre session et adhésions approuvées.",
        },
        {
          key: "email_direct_messages",
          label: "Nouveaux messages directs (anti-spam)",
          desc: "Alerte e-mail lorsqu’on vous écrit — limité à 1 e-mail toutes les 6 heures par discussion.",
        },
      ],
    };
  }

  if (locale === "fa") {
    return {
      eyebrow: "هشدارهای ایمیلی",
      title: "تنظیمات ایمیل‌های اطلاع‌رسانی",
      subtitle: "دقیقاً انتخاب کن کدام اتفاق‌های Athleza به ایمیلت ارسال شود.",
      saveBtn: "ذخیره تنظیمات",
      savingBtn: "در حال ذخیره…",
      savedMsg: "تنظیمات هشدار ایمیلی ذخیره شد.",
      loadError: "امکان بارگذاری تنظیمات ایمیل وجود نداشت.",
      saveError: "تنظیمات ذخیره نشد؛ لطفاً دوباره تلاش کن.",
      items: [
        {
          key: "email_connection_requests",
          label: "درخواست‌های دوستی و هم‌تمرینی",
          desc: "وقتی ورزشکاری برایت درخواست دوستی بفرستد، سریع از طریق ایمیل باخبر شو.",
        },
        {
          key: "email_connection_accepted",
          label: "تایید درخواست دوستی",
          desc: "وقتی طرف مقابل درخواستت را قبول کرد، ایمیل بگیر تا تمرین را هماهنگ کنید.",
        },
        {
          key: "email_matching_groups",
          label: "گروه‌های جدید در منطقه یا ورزش‌های موردعلاقه‌ات",
          desc: "هر وقت گروه عمومی جدیدی در شهر تو یا در رشته‌های موردعلاقه‌ات ساخته شود، اطلاع‌رسانی می‌شوی.",
        },
        {
          key: "email_group_sessions",
          label: "قرارهای تمرین، RSVP و تایید عضویت گروه",
          desc: "اطلاع‌رسانی برای قرارهای تمرین جدید گروه، ثبت حضور اعضا در جلسه تو و تایید عضویت در گروه‌های خصوصی.",
        },
        {
          key: "email_direct_messages",
          label: "پیام‌های مستقیم جدید (ضد اسپم)",
          desc: "وقتی پیام جدیدی برایت می‌آید ایمیل می‌گیری — حداکثر ۱ ایمیل در هر ۶ ساعت برای هر گفتگو.",
        },
      ],
    };
  }

  return {
    eyebrow: "Email notifications",
    title: "Smart email alerts",
    subtitle: "Choose exactly which Athleza updates are delivered to your inbox.",
    saveBtn: "Save alert preferences",
    savingBtn: "Saving…",
    savedMsg: "Email alert preferences saved.",
    loadError: "Could not load your email alert preferences.",
    saveError: "Could not save your email alert preferences.",
    items: [
      {
        key: "email_connection_requests",
        label: "Friend & partner requests",
        desc: "Get an instant email when an athlete sends you a connection request.",
      },
      {
        key: "email_connection_accepted",
        label: "Accepted requests",
        desc: "Know right away when someone accepts your request so you can schedule a workout.",
      },
      {
        key: "email_matching_groups",
        label: "New groups in your city or favorite sports",
        desc: "Be alerted whenever a new public sports group launches in your area or matches your sports.",
      },
      {
        key: "email_group_sessions",
        label: "Group sessions, RSVPs & approvals",
        desc: "New workouts scheduled in your groups, athletes joining your session, and private group approvals.",
      },
      {
        key: "email_direct_messages",
        label: "New direct messages (anti-spam)",
        desc: "Inbox alert when a partner messages you — capped at 1 email per 6 hours per conversation.",
      },
    ],
  };
}

export default function AccountSettingsPage() {
  const { user, isAuthLoading, supabase } = useAuth();
  const { locale, messages, details } = useI18n();
  const t = messages.settings;
  const emailCopy = getEmailAlertsCopy(locale);
  const router = useRouter();

  const [prefs, setPrefs] = useState<EmailAlertPreferences>(DEFAULT_PREFS);
  const [prefsLoading, setPrefsLoading] = useState(true);
  const [prefsSaving, setPrefsSaving] = useState(false);
  const [prefsError, setPrefsError] = useState("");
  const [prefsSaved, setPrefsSaved] = useState(false);

  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isAuthLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }

    let cancelled = false;
    async function loadPreferences() {
      setPrefsLoading(true);
      setPrefsError("");
      try {
        const res = await fetch("/api/account/email-alerts");
        if (!res.ok) {
          if (!cancelled) setPrefsError(emailCopy.loadError);
          return;
        }
        const data = (await res.json()) as { preferences?: EmailAlertPreferences };
        if (!cancelled && data.preferences) {
          setPrefs(data.preferences);
        }
      } catch {
        if (!cancelled) setPrefsError(emailCopy.loadError);
      } finally {
        if (!cancelled) setPrefsLoading(false);
      }
    }

    void loadPreferences();
    return () => {
      cancelled = true;
    };
  }, [emailCopy.loadError, isAuthLoading, router, user]);

  if (!isAuthLoading && !user) return null;

  function togglePref(key: keyof EmailAlertPreferences) {
    setPrefsSaved(false);
    setPrefsError("");
    setPrefs((current) => ({ ...current, [key]: !current[key] }));
  }

  async function savePreferences() {
    setPrefsSaving(true);
    setPrefsError("");
    setPrefsSaved(false);
    try {
      const response = await fetch("/api/account/email-alerts", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(prefs),
      });
      const result = (await response.json()) as {
        error?: string;
        preferences?: EmailAlertPreferences;
      };
      if (!response.ok) {
        setPrefsError(result.error ?? emailCopy.saveError);
        return;
      }
      if (result.preferences) {
        setPrefs(result.preferences);
      }
      setPrefsSaved(true);
    } catch {
      setPrefsError(emailCopy.saveError);
    } finally {
      setPrefsSaving(false);
    }
  }

  async function removeAccount() {
    setBusy(true);
    setError("");
    const response = await fetch("/api/account", {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ confirmation }),
    });
    const result = (await response.json()) as {
      error?: string;
      cleanupWarnings?: string[];
    };
    if (!response.ok) {
      setError(result.error ?? "Account deletion failed.");
      setBusy(false);
      return;
    }
    if (result.cleanupWarnings?.length) {
      window.alert(
        "Your account was deleted, but some user-owned storage files could not be removed. Support has been advised to review the cleanup.",
      );
    }
    await supabase.auth.signOut();
    router.replace("/?accountDeleted=1");
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold">{t.title}</h1>

      <section className="mt-8 rounded-3xl border border-white/10 bg-surface/85 p-6 shadow-surface backdrop-blur-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-lime-300">
              <Mail className="size-3.5" aria-hidden="true" />
              <span>{emailCopy.eyebrow}</span>
            </p>
            <h2 className="mt-2 text-xl font-semibold text-white">
              {emailCopy.title}
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {emailCopy.subtitle}
            </p>
          </div>
          <BellRing className="size-6 shrink-0 text-lime-300/80" aria-hidden="true" />
        </div>

        {prefsLoading ? (
          <div className="mt-6 space-y-3">
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index} className="h-16 animate-pulse rounded-2xl bg-white/5" />
            ))}
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            {emailCopy.items.map((item) => {
              const checked = prefs[item.key];
              return (
                <label
                  key={item.key}
                  className="flex cursor-pointer items-start justify-between gap-4 rounded-2xl border border-white/8 bg-white/4 p-4 transition hover:border-white/15 hover:bg-white/6"
                >
                  <div className="min-w-0">
                    <span className="block text-sm font-semibold text-white">
                      {item.label}
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-slate-400">
                      {item.desc}
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={checked}
                    aria-label={item.label}
                    onClick={() => togglePref(item.key)}
                    className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                      checked ? "bg-lime-400" : "bg-slate-700"
                    }`}
                  >
                    <span
                      className={`inline-block size-5 rounded-full bg-slate-950 shadow transition-transform ${
                        checked ? "translate-x-5 rtl:-translate-x-5" : "translate-x-0.5 rtl:-translate-x-0.5"
                      }`}
                    />
                  </button>
                </label>
              );
            })}
          </div>
        )}

        {prefsError && (
          <p role="alert" className="mt-4 text-sm text-red-300">
            {prefsError}
          </p>
        )}

        {prefsSaved && (
          <p
            role="status"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-lime-300"
          >
            <Check className="size-4" aria-hidden="true" />
            <span>{emailCopy.savedMsg}</span>
          </p>
        )}

        <div className="mt-5 flex justify-end">
          <Button
            type="button"
            disabled={prefsLoading || prefsSaving}
            onClick={() => void savePreferences()}
          >
            {prefsSaving ? emailCopy.savingBtn : emailCopy.saveBtn}
          </Button>
        </div>
      </section>

      <section className="mt-8 rounded-3xl border border-red-400/20 bg-red-400/5 p-6">
        <h2 className="text-xl font-semibold">{t.deleteTitle}</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {details.system.accountDeleteDesc}
        </p>
        <Dialog>
          <DialogTrigger render={<Button variant="destructive" className="mt-5" />}>
            {t.deleteBtn}
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t.confirmTitle}</DialogTitle>
              <DialogDescription>{t.confirmDesc}</DialogDescription>
            </DialogHeader>
            <label htmlFor="confirmation" className="text-sm font-medium">
              {t.confirmationLabel}
            </label>
            <input
              id="confirmation"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              className="rounded-xl border border-white/10 bg-slate-950 px-4 py-3"
            />
            {error && (
              <p role="alert" className="text-sm text-red-300">
                {error}
              </p>
            )}
            <Button
              variant="destructive"
              disabled={confirmation !== "DELETE" || busy}
              onClick={() => void removeAccount()}
            >
              {busy ? messages.common.deleting : t.deletePermanent}
            </Button>
          </DialogContent>
        </Dialog>
      </section>
    </main>
  );
}
