import "server-only";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isEmailProviderConfigured, sendTransactionalEmail } from "./resend";
import { renderAlertEmail, type AlertEmailKind } from "./templates";

type ClaimedNotificationRow = {
  notification_id: string;
  user_id: string;
  recipient_email: string;
  recipient_name: string;
  recipient_languages: string[] | null;
  kind: AlertEmailKind;
  title: string;
  body: string | null;
  href: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
};

export type DispatchSummary = {
  configured: boolean;
  claimed: number;
  sent: number;
  failed: number;
};

export async function dispatchPendingEmailAlerts(
  batchLimit = 25,
): Promise<DispatchSummary> {
  if (!isEmailProviderConfigured()) {
    return { configured: false, claimed: 0, sent: 0, failed: 0 };
  }

  let admin;
  try {
    admin = createSupabaseAdminClient();
  } catch {
    return { configured: false, claimed: 0, sent: 0, failed: 0 };
  }

  const { data, error } = await admin.rpc("claim_pending_email_notifications", {
    batch_limit: batchLimit,
  });

  if (error || !Array.isArray(data) || data.length === 0) {
    return { configured: true, claimed: 0, sent: 0, failed: 0 };
  }

  const baseUrl = process.env.APP_URL?.trim() || "https://athleza.com";
  const rows = data as ClaimedNotificationRow[];
  let sent = 0;
  let failed = 0;

  for (const row of rows) {
    const rendered = renderAlertEmail({
      kind: row.kind,
      recipientName: row.recipient_name ?? "",
      recipientLanguages: row.recipient_languages ?? [],
      title: row.title ?? "",
      body: row.body ?? null,
      href: row.href ?? null,
      metadata: row.metadata ?? {},
      baseUrl,
    });

    const result = await sendTransactionalEmail({
      to: row.recipient_email,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });

    if (result.ok) {
      sent += 1;
      await admin.rpc("mark_notification_email_result", {
        target_id: row.notification_id,
        sent_ok: true,
        err_text: null,
      });
    } else {
      failed += 1;
      await admin.rpc("mark_notification_email_result", {
        target_id: row.notification_id,
        sent_ok: false,
        err_text: result.error,
      });
    }
  }

  return {
    configured: true,
    claimed: rows.length,
    sent,
    failed,
  };
}
