import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { ReportTarget } from "@/lib/safety/validation";

export type ModerationActionType =
  | "report_status"
  | "user_suspend"
  | "user_restore"
  | "content_hide";

export type ModerationInput = {
  reportId: string;
  status: string;
  note?: string;
  contentAction?: "remove";
  suspendUser?: boolean;
  restoreUser?: boolean;
};

export type ReportRecord = {
  id: string;
  target_type: ReportTarget;
  target_id: string;
};

export type UserSession = {
  id: string;
};

type AuthClient = Awaited<ReturnType<typeof createServerSupabaseClient>>;
type AdminClient = ReturnType<typeof createSupabaseAdminClient>;

export async function executeModerationAction({
  authClient,
  adminClient,
  adminUser,
  report,
  input,
}: {
  authClient: AuthClient;
  adminClient: AdminClient;
  adminUser: UserSession;
  report: ReportRecord;
  input: ModerationInput;
}) {
  let action: ModerationActionType = "report_status";
  if (input.suspendUser && report.target_type === "user") {
    if (report.target_id === adminUser.id) {
      return {
        ok: false as const,
        status: 400,
        error: "Administrators cannot suspend their own account.",
      };
    }
    action = "user_suspend";
  } else if (input.restoreUser && report.target_type === "user") {
    action = "user_restore";
  } else if (
    input.contentAction === "remove" &&
    ["group", "post", "comment"].includes(report.target_type)
  ) {
    action = "content_hide";
  }

  const note = input.note?.trim() || null;

  // 1. Evidence-first: Record audit evidence before performing any destructive or state-changing action.
  const { data: auditRecord, error: auditError } = await authClient
    .from("moderation_actions")
    .insert({
      admin_id: adminUser.id,
      action,
      target_type: report.target_type,
      target_id: report.target_id,
      report_id: report.id,
      note,
    })
    .select("id")
    .single();

  if (auditError || !auditRecord) {
    return {
      ok: false as const,
      status: 500,
      error: "The moderation audit record could not be saved. No changes were made.",
    };
  }

  // 2. Perform the operational action idempotently.
  if (action === "user_suspend") {
    const { error: suspensionError } = await adminClient
      .from("user_suspensions")
      .upsert({
        user_id: report.target_id,
        reason: note || "Administrative suspension",
        suspended_by: adminUser.id,
      });

    if (suspensionError) {
      return {
        ok: false as const,
        status: 502,
        error: "User suspension could not be recorded in database. The audit record was preserved; please retry.",
        retryable: true,
      };
    }

    const { error: banError } = await adminClient.auth.admin.updateUserById(
      report.target_id,
      { ban_duration: "876000h" },
    );

    if (banError) {
      return {
        ok: false as const,
        status: 502,
        error: "User database suspension succeeded, but Auth ban failed. Please retry.",
        retryable: true,
      };
    }
  } else if (action === "user_restore") {
    const { error: restoreAuthError } = await adminClient.auth.admin.updateUserById(
      report.target_id,
      { ban_duration: "none" },
    );

    if (restoreAuthError) {
      return {
        ok: false as const,
        status: 502,
        error: "User authentication could not be restored. Please retry.",
        retryable: true,
      };
    }

    const { error: restoreRecordError } = await adminClient
      .from("user_suspensions")
      .delete()
      .eq("user_id", report.target_id);

    if (restoreRecordError) {
      return {
        ok: false as const,
        status: 502,
        error: "User authentication was restored, but database suspension record could not be cleared. Please retry.",
        retryable: true,
      };
    }
  } else if (action === "content_hide") {
    const table =
      report.target_type === "group"
        ? "groups"
        : report.target_type === "post"
          ? "group_posts"
          : "group_post_comments";

    const { error: removalError } = await adminClient
      .from(table)
      .delete()
      .eq("id", report.target_id);

    if (removalError) {
      return {
        ok: false as const,
        status: 502,
        error: "Reported content could not be removed. The audit record was preserved; please retry.",
        retryable: true,
      };
    }
  }

  // 3. Update report review status. Preserve audit record even if report update fails transiently.
  const now = new Date().toISOString();
  const { data: updatedReport, error: updateError } = await authClient
    .from("reports")
    .update({
      status: input.status,
      moderation_note: note,
      reviewed_by: adminUser.id,
      reviewed_at: now,
      updated_at: now,
    })
    .eq("id", report.id)
    .select("id")
    .maybeSingle();

  if (updateError || !updatedReport) {
    return {
      ok: false as const,
      status: 500,
      error: "The moderation action completed and was audited, but updating the report status failed. Please retry.",
      retryable: true,
    };
  }

  return {
    ok: true as const,
    status: 200,
    action,
    auditId: auditRecord.id,
  };
}
