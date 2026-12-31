import { APP_NAME } from "@/lib/site-config";

export type AlertEmailKind =
  | "connection_request"
  | "connection_accepted"
  | "new_matching_group"
  | "session_created"
  | "session_rsvp"
  | "group_approved"
  | "message";

export type EmailTemplatePayload = {
  kind: AlertEmailKind;
  recipientName: string;
  recipientLanguages: string[];
  title: string;
  body: string | null;
  href: string | null;
  metadata: Record<string, unknown>;
  baseUrl: string;
};

export type RenderedAlertEmail = {
  subject: string;
  html: string;
  text: string;
};

type EmailLang = "en" | "fr" | "fa";

export function escapeHtml(raw: string): string {
  return raw
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function resolveEmailLanguage(languages: string[] | null | undefined): EmailLang {
  if (!Array.isArray(languages) || languages.length === 0) return "en";
  for (const entry of languages) {
    const normalized = String(entry ?? "").trim().toLowerCase();
    if (normalized === "fr" || normalized.startsWith("fr-") || normalized.includes("french") || normalized.includes("français")) {
      return "fr";
    }
    if (normalized === "fa" || normalized.startsWith("fa-") || normalized.includes("persian") || normalized.includes("farsi") || normalized.includes("فارسی")) {
      return "fa";
    }
    if (normalized === "en" || normalized.startsWith("en-") || normalized.includes("english")) {
      return "en";
    }
  }
  return "en";
}

function buildAbsoluteUrl(baseUrl: string, href: string | null): string {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  if (!href || !href.startsWith("/")) return `${cleanBase}/dashboard`;
  return `${cleanBase}${href}`;
}

export function renderAlertEmail(payload: EmailTemplatePayload): RenderedAlertEmail {
  const lang = resolveEmailLanguage(payload.recipientLanguages);
  const isRtl = lang === "fa";
  const name = payload.recipientName.trim() || (lang === "fa" ? "ورزشکار" : lang === "fr" ? "Athlète" : "Athlete");
  const actionUrl = buildAbsoluteUrl(payload.baseUrl, payload.href);
  const settingsUrl = buildAbsoluteUrl(payload.baseUrl, "/settings/account");

  const meta = payload.metadata ?? {};
  const sport = typeof meta.sport === "string" ? meta.sport : "";
  const city = typeof meta.city === "string" ? meta.city : "";
  const groupName = typeof meta.groupName === "string" && meta.groupName ? meta.groupName : payload.title;
  const actorName = typeof meta.actorName === "string" && meta.actorName ? meta.actorName : payload.title;

  let eyebrow = "";
  let subject = "";
  let headline = "";
  let message = "";
  let ctaLabel = "";

  if (payload.kind === "connection_request") {
    if (lang === "fr") {
      eyebrow = "NOUVELLE DEMANDE DE PARTENAIRE";
      subject = `${actorName} souhaite s'entraîner avec vous sur ${APP_NAME}`;
      headline = `${actorName} vous a envoyé une demande de connexion`;
      message = `Bonjour ${name}, ${actorName} aimerait se connecter avec vous sur ${APP_NAME} pour organiser vos prochaines séances de sport.`;
      ctaLabel = "Voir la demande";
    } else if (lang === "fa") {
      eyebrow = "درخواست دوستی و هم‌تمرینی جدید";
      subject = `${actorName} در ${APP_NAME} برایت درخواست دوستی فرستاد`;
      headline = `${actorName} می‌خواهد هم‌تمرین تو باشد`;
      message = `سلام ${name}، ${actorName} در ${APP_NAME} درخواست اتصال ورزشی برایت ارسال کرده است. می‌توانی همین الان پروفایلش را ببینی و تایید کنی.`;
      ctaLabel = "مشاهده درخواست";
    } else {
      eyebrow = "NEW PARTNER REQUEST";
      subject = `${actorName} wants to train with you on ${APP_NAME}`;
      headline = `${actorName} sent you a connection request`;
      message = `Hi ${name}, ${actorName} wants to connect with you on ${APP_NAME} to plan workouts and play together.`;
      ctaLabel = "Review request";
    }
  } else if (payload.kind === "connection_accepted") {
    if (lang === "fr") {
      eyebrow = "CONNEXION ACCEPTÉE";
      subject = `${actorName} a accepté votre demande sur ${APP_NAME}`;
      headline = `Vous êtes maintenant connecté avec ${actorName}`;
      message = `Bonne nouvelle ${name} ! ${actorName} a accepté votre demande. Envoyez un premier message pour planifier votre prochaine session.`;
      ctaLabel = "Envoyer un message";
    } else if (lang === "fa") {
      eyebrow = "تایید درخواست دوستی";
      subject = `${actorName} درخواست تو را در ${APP_NAME} قبول کرد!`;
      headline = `حالا با ${actorName} هم‌تمرین هستی`;
      message = `خبر خوب ${name}! ${actorName} درخواست دوستی‌ات را قبول کرد. همین الان اولین پیام را بفرست و تمرین بعدی را هماهنگ کنید.`;
      ctaLabel = "شروع گفتگو";
    } else {
      eyebrow = "CONNECTION ACCEPTED";
      subject = `${actorName} accepted your partner request on ${APP_NAME}`;
      headline = `You’re now connected with ${actorName}`;
      message = `Great news ${name}! ${actorName} accepted your request. Send a quick message to plan your first session together.`;
      ctaLabel = "Say hello";
    }
  } else if (payload.kind === "new_matching_group") {
    const locationPart = [sport, city].filter(Boolean).join(" · ");
    if (lang === "fr") {
      eyebrow = "NOUVEAU GROUPE POUR VOUS";
      subject = `Nouveau groupe ${sport || "sport"} ${city ? `à ${city}` : ""} : ${groupName}`;
      headline = groupName;
      message = `Bonjour ${name}, un nouveau groupe public correspondant à votre ville ou vos sports favoris vient d’ouvrir (${locationPart || APP_NAME}). Rejoignez les premiers membres !`;
      ctaLabel = "Découvrir le groupe";
    } else if (lang === "fa") {
      eyebrow = "گروه جدید متناسب با شهر و ورزش تو";
      subject = `گروه جدید ${sport || "ورزشی"} ${city ? `در ${city}` : ""}: ${groupName}`;
      headline = groupName;
      message = `سلام ${name}، یک گروه عمومی جدید مطابق با منطقه یا ورزش‌های موردعلاقه‌ات ساخته شد (${locationPart || APP_NAME}). جزو اولین اعضای گروه شو!`;
      ctaLabel = "مشاهده گروه";
    } else {
      eyebrow = "NEW MATCHING GROUP";
      subject = `New ${sport || "sports"} group${city ? ` in ${city}` : ""}: ${groupName}`;
      headline = groupName;
      message = `Hi ${name}, a new public group matching your city or favorite sports just launched (${locationPart || APP_NAME}). Be among the first to join!`;
      ctaLabel = "Explore group";
    }
  } else if (payload.kind === "session_created") {
    if (lang === "fr") {
      eyebrow = "NOUVELLE SESSION PLANIFIÉE";
      subject = `Nouvelle séance : ${payload.title} (${groupName})`;
      headline = payload.title;
      message = `Bonjour ${name}, une nouvelle séance sportive vient d’être programmée${sport ? ` (${sport})` : ""}. Confirmez votre présence avant que les places ne soient complètes !`;
      ctaLabel = "Réserver ma place";
    } else if (lang === "fa") {
      eyebrow = "جلسه ورزشی جدید";
      subject = `جلسه جدید برنامه‌ریزی شد: ${payload.title}`;
      headline = payload.title;
      message = `سلام ${name}، یک جلسه تمرین جدید${sport ? ` (${sport})` : ""} در گروه تو ثبت شد. قبل از پر شدن ظرفیت، حضورت را تایید کن!`;
      ctaLabel = "ثبت حضور (RSVP)";
    } else {
      eyebrow = "NEW SESSION SCHEDULED";
      subject = `New session scheduled: ${payload.title}`;
      headline = payload.title;
      message = `Hi ${name}, a new workout session${sport ? ` (${sport})` : ""} was just published in your community. Lock in your spot before it fills up!`;
      ctaLabel = "RSVP now";
    }
  } else if (payload.kind === "session_rsvp") {
    const sessionTitle = typeof meta.sessionTitle === "string" && meta.sessionTitle ? meta.sessionTitle : (payload.body ?? "");
    if (lang === "fr") {
      eyebrow = "NOUVEAU PARTICIPANT";
      subject = `${actorName} rejoint votre séance « ${sessionTitle} »`;
      headline = `${actorName} participe à votre session`;
      message = `Bonjour ${name}, ${actorName} vient de confirmer sa participation à « ${sessionTitle} » sur ${APP_NAME}.`;
      ctaLabel = "Voir la session";
    } else if (lang === "fa") {
      eyebrow = "عضو جدید در جلسه";
      subject = `${actorName} به جلسه «${sessionTitle}» پیوست`;
      headline = `${actorName} حضورش را تایید کرد`;
      message = `سلام ${name}، ${actorName} همین الان حضور خودش را در جلسه «${sessionTitle}» ثبت کرد.`;
      ctaLabel = "مشاهده جلسه";
    } else {
      eyebrow = "NEW SESSION RSVP";
      subject = `${actorName} joined your session “${sessionTitle}”`;
      headline = `${actorName} is joining your session`;
      message = `Hi ${name}, ${actorName} just confirmed their spot for “${sessionTitle}” on ${APP_NAME}.`;
      ctaLabel = "View session";
    }
  } else if (payload.kind === "group_approved") {
    if (lang === "fr") {
      eyebrow = "ADHÉSION APPROUVÉE";
      subject = `Bienvenue dans ${groupName} sur ${APP_NAME}`;
      headline = `Vous faites maintenant partie de ${groupName}`;
      message = `Bonjour ${name}, votre demande pour rejoindre « ${groupName} » a été acceptée. Consultez les prochaines sorties du groupe !`;
      ctaLabel = "Ouvrir le groupe";
    } else if (lang === "fa") {
      eyebrow = "تایید عضویت در گروه";
      subject = `عضویت تو در گروه ${groupName} تایید شد`;
      headline = `به گروه ${groupName} خوش آمدی!`;
      message = `سلام ${name}، درخواست عضویت تو در «${groupName}» تایید شد. الان می‌توانی جلسات و پست‌های گروه را ببینی.`;
      ctaLabel = "ورود به گروه";
    } else {
      eyebrow = "GROUP APPROVED";
      subject = `You’re in! Welcome to ${groupName} on ${APP_NAME}`;
      headline = `You’ve been approved to join ${groupName}`;
      message = `Hi ${name}, your request to join “${groupName}” was approved. Jump in to see upcoming sessions and posts.`;
      ctaLabel = "Open group";
    }
  } else {
    // message
    const snippet = payload.body ? `“${payload.body}”` : "";
    if (lang === "fr") {
      eyebrow = "NOUVEAU MESSAGE DIRECT";
      subject = `Nouveau message de ${actorName} sur ${APP_NAME}`;
      headline = `${actorName} vous a écrit`;
      message = `Bonjour ${name}, vous avez reçu un nouveau message de ${actorName}${snippet ? ` : ${snippet}` : "."}`;
      ctaLabel = "Répondre au message";
    } else if (lang === "fa") {
      eyebrow = "پیام جدید";
      subject = `پیام جدید از ${actorName} در ${APP_NAME}`;
      headline = `${actorName} برایت پیام فرستاد`;
      message = `سلام ${name}، یک پیام جدید از ${actorName} داری${snippet ? `: ${snippet}` : "."}`;
      ctaLabel = "پاسخ به پیام";
    } else {
      eyebrow = "NEW DIRECT MESSAGE";
      subject = `New message from ${actorName} on ${APP_NAME}`;
      headline = `${actorName} sent you a message`;
      message = `Hi ${name}, you have a new message from ${actorName}${snippet ? `: ${snippet}` : "."}`;
      ctaLabel = "Reply on Athleza";
    }
  }

  const footerNote =
    lang === "fr"
      ? "Vous recevez cet e-mail car les alertes e-mail sont activées sur votre compte Athleza."
      : lang === "fa"
        ? "این ایمیل به دلیل فعال بودن هشدارهای ایمیلی در حساب Athleza برای تو ارسال شده است."
        : "You’re receiving this email because email alerts are enabled on your Athleza account.";

  const manageLabel =
    lang === "fr"
      ? "Gérer mes alertes e-mail"
      : lang === "fa"
        ? "مدیریت تنظیمات ایمیل"
        : "Manage email alerts";

  const dirAttr = isRtl ? "rtl" : "ltr";
  const align = isRtl ? "right" : "left";

  const html = `<!DOCTYPE html>
<html lang="${lang}" dir="${dirAttr}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:24px 12px;background:#F4F7FB;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Roboto,sans-serif;color:#090F24;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#FFFFFF;border-radius:20px;overflow:hidden;border:1px solid #E2E8F0;">
    <tr>
      <td style="background:#04081A;padding:24px 28px;text-align:${align};">
        <span style="display:inline-block;background:#C1EE69;color:#07120A;font-size:11px;font-weight:800;letter-spacing:0.06em;padding:5px 11px;border-radius:999px;">${escapeHtml(APP_NAME.toUpperCase())}</span>
        <div style="margin-top:14px;color:#C1EE69;font-size:11px;font-weight:700;letter-spacing:0.08em;">${escapeHtml(eyebrow)}</div>
        <h1 style="margin:6px 0 0;color:#FFFFFF;font-size:22px;line-height:1.3;font-weight:800;">${escapeHtml(headline)}</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:28px;text-align:${align};">
        <p style="margin:0 0 24px;font-size:15px;line-height:1.65;color:#334155;">${escapeHtml(message)}</p>
        <a href="${escapeHtml(actionUrl)}" style="display:inline-block;background:#C1EE69;color:#07120A;text-decoration:none;font-size:14px;font-weight:800;padding:13px 24px;border-radius:999px;">${escapeHtml(ctaLabel)}</a>
      </td>
    </tr>
    <tr>
      <td style="padding:18px 28px;background:#F8FAFC;border-top:1px solid #E2E8F0;text-align:${align};font-size:12px;line-height:1.6;color:#64748B;">
        <div>${escapeHtml(footerNote)}</div>
        <div style="margin-top:6px;">
          <a href="${escapeHtml(settingsUrl)}" style="color:#090F24;font-weight:700;text-decoration:underline;">${escapeHtml(manageLabel)}</a>
        </div>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `${eyebrow}\n\n${headline}\n\n${message}\n\n${ctaLabel}: ${actionUrl}\n\n---\n${footerNote}\n${manageLabel}: ${settingsUrl}`;

  return { subject, html, text };
}

export function renderPasswordRecoveryEmail(params: {
  recipientName?: string | null;
  recipientLanguages?: string[] | null;
  resetUrl: string;
}): RenderedAlertEmail {
  const lang = resolveEmailLanguage(params.recipientLanguages);
  const isRtl = lang === "fa";
  const name =
    params.recipientName?.trim() ||
    (lang === "fa" ? "ورزشکار" : lang === "fr" ? "Athlète" : "Athlete");

  const eyebrow =
    lang === "fr"
      ? "SÉCURITÉ DU COMPTE"
      : lang === "fa"
        ? "امنیت حساب کاربری"
        : "ACCOUNT SECURITY";

  const subject =
    lang === "fr"
      ? `Réinitialisez votre mot de passe ${APP_NAME}`
      : lang === "fa"
        ? `لینک تغییر رمز عبور ${APP_NAME}`
        : `Reset your ${APP_NAME} password`;

  const headline =
    lang === "fr"
      ? "Réinitialisation de votre mot de passe"
      : lang === "fa"
        ? "درخواست تغییر رمز عبور"
        : "Reset your password";

  const message =
    lang === "fr"
      ? `Bonjour ${name}, cliquez sur le bouton ci-dessous pour choisir un nouveau mot de passe pour votre compte ${APP_NAME}. Ce lien est à usage unique.`
      : lang === "fa"
        ? `سلام ${name}، برای انتخاب رمز عبور جدید حساب ${APP_NAME} روی دکمه زیر کلیک کن. این لینک یک‌بارمصرف است.`
        : `Hi ${name}, click the button below to choose a new password for your ${APP_NAME} account. This link can only be used once.`;

  const ctaLabel =
    lang === "fr"
      ? "Choisir un nouveau mot de passe"
      : lang === "fa"
        ? "تغییر رمز عبور"
        : "Reset password";

  const ignoreNote =
    lang === "fr"
      ? "Si vous n’avez pas demandé cette réinitialisation, vous pouvez ignorer cet e-mail en toute sécurité."
      : lang === "fa"
        ? "اگر این درخواست را تو ارسال نکرده‌ای، این ایمیل را نادیده بگیر — رمز عبورت تغییری نکرده است."
        : "If you didn’t request this password reset, you can safely ignore this email — your password has not changed.";

  const dirAttr = isRtl ? "rtl" : "ltr";
  const align = isRtl ? "right" : "left";

  const html = `<!DOCTYPE html>
<html lang="${lang}" dir="${dirAttr}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:24px 12px;background:#F4F7FB;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Roboto,sans-serif;color:#090F24;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#FFFFFF;border-radius:20px;overflow:hidden;border:1px solid #E2E8F0;">
    <tr>
      <td style="background:#04081A;padding:24px 28px;text-align:${align};">
        <span style="display:inline-block;background:#C1EE69;color:#07120A;font-size:11px;font-weight:800;letter-spacing:0.06em;padding:5px 11px;border-radius:999px;">${escapeHtml(APP_NAME.toUpperCase())}</span>
        <div style="margin-top:14px;color:#C1EE69;font-size:11px;font-weight:700;letter-spacing:0.08em;">${escapeHtml(eyebrow)}</div>
        <h1 style="margin:6px 0 0;color:#FFFFFF;font-size:22px;line-height:1.3;font-weight:800;">${escapeHtml(headline)}</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:28px;text-align:${align};">
        <p style="margin:0 0 24px;font-size:15px;line-height:1.65;color:#334155;">${escapeHtml(message)}</p>
        <a href="${escapeHtml(params.resetUrl)}" style="display:inline-block;background:#C1EE69;color:#07120A;text-decoration:none;font-size:14px;font-weight:800;padding:13px 24px;border-radius:999px;">${escapeHtml(ctaLabel)}</a>
      </td>
    </tr>
    <tr>
      <td style="padding:18px 28px;background:#F8FAFC;border-top:1px solid #E2E8F0;text-align:${align};font-size:12px;line-height:1.6;color:#64748B;">
        ${escapeHtml(ignoreNote)}
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `${eyebrow}\n\n${headline}\n\n${message}\n\n${ctaLabel}: ${params.resetUrl}\n\n---\n${ignoreNote}`;

  return { subject, html, text };
}
